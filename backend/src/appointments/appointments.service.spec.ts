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
      timeSlot: { findUnique: jest.fn(), update: jest.fn() },
      appointment: {
        count: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        updateMany: jest.fn(),
        findMany: jest.fn(),
      },
      auditLog: { create: jest.fn() },
      doctor: { findUnique: jest.fn() },
      notification: { createMany: jest.fn() },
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
    ).rejects.toThrow(new ConflictException('This time slot is already booked.'));

    const uniqueError = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: 'test',
    });
    prisma.$transaction.mockRejectedValue(uniqueError);

    await expect(
      service.book('patient-1', { slotId: 'slot-1' } as any),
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
