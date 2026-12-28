import { DirectoryService } from './directory.service';
export declare class DirectoryController {
    private directoryService;
    constructor(directoryService: DirectoryService);
    getBranches(): import("@prisma/client").Prisma.PrismaPromise<{
        name: string;
        id: string;
        address: string;
        createdAt: Date;
    }[]>;
    getDoctors(branchId?: string): import("@prisma/client").Prisma.PrismaPromise<({
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        };
        user: {
            email: string;
            fullName: string;
        };
    } & {
        specialization: string;
        id: string;
        userId: string;
        branchId: string;
    })[]>;
    getSlots(doctorId?: string): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        branchId: string;
        doctorId: string;
        startTime: Date;
        endTime: Date;
        isAvailable: boolean;
    }[]>;
}
