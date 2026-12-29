import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DoctorApprovalStatus, Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { getDhakaDayRange } from '../appointments/dhaka-day';
import { PrismaService } from '../prisma/prisma.service';
import { ApprovalDto } from './dto/approval.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { JoinRequestDto } from './dto/join-request.dto';
import { SlotDurationDto } from './dto/slot-duration.dto';

const DEFAULT_SLOT_DURATION_MINUTES = 15;
const DHAKA_UTC_OFFSET = '+06:00';
const TX_OPTIONS = { maxWait: 10000, timeout: 15000 };

@Injectable()
export class DirectoryService {
  constructor(private prisma: PrismaService) {}

  getBranches() {
    return this.prisma.branch.findMany({
      orderBy: { name: 'asc' },
      include: {
        doctors: {
          where: { approvalStatus: DoctorApprovalStatus.APPROVED },
          select: {
            id: true,
            specialization: true,
            roomNumber: true,
            scheduleStartTime: true,
            scheduleEndTime: true,
            slotDurationMinutes: true,
            user: { select: { fullName: true, email: true } },
          },
          orderBy: { user: { fullName: 'asc' } },
        },
      },
    });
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

  async getSlots(doctorId?: string, date?: string) {
    let targetDate = new Date();
    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new BadRequestException('date must use YYYY-MM-DD format.');
      }
      targetDate = new Date(`${date}T00:00:00${DHAKA_UTC_OFFSET}`);
      const parsedDay = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka',
      }).format(targetDate);
      if (Number.isNaN(targetDate.getTime()) || parsedDay !== date) {
        throw new BadRequestException('date must be a valid calendar date.');
      }
    }
    const { start, end } = getDhakaDayRange(targetDate);

    if (!doctorId) {
      return this.prisma.timeSlot.findMany({
        where: { startTime: { gte: start, lt: end } },
        orderBy: { startTime: 'asc' },
      });
    }

    const existing = await this.prisma.timeSlot.findMany({
      where: { doctorId, startTime: { gte: start, lt: end } },
      orderBy: { startTime: 'asc' },
    });

    if (existing.length > 0) {
      return existing;
    }

    // Automatic daily on-demand slot generation for approved doctors
    const doctor = await this.prisma.doctor.findUnique({
      where: { id: doctorId },
    });
    if (
      doctor &&
      doctor.approvalStatus === DoctorApprovalStatus.APPROVED &&
      doctor.branchId &&
      doctor.scheduleStartTime &&
      doctor.scheduleEndTime
    ) {
      await this.createTodaySlots(
        this.prisma,
        doctor.id,
        doctor.branchId,
        doctor.slotDurationMinutes,
        doctor.scheduleStartTime,
        doctor.scheduleEndTime,
        targetDate,
      );
      return this.prisma.timeSlot.findMany({
        where: { doctorId, startTime: { gte: start, lt: end } },
        orderBy: { startTime: 'asc' },
      });
    }

    return existing;
  }

  // Validates that startTime < endTime and no APPROVED doctor in the same branch
  // already occupies the same roomNumber during an overlapping time range.
  async checkRoomClash(
    branchId: string,
    roomNumber: string,
    startTime: string,
    endTime: string,
    excludeDoctorId?: string,
  ): Promise<void> {
    if (!startTime || !endTime || startTime >= endTime) {
      throw new BadRequestException('End time must be after start time.');
    }

    const normalizedRoom = roomNumber.trim();
    if (!normalizedRoom) {
      throw new BadRequestException('Room number is required.');
    }

    const existingDoctors = await this.prisma.doctor.findMany({
      where: {
        branchId,
        approvalStatus: DoctorApprovalStatus.APPROVED,
        roomNumber: { equals: normalizedRoom, mode: 'insensitive' },
        ...(excludeDoctorId ? { id: { not: excludeDoctorId } } : {}),
      },
      include: { user: { select: { fullName: true } } },
    });

    for (const existing of existingDoctors) {
      if (!existing.scheduleStartTime || !existing.scheduleEndTime) {
        continue;
      }
      if (
        startTime < existing.scheduleEndTime &&
        endTime > existing.scheduleStartTime
      ) {
        throw new ConflictException(
          `Time clash! ${normalizedRoom} is already assigned to ${existing.user.fullName} (${existing.scheduleStartTime} - ${existing.scheduleEndTime}).`,
        );
      }
    }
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
    }, TX_OPTIONS);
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

    const roomNumber = dto.roomNumber.trim();
    await this.checkRoomClash(
      dto.branchId,
      roomNumber,
      dto.scheduleStartTime,
      dto.scheduleEndTime,
    );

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
            roomNumber,
            scheduleStartTime: dto.scheduleStartTime,
            scheduleEndTime: dto.scheduleEndTime,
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
          dto.scheduleStartTime,
          dto.scheduleEndTime,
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
              roomNumber,
              scheduleStartTime: dto.scheduleStartTime,
              scheduleEndTime: dto.scheduleEndTime,
            },
          },
        });
        return doctor;
      }, TX_OPTIONS);
    } catch (error) {
      this.throwEmailConflict(error);
    }
  }

  async requestToJoin(userId: string, dto: JoinRequestDto) {
    if (
      dto.scheduleStartTime &&
      dto.scheduleEndTime &&
      dto.scheduleStartTime >= dto.scheduleEndTime
    ) {
      throw new BadRequestException('End time must be after start time.');
    }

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

    const specialization = (dto.specialization ?? doctor.specialization).trim();
    if (!specialization) {
      throw new BadRequestException(
        'Please provide your specialization with the join request.',
      );
    }
    const scheduleStartTime =
      dto.scheduleStartTime ?? doctor.scheduleStartTime;
    const scheduleEndTime = dto.scheduleEndTime ?? doctor.scheduleEndTime;
    const roomNumber = dto.roomNumber?.trim() || doctor.roomNumber;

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
          specialization,
          roomNumber,
          scheduleStartTime,
          scheduleEndTime,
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
          newValue: {
            branchId: dto.branchId,
            specialization,
            status: updated.approvalStatus,
            scheduleStartTime,
            scheduleEndTime,
            roomNumber,
          },
        },
      });
      return updated;
    }, TX_OPTIONS);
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

    const resolvedRoom = (dto.roomNumber ?? doctor.roomNumber ?? '').trim();
    const resolvedStart =
      dto.scheduleStartTime ?? doctor.scheduleStartTime ?? '09:00';
    const resolvedEnd =
      dto.scheduleEndTime ?? doctor.scheduleEndTime ?? '13:00';

    if (dto.status === DoctorApprovalStatus.APPROVED) {
      if (!doctor.branchId) {
        throw new BadRequestException(
          'Doctor must request a branch before approval',
        );
      }
      if (!resolvedRoom) {
        throw new BadRequestException(
          'Room number is required to approve a doctor.',
        );
      }
      await this.checkRoomClash(
        doctor.branchId,
        resolvedRoom,
        resolvedStart,
        resolvedEnd,
        doctor.id,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.doctor.update({
        where: { id: doctor.id },
        data: {
          approvalStatus: dto.status,
          ...(dto.status === DoctorApprovalStatus.APPROVED
            ? {
                roomNumber: resolvedRoom,
                scheduleStartTime: resolvedStart,
                scheduleEndTime: resolvedEnd,
              }
            : {}),
        },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          branch: true,
        },
      });

      const { start, end } = getDhakaDayRange(new Date());
      await tx.timeSlot.deleteMany({
        where: {
          doctorId: doctor.id,
          isAvailable: true,
          startTime: { gte: start, lt: end },
        },
      });
      if (dto.status === DoctorApprovalStatus.APPROVED && updated.branchId) {
        await this.createTodaySlots(
          tx,
          doctor.id,
          updated.branchId,
          doctor.slotDurationMinutes,
          resolvedStart,
          resolvedEnd,
        );
      }

      const statusMessage =
        dto.status === DoctorApprovalStatus.APPROVED
          ? `Your request to join ${updated.branch?.name ?? 'the branch'} (${resolvedRoom}, ${resolvedStart} - ${resolvedEnd}) was approved. You can now manage your appointments.`
          : `Your request to join ${updated.branch?.name ?? 'the branch'} was rejected. You can submit another request from your dashboard.`;
      await tx.notification.create({
        data: { userId: doctor.userId, message: statusMessage },
      });
      await tx.auditLog.create({
        data: {
          actorId: ownerId,
          action:
            dto.status === DoctorApprovalStatus.APPROVED
              ? 'APPROVE_DOCTOR'
              : 'REJECT_DOCTOR',
          entityType: 'Doctor',
          entityId: doctor.id,
          oldValue: { status: doctor.approvalStatus },
          newValue: {
            status: dto.status,
            branchId: updated.branchId,
            ...(dto.status === DoctorApprovalStatus.APPROVED
              ? {
                  roomNumber: resolvedRoom,
                  scheduleStartTime: resolvedStart,
                  scheduleEndTime: resolvedEnd,
                }
              : {}),
          },
        },
      });
      return updated;
    }, TX_OPTIONS);
  }

  async updateSlotDuration(userId: string, dto: SlotDurationDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found');
    }
    if (doctor.approvalStatus !== DoctorApprovalStatus.APPROVED) {
      throw new ForbiddenException(
        'Only approved doctors can update slot duration',
      );
    }
    if (!doctor.branchId) {
      throw new BadRequestException(
        'Choose a branch before updating slot duration',
      );
    }
    const branchId = doctor.branchId;
    const scheduleStart = doctor.scheduleStartTime ?? '09:00';
    const scheduleEnd = doctor.scheduleEndTime ?? '13:00';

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
          startTime: { gte: start, lt: end },
        },
      });
      await this.createTodaySlots(
        tx,
        doctor.id,
        branchId,
        dto.slotDurationMinutes,
        scheduleStart,
        scheduleEnd,
      );
      return updated;
    }, TX_OPTIONS);
  }

  private async createTodaySlots(
    tx: Prisma.TransactionClient | PrismaService,
    doctorId: string,
    branchId: string,
    durationMinutes: number,
    scheduleStartTime: string,
    scheduleEndTime: string,
    targetDate = new Date(),
  ) {
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(targetDate);

    const windowStart = new Date(
      `${today}T${scheduleStartTime}:00${DHAKA_UTC_OFFSET}`,
    ).getTime();
    const windowEnd = new Date(
      `${today}T${scheduleEndTime}:00${DHAKA_UTC_OFFSET}`,
    ).getTime();
    const durationMs = durationMinutes * 60 * 1000;

    if (
      Number.isNaN(windowStart) ||
      Number.isNaN(windowEnd) ||
      windowStart >= windowEnd
    ) {
      return;
    }

    const { start: dayStart, end: dayEnd } = getDhakaDayRange(targetDate);
    const occupied = await tx.timeSlot.findMany({
      where: {
        doctorId,
        isAvailable: false,
        startTime: { gte: dayStart, lt: dayEnd },
      },
      select: { startTime: true, endTime: true },
    });

    const slots: Prisma.TimeSlotCreateManyInput[] = [];
    for (
      let start = windowStart;
      start + durationMs <= windowEnd;
      start += durationMs
    ) {
      const end = start + durationMs;
      const overlapsBooking = occupied.some(
        (slot) =>
          start < slot.endTime.getTime() && end > slot.startTime.getTime(),
      );
      if (!overlapsBooking) {
        slots.push({
          doctorId,
          branchId,
          startTime: new Date(start),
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
