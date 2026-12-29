import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ApprovalDto } from './dto/approval.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { JoinRequestDto } from './dto/join-request.dto';
import { SlotDurationDto } from './dto/slot-duration.dto';
export declare class DirectoryService {
    private prisma;
    constructor(prisma: PrismaService);
    getBranches(): Prisma.PrismaPromise<{
        name: string;
        id: string;
        address: string;
        createdAt: Date;
    }[]>;
    getDoctors(branchId?: string): Prisma.PrismaPromise<({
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
    getDoctorRequests(): Prisma.PrismaPromise<({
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
    getMyDoctor(userId: string): Prisma.Prisma__DoctorClient<({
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
    }) | null, null, import("@prisma/client/runtime/library").DefaultArgs, Prisma.PrismaClientOptions>;
    getSlots(doctorId?: string): Prisma.PrismaPromise<{
        id: string;
        branchId: string;
        startTime: Date;
        endTime: Date;
        isAvailable: boolean;
        doctorId: string;
    }[]>;
    createBranch(dto: CreateBranchDto, actorId: string): Promise<{
        name: string;
        id: string;
        address: string;
        createdAt: Date;
    }>;
    createDoctor(dto: CreateDoctorDto, actorId: string): Promise<{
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
    requestToJoin(userId: string, dto: JoinRequestDto): Promise<{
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
    updateDoctorApproval(doctorId: string, dto: ApprovalDto, ownerId: string): Promise<{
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
    updateSlotDuration(userId: string, dto: SlotDurationDto): Promise<{
        id: string;
        specialization: string;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
    }>;
    private createTodaySlots;
    private throwEmailConflict;
}
