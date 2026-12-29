import { DoctorApprovalStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DirectoryService } from './directory.service';

describe('DirectoryService doctor approvals', () => {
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
          slotDurationMinutes: 15,
          approvalStatus: DoctorApprovalStatus.PENDING,
          user: { fullName: 'Dr. Example' },
        }),
      },
      $transaction: jest.fn((callback) => callback(tx)),
    };
    service = new DirectoryService(prisma as PrismaService);
  });

  it.each([
    [DoctorApprovalStatus.APPROVED, 'approved'],
    [DoctorApprovalStatus.REJECTED, 'rejected'],
  ] as const)('notifies the doctor when the owner sets status to %s', async (status, message) => {
    await service.updateDoctorApproval(
      'doctor-1',
      { status },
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
  });
});
