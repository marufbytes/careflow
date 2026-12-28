import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DirectoryService {
  constructor(private prisma: PrismaService) {}

  getBranches() {
    return this.prisma.branch.findMany({ orderBy: { name: 'asc' } });
  }

  // If branchId is undefined, Prisma ignores the filter and returns all doctors
  getDoctors(branchId?: string) {
    return this.prisma.doctor.findMany({
      where: { branchId },
      include: {
        user: { select: { fullName: true, email: true } },
        branch: true,
      },
    });
  }

  // If doctorId is undefined, Prisma ignores the filter and returns all slots
  getSlots(doctorId?: string) {
    return this.prisma.timeSlot.findMany({
      where: { doctorId },
      orderBy: { startTime: 'asc' },
    });
  }
}
