import { BadRequestException, ConflictException } from '@nestjs/common';
import { DoctorApprovalStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DirectoryService } from './directory.service';

describe('DirectoryService doctor approvals & room clash detection', () => {
  let service: DirectoryService;
  let prisma: any;
  let tx: any;

  beforeEach(() => {
    tx = {
      doctor: {
        update: jest.fn(async ({ data }) => ({
          id: 'doctor-1',
          userId: 'doctor-user-1',
          branchId: 'branch-1',
          roomNumber: data.roomNumber ?? null,
          scheduleStartTime: data.scheduleStartTime ?? '10:00',
          scheduleEndTime: data.scheduleEndTime ?? '14:00',
          approvalStatus: data.approvalStatus,
          branch: { id: 'branch-1', name: 'Dhanmondi Branch' },
        })),
      },
      timeSlot: {
        deleteMany: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        createMany: jest.fn(),
      },
      notification: { create: jest.fn() },
      user: { findMany: jest.fn().mockResolvedValue([{ id: 'owner-1' }, { id: 'owner-2' }]) },
      auditLog: { create: jest.fn() },
    };
    prisma = {
      doctor: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'doctor-1',
          userId: 'doctor-user-1',
          branchId: 'branch-1',
          scheduleStartTime: '10:00',
          scheduleEndTime: '14:00',
          slotDurationMinutes: 15,
          approvalStatus: DoctorApprovalStatus.PENDING,
          user: { fullName: 'Dr. Example' },
        }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      timeSlot: {
        findMany: jest.fn().mockResolvedValue([]),
        createMany: jest.fn(),
      },
      $transaction: jest.fn((callback) => callback(tx)),
    };
    service = new DirectoryService(prisma as PrismaService);
  });

  it.each([
    [DoctorApprovalStatus.APPROVED, 'approved'],
    [DoctorApprovalStatus.REJECTED, 'rejected'],
  ] as const)(
    'notifies the doctor when the owner sets status to %s',
    async (status, message) => {
      await service.updateDoctorApproval(
        'doctor-1',
        { status, roomNumber: status === DoctorApprovalStatus.APPROVED ? 'Room 101' : undefined },
        'owner-1',
      );

      expect(tx.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'doctor-user-1',
          message: expect.stringContaining(message),
        },
      });
      expect(tx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId: 'owner-1',
            entityType: 'Doctor',
          }),
        }),
      );
    },
  );

  it('throws ConflictException when approving into a room with an overlapping schedule', async () => {
    prisma.doctor.findMany.mockResolvedValue([
      {
        id: 'doctor-2',
        roomNumber: 'Room 101',
        scheduleStartTime: '09:00',
        scheduleEndTime: '12:00',
        user: { fullName: 'Dr. Ahsanur Rahman' },
      },
    ]);

    await expect(
      service.updateDoctorApproval(
        'doctor-1',
        {
          status: DoctorApprovalStatus.APPROVED,
          roomNumber: 'Room 101',
          scheduleStartTime: '11:00',
          scheduleEndTime: '14:00',
        },
        'owner-1',
      ),
    ).rejects.toThrow(
      new ConflictException(
        'Time clash! Room 101 is already assigned to Dr. Ahsanur Rahman (09:00 - 12:00).',
      ),
    );
  });

  it('throws BadRequestException when startTime >= endTime', async () => {
    await expect(
      service.checkRoomClash('branch-1', 'Room 101', '14:00', '10:00'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('marks a request as changes requested, notifies the doctor, and audits it', async () => {
    await service.requestDoctorChanges(
      'doctor-1',
      'owner-1',
      { note: 'Please choose a different room time.' },
    );

    expect(tx.doctor.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'doctor-1' },
      data: {
        approvalStatus: DoctorApprovalStatus.CHANGES_REQUESTED,
        ownerRequestNote: 'Please choose a different room time.',
      },
    }));
    expect(tx.notification.create).toHaveBeenCalledWith({
      data: {
        userId: 'doctor-user-1',
        message: expect.stringContaining('Please choose a different room time.'),
      },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ action: 'REQUEST_DOCTOR_CHANGES' }),
    }));
  });

  it('cancels a change request and restores the current approved schedule', async () => {
    const updated = await service.cancelDoctorRequest('doctor-user-1');

    expect(updated.approvalStatus).toBe(DoctorApprovalStatus.APPROVED);
    expect(tx.doctor.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        approvalStatus: DoctorApprovalStatus.APPROVED,
        requestedBranchId: null,
        requestedRoomNumber: null,
        requestedScheduleStartTime: null,
        requestedScheduleEndTime: null,
        ownerRequestNote: null,
      }),
    }));
    expect(tx.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ action: 'CANCEL_DOCTOR_REQUEST' }),
    }));
  });

  it('generates a doctor schedule for the requested date when no slots exist', async () => {
    const generated = [{ id: 'slot-tomorrow', doctorId: 'doctor-1' }];
    prisma.doctor.findUnique.mockResolvedValue({
      id: 'doctor-1',
      branchId: 'branch-1',
      slotDurationMinutes: 30,
      scheduleStartTime: '10:00',
      scheduleEndTime: '11:00',
      approvalStatus: DoctorApprovalStatus.APPROVED,
    });
    prisma.timeSlot.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(generated);

    await expect(service.getSlots('doctor-1', '2026-12-30')).resolves.toEqual(generated);

    expect(prisma.timeSlot.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          doctorId: 'doctor-1',
          branchId: 'branch-1',
          isAvailable: true,
        }),
      ]),
      skipDuplicates: true,
    });
    const [query] = prisma.timeSlot.findMany.mock.calls[0];
    expect(query.where.startTime.gte.toISOString()).toBe('2026-12-29T18:00:00.000Z');
  });

  it('keeps cancelled slots in the existing date results without regenerating slots', async () => {
    const cancelledSlot = {
      id: 'cancelled-slot',
      doctorId: 'doctor-1',
      isAvailable: false,
      isCancelled: true,
    };
    prisma.timeSlot.findMany.mockResolvedValueOnce([cancelledSlot]);

    await expect(service.getSlots('doctor-1')).resolves.toEqual([cancelledSlot]);

    expect(prisma.doctor.findUnique).not.toHaveBeenCalled();
    expect(prisma.timeSlot.createMany).not.toHaveBeenCalled();
  });
});
