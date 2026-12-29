import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DoctorApprovalStatus,
  Prisma,
  Role,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { getDhakaDayRange } from '../appointments/dhaka-day';
import { PrismaService } from '../prisma/prisma.service';
import { ApprovalDto } from './dto/approval.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { JoinRequestDto } from './dto/join-request.dto';
import { SlotDurationDto } from './dto/slot-duration.dto';

const DEFAULT_SLOT_DURATION_MINUTES = 15;
const SLOTS_TO_CREATE = 4;

@Injectable()
export class DirectoryService {
  constructor(private prisma: PrismaService) {}

  getBranches() {
    return this.prisma.branch.findMany({ orderBy: { name: 'asc' } });
  }

  // Patient booking lists only doctors who are approved for a branch.
  getDoctors(branchId?: string) {
    return this.prisma.doctor.findMany({
      where: { branchId, approvalStatus: DoctorApprovalStatus.APPROVED },
      include: {
        user: { select: { fullName: true, email: true } },
        branch: true,
      },
      orderBy: { user: { fullName: 'asc' } },
    });
  }

  getDoctorRequests() {
    return this.prisma.doctor.findMany({
      where: { approvalStatus: DoctorApprovalStatus.PENDING },
      include: {
        user: { select: { fullName: true, email: true } },
        branch: true,
      },
      orderBy: { user: { fullName: 'asc' } },
    });
  }

  getMyDoctor(userId: string) {
    return this.prisma.doctor.findUnique({
      where: { userId },
      include: { branch: true },
    });
  }

  getSlots(doctorId?: string) {
    return this.prisma.timeSlot.findMany({
      where: { doctorId },
      orderBy: { startTime: 'asc' },
    });
  }

  async createBranch(dto: CreateBranchDto, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const branch = await tx.branch.create({ data: dto });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'CREATE_BRANCH',
          entityType: 'Branch',
          entityId: branch.id,
          newValue: { name: branch.name, address: branch.address },
        },
      });
      return branch;
    });
  }

  async createDoctor(dto: CreateDoctorDto, actorId: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const branch = await this.prisma.branch.findUnique({
      where: { id: dto.branchId },
    });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            fullName: dto.fullName,
            email: dto.email,
            passwordHash,
            role: Role.DOCTOR,
          },
        });
        const doctor = await tx.doctor.create({
          data: {
            userId: user.id,
            branchId: dto.branchId,
            specialization: dto.specialization,
            approvalStatus: DoctorApprovalStatus.APPROVED,
            slotDurationMinutes: DEFAULT_SLOT_DURATION_MINUTES,
          },
          include: {
            user: {
              select: { id: true, fullName: true, email: true, role: true },
            },
            branch: true,
          },
        });
        await this.createTodaySlots(
          tx,
          doctor.id,
          dto.branchId,
          DEFAULT_SLOT_DURATION_MINUTES,
        );
        await tx.auditLog.create({
          data: {
            actorId,
            action: 'CREATE_DOCTOR',
            entityType: 'Doctor',
            entityId: doctor.id,
            newValue: {
              userId: user.id,
              email: user.email,
              branchId: dto.branchId,
              specialization: dto.specialization,
            },
          },
        });
        return doctor;
      });
    } catch (error) {
      this.throwEmailConflict(error);
    }
  }

  async requestToJoin(userId: string, dto: JoinRequestDto) {
    const branch = await this.prisma.branch.findUnique({
      where: { id: dto.branchId },
    });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const doctor = await this.prisma.doctor.findUnique({
      where: { userId },
    });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.timeSlot.deleteMany({
        where: {
          doctorId: doctor.id,
          isAvailable: true,
          startTime: { gte: new Date() },
        },
      });
      const updated = await tx.doctor.update({
        where: { id: doctor.id },
        data: {
          branchId: dto.branchId,
          approvalStatus: DoctorApprovalStatus.PENDING,
        },
        include: { branch: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'DOCTOR_JOIN_REQUEST',
          entityType: 'Doctor',
          entityId: doctor.id,
          oldValue: { branchId: doctor.branchId, status: doctor.approvalStatus },
          newValue: { branchId: dto.branchId, status: updated.approvalStatus },
        },
      });
      return updated;
    });
  }

  async updateDoctorApproval(
    doctorId: string,
    dto: ApprovalDto,
    ownerId: string,
  ) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id: doctorId },
      include: { user: true },
    });
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }
    if (dto.status === DoctorApprovalStatus.APPROVED && !doctor.branchId) {
      throw new BadRequestException('Doctor must request a branch before approval');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.doctor.update({
        where: { id: doctor.id },
        data: { approvalStatus: dto.status },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          branch: true,
        },
      });

      await tx.timeSlot.deleteMany({
        where: {
          doctorId: doctor.id,
          isAvailable: true,
          startTime: { gte: new Date() },
        },
      });
      if (dto.status === DoctorApprovalStatus.APPROVED && updated.branchId) {
        await this.createTodaySlots(
          tx,
          doctor.id,
          updated.branchId,
          doctor.slotDurationMinutes,
        );
      }

      const statusMessage = dto.status === DoctorApprovalStatus.APPROVED
        ? `Your request to join ${updated.branch?.name ?? 'the branch'} was approved. You can now manage your appointments.`
        : `Your request to join ${updated.branch?.name ?? 'the branch'} was rejected. You can submit another request from your dashboard.`;
      await tx.notification.create({
        data: { userId: doctor.userId, message: statusMessage },
      });
      await tx.auditLog.create({
        data: {
          actorId: ownerId,
          action: dto.status === DoctorApprovalStatus.APPROVED
            ? 'APPROVE_DOCTOR'
            : 'REJECT_DOCTOR',
          entityType: 'Doctor',
          entityId: doctor.id,
          oldValue: { status: doctor.approvalStatus },
          newValue: { status: dto.status, branchId: updated.branchId },
        },
      });
      return updated;
    });
  }

  async updateSlotDuration(userId: string, dto: SlotDurationDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found');
    }
    if (doctor.approvalStatus !== DoctorApprovalStatus.APPROVED) {
      throw new ForbiddenException('Only approved doctors can update slot duration');
    }
    if (!doctor.branchId) {
      throw new BadRequestException('Choose a branch before updating slot duration');
    }
    const branchId = doctor.branchId;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.doctor.update({
        where: { id: doctor.id },
        data: { slotDurationMinutes: dto.slotDurationMinutes },
      });
      const { start, end } = getDhakaDayRange(new Date());
      await tx.timeSlot.deleteMany({
        where: {
          doctorId: doctor.id,
          isAvailable: true,
          startTime: { gte: new Date(), lt: end },
        },
      });
      await this.createTodaySlots(
        tx,
        doctor.id,
        branchId,
        dto.slotDurationMinutes,
        start,
        end,
      );
      return updated;
    });
  }

  private async createTodaySlots(
    tx: Prisma.TransactionClient,
    doctorId: string,
    branchId: string,
    durationMinutes: number,
    dayStart?: Date,
    dayEnd?: Date,
  ) {
    const range = getDhakaDayRange(new Date());
    const startOfDay = dayStart ?? range.start;
    const endOfDay = dayEnd ?? range.end;
    const durationMs = durationMinutes * 60 * 1000;
    const firstStart =
      Math.ceil(Math.max(Date.now(), startOfDay.getTime()) / durationMs) *
      durationMs;
    const occupied = await tx.timeSlot.findMany({
      where: {
        doctorId,
        isAvailable: false,
        startTime: { gte: startOfDay, lt: endOfDay },
      },
      select: { startTime: true, endTime: true },
    });
    const slots: Prisma.TimeSlotCreateManyInput[] = [];
    for (
      let start = firstStart;
      start + durationMs <= endOfDay.getTime() && slots.length < SLOTS_TO_CREATE;
      start += durationMs
    ) {
      const end = start + durationMs;
      const overlapsBooking = occupied.some(
        (slot) => start < slot.endTime.getTime() && end > slot.startTime.getTime(),
      );
      if (!overlapsBooking) {
        const startTime = new Date(start);
        slots.push({
          doctorId,
          branchId,
          startTime,
          endTime: new Date(end),
          isAvailable: true,
        });
      }
    }
    if (slots.length > 0) {
      await tx.timeSlot.createMany({ data: slots, skipDuplicates: true });
    }
  }

  private throwEmailConflict(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Email is already registered');
    }
    throw error;
  }
}
