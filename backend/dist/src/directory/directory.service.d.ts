import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ApprovalDto } from './dto/approval.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { JoinRequestDto } from './dto/join-request.dto';
import { SlotDurationDto } from './dto/slot-duration.dto';
import { RequestChangesDto } from './dto/request-changes.dto';
export declare class DirectoryService {
    private prisma;
    constructor(prisma: PrismaService);
    getBranches(): Prisma.PrismaPromise<({
        doctors: {
            id: string;
            user: {
                email: string;
                fullName: string;
            };
            roomNumber: string | null;
            specialization: string;
            scheduleStartTime: string | null;
            scheduleEndTime: string | null;
            slotDurationMinutes: number;
        }[];
    } & {
        name: string;
        id: string;
        address: string;
        createdAt: Date;
    })[]>;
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
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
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
        requestedBranch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
    } & {
        id: string;
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
    })[]>;
    getMyDoctor(userId: string): Prisma.Prisma__DoctorClient<({
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
        requestedBranch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
    } & {
        id: string;
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
    }) | null, null, import("@prisma/client/runtime/library").DefaultArgs, Prisma.PrismaClientOptions>;
    getSlots(doctorId?: string, date?: string): Promise<{
        id: string;
        branchId: string;
        isAvailable: boolean;
        startTime: Date;
        endTime: Date;
        isCancelled: boolean;
        doctorId: string;
    }[]>;
    checkRoomClash(branchId: string, roomNumber: string, startTime: string, endTime: string, excludeDoctorId?: string): Promise<void>;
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
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
    }>;
    requestToJoin(userId: string, dto: JoinRequestDto): Promise<{
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
        requestedBranch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
    } & {
        id: string;
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
    }>;
    requestDoctorChanges(doctorId: string, ownerId: string, dto: RequestChangesDto): Promise<{
        user: {
            id: string;
            createdAt: Date;
            email: string;
            passwordHash: string;
            fullName: string;
            age: number | null;
            role: import("@prisma/client").$Enums.Role;
        };
        requestedBranch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
    } & {
        id: string;
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
    }>;
    cancelDoctorRequest(userId: string): Promise<{
        branch: {
            name: string;
            id: string;
            address: string;
            createdAt: Date;
        } | null;
    } & {
        id: string;
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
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
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
    }>;
    updateSlotDuration(userId: string, dto: SlotDurationDto): Promise<{
        id: string;
        roomNumber: string | null;
        specialization: string;
        requestedRoomNumber: string | null;
        scheduleStartTime: string | null;
        scheduleEndTime: string | null;
        requestedScheduleStartTime: string | null;
        requestedScheduleEndTime: string | null;
        ownerRequestNote: string | null;
        approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
        slotDurationMinutes: number;
        userId: string;
        branchId: string | null;
        requestedBranchId: string | null;
    }>;
    private createTodaySlots;
    private throwEmailConflict;
}
