import { ConflictException } from '@nestjs/common';
import { Prisma, AppointmentStatus, Role } from '@prisma/client';
import { AppointmentsService } from './appointments.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AppointmentsService', () => {
  let service: AppointmentsService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      $transaction: jest.fn((callback) => callback(prisma)),
      timeSlot: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
      appointment: {
        count: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        updateMany: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      auditLog: { create: jest.fn() },
      doctor: { findUnique: jest.fn() },
      notification: { create: jest.fn(), createMany: jest.fn() },
    };
    service = new AppointmentsService(prisma as PrismaService);
    jest.spyOn(service, 'getQueue').mockResolvedValue({
      doctorId: 'doctor-1',
      nowServing: null,
      waiting: [],
      waitingCount: 0,
      updatedAt: new Date().toISOString(),
    });
  });

  it('prevents double booking for unavailable slots and unique constraint conflicts', async () => {
    prisma.timeSlot.findUnique.mockResolvedValue({ isAvailable: false });

    await expect(
      service.book('patient-1', { slotId: 'slot-1' } as any),
    ).rejects.toThrow(new ConflictException('This time slot is unavailable.'));

    const uniqueError = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: 'test',
    });
    prisma.$transaction.mockRejectedValue(uniqueError);

    await expect(
      service.book('patient-1', { slotId: 'slot-1' } as any),
    ).rejects.toThrow(new ConflictException('This time slot is unavailable.'));
  });

  it('does not book a cancelled slot even if it is otherwise available', async () => {
    prisma.timeSlot.findUnique.mockResolvedValue({
      isAvailable: true,
      isCancelled: true,
    });

    await expect(
      service.book('patient-1', { slotId: 'slot-1' } as any),
    ).rejects.toThrow(new ConflictException('This time slot is unavailable.'));
  });

  it('frees the slot on patient cancellation so another patient can re-book it', async () => {
    const slotState = {
      id: 'slot-1',
      doctorId: 'doctor-1',
      startTime: new Date(),
      isAvailable: false,
      isCancelled: false,
      doctor: { id: 'doctor-1', userId: 'doctor-user-1' },
    };

    prisma.appointment.findUnique.mockResolvedValue({
      id: 'appointment-1',
      patientId: 'patient-1',
      slotId: 'slot-1',
      status: AppointmentStatus.BOOKED,
      queueNumber: 1,
      patient: { fullName: 'Tanvir Hossain' },
      slot: slotState,
    });
    prisma.appointment.update.mockResolvedValue({
      id: 'appointment-1',
      status: AppointmentStatus.CANCELLED,
      slot: slotState,
    });
    prisma.timeSlot.updateMany.mockImplementation(async ({ where, data }: any) => {
      if (where.id === 'slot-1' && data.isAvailable === true && !slotState.isCancelled) {
        slotState.isAvailable = true;
        return { count: 1 };
      }
      if (where.id === 'slot-1' && where.isAvailable === true && slotState.isAvailable && !slotState.isCancelled) {
        slotState.isAvailable = false;
        return { count: 1 };
      }
      return { count: 0 };
    });

    // 1. Patient 1 cancels their BOOKED appointment
    const cancelled = await service.cancelByPatient('appointment-1', 'patient-1');
    expect(cancelled.status).toBe(AppointmentStatus.CANCELLED);
    expect(slotState.isAvailable).toBe(true);
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'CANCEL_APPOINTMENT' }),
      }),
    );
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'doctor-user-1' }),
      }),
    );

    // 2. Patient 2 successfully re-books the exact same slot
    prisma.timeSlot.findUnique.mockResolvedValue({ ...slotState });
    prisma.appointment.count.mockResolvedValue(0);
    prisma.appointment.create.mockResolvedValue({
      id: 'appointment-2',
      slotId: 'slot-1',
      patientId: 'patient-2',
      status: AppointmentStatus.BOOKED,
      queueNumber: 1,
      slot: slotState,
    });

    const rebooked = await service.book('patient-2', { slotId: 'slot-1' });
    expect(rebooked.id).toBe('appointment-2');
    expect(slotState.isAvailable).toBe(false);
  });

  it('reschedules a patient appointment into an available slot and audits the change', async () => {
    const nextSlot = { id: 'slot-2', doctorId: 'doctor-2', startTime: new Date() };
    prisma.appointment.findUnique.mockResolvedValue({
      id: 'appointment-1',
      patientId: 'patient-1',
      slotId: 'slot-1',
      status: AppointmentStatus.RESCHEDULE_REQUIRED,
      queueNumber: 2,
      slot: { doctorId: 'doctor-2' },
    });
    prisma.timeSlot.findUnique.mockResolvedValue({ ...nextSlot, isAvailable: true });
    prisma.timeSlot.updateMany.mockResolvedValue({ count: 1 });
    prisma.appointment.count.mockResolvedValue(3);
    prisma.appointment.update.mockResolvedValue({ slot: nextSlot, status: AppointmentStatus.BOOKED });

    await service.reschedule('appointment-1', 'patient-1', { newTimeSlotId: 'slot-2' });

    expect(prisma.timeSlot.updateMany).toHaveBeenCalledWith({
      where: { id: 'slot-2', isAvailable: true },
      data: { isAvailable: false },
    });
    expect(prisma.appointment.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'appointment-1' },
      data: expect.objectContaining({
        slotId: 'slot-2',
        status: AppointmentStatus.BOOKED,
        queueNumber: 4,
        version: { increment: 1 },
      }),
    }));
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ action: 'APPOINTMENT_RESCHEDULED' }),
    }));
  });

  it('rejects a reschedule when the new slot is no longer available', async () => {
    prisma.appointment.findUnique.mockResolvedValue({
      id: 'appointment-1',
      patientId: 'patient-1',
      status: AppointmentStatus.RESCHEDULE_REQUIRED,
      slot: { doctorId: 'doctor-1' },
    });
    prisma.timeSlot.findUnique.mockResolvedValue({ id: 'slot-2', doctorId: 'doctor-1', isAvailable: false });

    await expect(
      service.reschedule('appointment-1', 'patient-1', { newTimeSlotId: 'slot-2' }),
    ).rejects.toThrow(new ConflictException('This time slot is already booked.'));
  });

  it('throws ConflictException when updateStatus sees a stale version', async () => {
    prisma.appointment.findUnique.mockResolvedValue({
      status: AppointmentStatus.BOOKED,
      slot: { doctorId: 'doctor-1' },
    });
    prisma.appointment.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.updateStatus(
        'appointment-1',
        { status: AppointmentStatus.CHECKED_IN, version: 1 },
        { id: 'owner-1', role: Role.OWNER } as any,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('writes an audit log with the old and new status when updateStatus succeeds', async () => {
    prisma.appointment.findUnique.mockResolvedValue({
      status: AppointmentStatus.BOOKED,
      slot: { doctorId: 'doctor-1' },
    });
    prisma.appointment.updateMany.mockResolvedValue({ count: 1 });
    prisma.appointment.findUniqueOrThrow.mockResolvedValue({
      slot: { doctorId: 'doctor-1' },
    });

    await service.updateStatus(
      'appointment-1',
      { status: AppointmentStatus.CHECKED_IN, version: 1 },
      { id: 'owner-1', role: Role.OWNER } as any,
    );

    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          oldValue: { status: AppointmentStatus.BOOKED },
          newValue: { status: AppointmentStatus.CHECKED_IN },
        }),
      }),
    );
  });

  it('notifies remaining waiting patients with their queue positions when an appointment is COMPLETED', async () => {
    prisma.appointment.findUnique.mockResolvedValue({
      status: AppointmentStatus.IN_PROGRESS,
      slot: { doctorId: 'doctor-1', startTime: new Date() },
    });
    prisma.appointment.updateMany.mockResolvedValue({ count: 1 });
    prisma.appointment.findUniqueOrThrow.mockResolvedValue({
      slot: {
        doctorId: 'doctor-1',
        doctor: {
          roomNumber: 'Room 101',
          user: { fullName: 'Dr. Ahsanur Rahman' },
        },
      },
    });
    prisma.appointment.findMany.mockResolvedValue([
      { patientId: 'patient-next' },
      { patientId: 'patient-second' },
      { patientId: 'patient-third' },
    ]);

    await service.updateStatus(
      'appointment-1',
      { status: AppointmentStatus.COMPLETED, version: 2 },
      { id: 'owner-1', role: Role.OWNER } as any,
    );

    expect(prisma.notification.createMany).toHaveBeenCalledWith({
      data: [
        {
          userId: 'patient-next',
          message:
            "It's your turn now! Please proceed to Dr. Ahsanur Rahman (Room 101).",
        },
        {
          userId: 'patient-second',
          message:
            'Queue update: 1 patient(s) ahead of you for Dr. Ahsanur Rahman.',
        },
        {
          userId: 'patient-third',
          message:
            'Queue update: 2 patient(s) ahead of you for Dr. Ahsanur Rahman.',
        },
      ],
    });
  });

  it('completes a booked appointment directly and keeps its version check', async () => {
    prisma.doctor.findUnique.mockResolvedValue({ id: 'doctor-1' });
    prisma.appointment.findUnique.mockResolvedValue({
      status: AppointmentStatus.BOOKED,
      slot: { doctorId: 'doctor-1' },
    });
    prisma.appointment.updateMany.mockResolvedValue({ count: 1 });
    prisma.appointment.findUniqueOrThrow.mockResolvedValue({
      slot: { doctorId: 'doctor-1' },
    });

    await service.updateStatus(
      'appointment-1',
      { status: AppointmentStatus.COMPLETED, version: 4 },
      { id: 'doctor-user-1', role: Role.DOCTOR } as any,
    );

    expect(prisma.appointment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'appointment-1', version: 4 }),
        data: expect.objectContaining({ status: AppointmentStatus.COMPLETED }),
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          oldValue: { status: AppointmentStatus.BOOKED },
          newValue: { status: AppointmentStatus.COMPLETED },
        }),
      }),
    );
  });

  it('shows the next waiting appointment when no consultation is in progress', async () => {
    jest.spyOn(service, 'getQueue').mockRestore();
    prisma.appointment.findMany.mockResolvedValue([
      { id: 'appointment-2', queueNumber: 2, status: AppointmentStatus.BOOKED, slot: { startTime: new Date() } },
      { id: 'appointment-3', queueNumber: 3, status: AppointmentStatus.CHECKED_IN, slot: { startTime: new Date() } },
    ]);

    const queue = await service.getQueue('doctor-1');

    expect(queue.nowServing).toBe(2);
    expect(queue.waitingCount).toBe(2);
  });

  it('reschedules active appointments, notifies patients, and audits cancelDay', async () => {
    prisma.doctor.findUnique.mockResolvedValue({ id: 'doctor-1' });
    prisma.appointment.findMany.mockResolvedValue([
      { id: 'appointment-1', patientId: 'patient-1' },
      { id: 'appointment-2', patientId: 'patient-2' },
    ]);

    await expect(
      service.cancelDay({ id: 'doctor-user-1', role: Role.DOCTOR } as any),
    ).resolves.toEqual({ affectedCount: 2 });

    expect(prisma.appointment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: AppointmentStatus.RESCHEDULE_REQUIRED,
        }),
      }),
    );
    expect(prisma.timeSlot.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ doctorId: 'doctor-1', isAvailable: true }),
        data: { isCancelled: true, isAvailable: false },
      }),
    );
    expect(prisma.notification.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ userId: 'patient-1' }),
        expect.objectContaining({ userId: 'patient-2' }),
      ],
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'DOCTOR_CANCEL_SCHEDULE' }),
      }),
    );
  });
});
