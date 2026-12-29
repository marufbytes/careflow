import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DoctorApprovalStatus, Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtPayload } from './jwt-user.interface';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const role = dto.role ?? Role.PATIENT;
    let requestedBranchName: string | null = null;
    if (role === Role.DOCTOR) {
      if (
        dto.scheduleStartTime &&
        dto.scheduleEndTime &&
        dto.scheduleStartTime >= dto.scheduleEndTime
      ) {
        throw new BadRequestException('End time must be after start time.');
      }
      if (dto.requestedBranchId) {
        const branch = await this.prisma.branch.findUnique({
          where: { id: dto.requestedBranchId },
        });
        if (!branch) {
          throw new NotFoundException('Requested branch not found');
        }
        requestedBranchName = branch.name;
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          fullName: dto.fullName,
          email: dto.email,
          age: role === Role.PATIENT ? dto.age : undefined,
          passwordHash,
          role,
        },
      });
      if (role === Role.DOCTOR) {
        await tx.doctor.create({
          data: {
            userId: createdUser.id,
            requestedBranchId: dto.requestedBranchId ?? null,
            specialization: dto.specialization?.trim() ?? '',
            requestedRoomNumber: dto.roomNumber?.trim() || null,
            requestedScheduleStartTime: dto.scheduleStartTime ?? null,
            requestedScheduleEndTime: dto.scheduleEndTime ?? null,
            approvalStatus: DoctorApprovalStatus.PENDING,
          },
        });
        const owners = await tx.user.findMany({
          where: { role: Role.OWNER },
          select: { id: true },
        });
        if (owners.length > 0) {
          const requestSummary = `${createdUser.fullName} submitted a doctor registration request. Branch: ${requestedBranchName ?? 'not selected'}; room: ${dto.roomNumber?.trim() || 'not specified'}; time: ${dto.scheduleStartTime ?? 'not specified'} - ${dto.scheduleEndTime ?? 'not specified'}.`;
          await tx.notification.createMany({
            data: owners.map((owner) => ({ userId: owner.id, message: requestSummary })),
          });
        }
      }
      return createdUser;
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // Use the same message for both cases so we don't reveal which emails exist
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { doctorProfile: { include: { branch: true } } },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...safeUser } = user;
    return {
      ...safeUser,
      doctor: safeUser.doctorProfile ?? null,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { doctorProfile: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.$transaction(async (tx) => {
      const userData: { fullName?: string; age?: number } = {};
      if (dto.fullName !== undefined) {
        userData.fullName = dto.fullName.trim();
      }
      if (user.role === Role.PATIENT && dto.age !== undefined) {
        userData.age = dto.age;
      }

      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: userData,
        });
      }

      if (
        user.role === Role.DOCTOR &&
        user.doctorProfile &&
        dto.specialization !== undefined
      ) {
        await tx.doctor.update({
          where: { id: user.doctorProfile.id },
          data: { specialization: dto.specialization.trim() },
        });
      }
    });

    return this.getMe(userId);
  }

  async deleteProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { doctorProfile: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role === Role.OWNER) {
      throw new BadRequestException('Owner account cannot be deleted');
    }

    await this.prisma.$transaction(async (tx) => {
      // 1. Clean up patient appointments and release their booked slots
      const patientAppointments = await tx.appointment.findMany({
        where: { patientId: userId },
        select: { id: true, slotId: true },
      });
      if (patientAppointments.length > 0) {
        await tx.appointment.deleteMany({ where: { patientId: userId } });
        await tx.timeSlot.updateMany({
          where: { id: { in: patientAppointments.map((a) => a.slotId) } },
          data: { isAvailable: true },
        });
      }

      // 2. Clean up doctor slots, appointments on those slots, and doctor profile
      if (user.doctorProfile) {
        const doctorSlots = await tx.timeSlot.findMany({
          where: { doctorId: user.doctorProfile.id },
          select: { id: true },
        });
        const slotIds = doctorSlots.map((s) => s.id);
        if (slotIds.length > 0) {
          await tx.appointment.deleteMany({
            where: { slotId: { in: slotIds } },
          });
          await tx.timeSlot.deleteMany({
            where: { id: { in: slotIds } },
          });
        }
        await tx.doctor.delete({ where: { id: user.doctorProfile.id } });
      }

      // 3. Clean up notifications and audit logs owned by this user before deleting user
      await tx.notification.deleteMany({ where: { userId } });
      await tx.auditLog.deleteMany({ where: { actorId: userId } });

      // 4. Delete the user record
      await tx.user.delete({ where: { id: userId } });

      // 5. Record deletion in AuditLog under the system owner so FK stays valid
      const owner = await tx.user.findFirst({
        where: { role: Role.OWNER },
        select: { id: true },
      });
      if (owner) {
        await tx.auditLog.create({
          data: {
            actorId: owner.id,
            action: 'DELETE_ACCOUNT',
            entityType: 'User',
            entityId: user.id,
            oldValue: {
              email: user.email,
              fullName: user.fullName,
              role: user.role,
            },
          },
        });
      }
    });

    return { deleted: true };
  }

  // Creates the JWT and removes passwordHash before sending the user back
  private buildAuthResponse(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const accessToken = this.jwtService.sign(payload);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...safeUser } = user;
    return { accessToken, user: safeUser };
  }
}
