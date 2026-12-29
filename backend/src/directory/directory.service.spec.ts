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
});
