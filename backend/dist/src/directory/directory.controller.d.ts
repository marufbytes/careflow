import { JwtUser } from '../auth/jwt-user.interface';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { ApprovalDto } from './dto/approval.dto';
import { JoinRequestDto } from './dto/join-request.dto';
import { SlotDurationDto } from './dto/slot-duration.dto';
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
    createBranch(dto: CreateBranchDto, req: {
        user: JwtUser;
    }): Promise<{
        name: string;
        id: string;
        address: string;
        createdAt: Date;
    }>;
    getDoctors(branchId?: string): import("@prisma/client").Prisma.PrismaPromise<({
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
        user: {
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    })[]>;
    getDoctorRequests(): import("@prisma/client").Prisma.PrismaPromise<({
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
        user: {
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    })[]>;
    getMyDoctor(req: {
        user: JwtUser;
    }): import("@prisma/client").Prisma.Prisma__DoctorClient<({
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
    } & {
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    }) | null, null, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    getSlots(doctorId?: string): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        branchId: string;
        startTime: Date;
        endTime: Date;
        isAvailable: boolean;
        doctorId: string;
    }[]>;
    createDoctor(dto: CreateDoctorDto, req: {
        user: JwtUser;
    }): Promise<{
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
        user: {
            id: string;
            email: string;
            fullName: string;
            role: import("@prisma/client").$Enums.Role;
        };
    } & {
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    }>;
    requestToJoin(dto: JoinRequestDto, req: {
        user: JwtUser;
    }): Promise<{
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
    } & {
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    }>;
    updateDoctorApproval(id: string, dto: ApprovalDto, req: {
        user: JwtUser;
    }): Promise<{
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
        user: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    }>;
    updateSlotDuration(dto: SlotDurationDto, req: {
        user: JwtUser;
    }): Promise<{
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    }>;
}
