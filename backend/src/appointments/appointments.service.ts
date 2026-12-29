import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  MessageEvent,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { AppointmentStatus, Prisma, Role } from '@prisma/client';
import { Observable, Subject, concat, filter, from, map } from 'rxjs';
import { JwtUser } from '../auth/jwt-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { getDhakaDayRange } from './dhaka-day';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

// Related data we return with every appointment
const appointmentInclude = {
  slot: {
    include: {
      branch: true,
      doctor: {
        include: { user: { select: { fullName: true, email: true } } },
      },
    },
  },
  patient: { select: { id: true, fullName: true, email: true, age: true } },
} satisfies Prisma.AppointmentInclude;

// What the live queue looks like (sent by GET /queue/:doctorId and the SSE stream)
export interface QueueSnapshot {
  doctorId: string;
  nowServing: number | null; // queue number currently IN_PROGRESS
  waiting: {
    appointmentId: string;
    queueNumber: number;
    status: AppointmentStatus;
    startTime: Date;
  }[];
  waitingCount: number;
  updatedAt: string;
}

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);

  // Every booking / status change / cancellation pushes an event here.
  // SSE clients subscribe and only receive events for their doctor.
  private queueEvents = new Subject<{
    doctorId: string;
    data: QueueSnapshot;
  }>();

  constructor(private prisma: PrismaService) {}

  // ─────────────────────────── Booking ───────────────────────────

  async book(patientId: string, dto: BookAppointmentDto) {
    try {
      const appointment = await this.prisma.$transaction(
        async (tx) => {
          // 1. Make sure the slot exists and is free
          const slot = await tx.timeSlot.findUnique({
            where: { id: dto.slotId },
            include: { appointment: { select: { id: true } } },
          });
          if (!slot) {
            throw new NotFoundException('Time slot not found.');
          }
          if (!slot.isAvailable || slot.appointment) {
            throw new ConflictException('This time slot is already booked.');
          }

          // 2. Queue number = appointments this doctor already has that day + 1
          const { start, end } = getDhakaDayRange(slot.startTime);
          const existingCount = await tx.appointment.count({
            where: {
              slot: {
                doctorId: slot.doctorId,
                startTime: { gte: start, lt: end },
              },
            },
          });
          const queueNumber = existingCount + 1;

          // 3. Create the appointment and mark the slot as taken.
          // Appointment.slotId is unique, so if two patients book the same slot
          // at the same moment, the second insert fails with Prisma error P2002.
          const created = await tx.appointment.create({
            data: {
              slotId: slot.id,
              patientId,
              status: AppointmentStatus.BOOKED,
              queueNumber,
              version: 1,
            },
            include: appointmentInclude,
          });

          await tx.timeSlot.update({
            where: { id: slot.id },
            data: { isAvailable: false },
          });

          // 4. Audit log
          await tx.auditLog.create({
            data: {
              actorId: patientId,
              action: 'BOOK_APPOINTMENT',
              entityType: 'Appointment',
              entityId: created.id,
              newValue: {
                slotId: slot.id,
                status: created.status,
                queueNumber,
              },
            },
          });

          return created;
        },
        { maxWait: 10000, timeout: 15000 },
      );

      this.emitQueueUpdate(appointment.slot.doctorId);
      return appointment;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'P2002') {
        throw new ConflictException('This time slot is already booked.');
      }
      if (code === 'P2003') {
        throw new UnauthorizedException(
          'Your account session is no longer valid. Please sign in again.',
        );
      }
      throw error;
    }
  }

  // ───────────────────── Status update (optimistic locking) ─────────────────────

  async updateStatus(id: string, dto: UpdateStatusDto, user: JwtUser) {
    const appointment = await this.prisma.$transaction(async (tx) => {
      // 1. Find the appointment
      const existing = await tx.appointment.findUnique({
        where: { id },
        include: { slot: true },
      });
      if (!existing) {
        throw new NotFoundException('Appointment not found');
      }

      // Doctors may only update appointments in their own schedule
      if (user.role === Role.DOCTOR) {
        const doctor = await tx.doctor.findUnique({
          where: { userId: user.id },
        });
        if (!doctor || doctor.id !== existing.slot.doctorId) {
          throw new ForbiddenException(
            'You can only update your own appointments',
          );
        }
      }

      // 2. Only update if the version still matches what the client saw
      const updated = await tx.appointment.updateMany({
        where: { id, version: dto.version },
        data: { status: dto.status, version: { increment: 1 } },
      });

      // 3. Nothing updated = someone else changed it first
      if (updated.count === 0) {
        throw new ConflictException(
          'Record was modified by another user. Please refresh and try again.',
        );
      }

      // 4. Audit log
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'UPDATE_APPOINTMENT_STATUS',
          entityType: 'Appointment',
          entityId: id,
          oldValue: { status: existing.status },
          newValue: { status: dto.status },
        },
      });

      return tx.appointment.findUniqueOrThrow({
        where: { id },
        include: appointmentInclude,
      });
    });

    this.emitQueueUpdate(appointment.slot.doctorId);
    return appointment;
  }

  // ─────────────────────── Doctor emergency cancel ───────────────────────

  // Cancels the logged-in doctor's remaining appointments for TODAY (Dhaka time)
  async cancelDay(user: JwtUser) {
    const doctor = await this.getDoctorProfile(user.id);
    const { start, end } = getDhakaDayRange(new Date());
    const activeStatuses = [
      AppointmentStatus.BOOKED,
      AppointmentStatus.CHECKED_IN,
    ];

    const affectedCount = await this.prisma.$transaction(async (tx) => {
      // 1. Find today's appointments that haven't been seen yet
      const appointments = await tx.appointment.findMany({
        where: {
          status: { in: activeStatuses },
          slot: { doctorId: doctor.id, startTime: { gte: start, lt: end } },
        },
      });
      const ids = appointments.map((a) => a.id);

      if (ids.length > 0) {
        // 2. Mark them as needing a reschedule
        await tx.appointment.updateMany({
          where: { id: { in: ids } },
          data: {
            status: AppointmentStatus.RESCHEDULE_REQUIRED,
            version: { increment: 1 },
          },
        });

        // 3. Notify each affected patient
        await tx.notification.createMany({
          data: appointments.map((a) => ({
            userId: a.patientId,
            message:
              'Your doctor had an emergency. Please reschedule your appointment.',
          })),
        });
      }

      // 4. Audit log
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'DOCTOR_CANCEL_SCHEDULE',
          entityType: 'Doctor',
          entityId: doctor.id,
          newValue: {
            status: AppointmentStatus.RESCHEDULE_REQUIRED,
            appointmentIds: ids,
            affectedCount: ids.length,
          },
        },
      });

      return ids.length;
    });

    this.emitQueueUpdate(doctor.id);
    return { affectedCount };
  }

  // ─────────────────────────── Reads ───────────────────────────

  getMyAppointments(patientId: string) {
    return this.prisma.appointment.findMany({
      where: { patientId },
      include: appointmentInclude,
      orderBy: { slot: { startTime: 'desc' } },
    });
  }

  // Owner sees everything, a doctor sees only their own schedule
  async findAll(user: JwtUser) {
    let where: Prisma.AppointmentWhereInput = {};
    if (user.role === Role.DOCTOR) {
      const doctor = await this.getDoctorProfile(user.id);
      where = { slot: { doctorId: doctor.id } };
    }

    return this.prisma.appointment.findMany({
      where,
      include: appointmentInclude,
      orderBy: { queueNumber: 'asc' },
    });
  }

  // Today's live queue for one doctor (no patient names — this is public)
  async getQueue(doctorId: string): Promise<QueueSnapshot> {
    const { start, end } = getDhakaDayRange(new Date());

    const appointments = await this.prisma.appointment.findMany({
      where: {
        slot: { doctorId, startTime: { gte: start, lt: end } },
        status: {
          in: [
            AppointmentStatus.BOOKED,
            AppointmentStatus.CHECKED_IN,
            AppointmentStatus.IN_PROGRESS,
          ],
        },
      },
      include: { slot: true },
      orderBy: { queueNumber: 'asc' },
    });

    const current = appointments.find(
      (a) => a.status === AppointmentStatus.IN_PROGRESS,
    );
    const waiting = appointments
      .filter((a) => a.status !== AppointmentStatus.IN_PROGRESS)
      .map((a) => ({
        appointmentId: a.id,
        queueNumber: a.queueNumber,
        status: a.status,
        startTime: a.slot.startTime,
      }));

    return {
      doctorId,
      nowServing: current ? current.queueNumber : null,
      waiting,
      waitingCount: waiting.length,
      updatedAt: new Date().toISOString(),
    };
  }

  // ─────────────────────────── Live updates (SSE) ───────────────────────────

  // Sends the current queue immediately, then every new update for this doctor
  streamQueue(doctorId: string): Observable<MessageEvent> {
    const initial = from(this.getQueue(doctorId));
    const updates = this.queueEvents.pipe(
      filter((event) => event.doctorId === doctorId),
      map((event) => event.data),
    );

    return concat(initial, updates).pipe(map((data) => ({ data })));
  }

  // Recalculates the queue and pushes it to all listeners of that doctor
  private emitQueueUpdate(doctorId: string) {
    this.getQueue(doctorId)
      .then((data) => this.queueEvents.next({ doctorId, data }))
      .catch((err) => this.logger.error(`Failed to emit queue update: ${err}`));
  }

  // ─────────────────────────── Helpers ───────────────────────────

  private async getDoctorProfile(userId: string) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found for this user');
    }
    return doctor;
  }
}
