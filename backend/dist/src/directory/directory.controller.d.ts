import { JwtUser } from '../auth/jwt-user.interface';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { ApprovalDto } from './dto/approval.dto';
import { JoinRequestDto } from './dto/join-request.dto';
import { SlotDurationDto } from './dto/slot-duration.dto';
import { RequestChangesDto } from './dto/request-changes.dto';
import { DirectoryService } from './directory.service';
export declare class DirectoryController {
    private directoryService;
    constructor(directoryService: DirectoryService);
    getBranches(): import("@prisma/client").Prisma.PrismaPromise<({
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
    getMyDoctor(req: {
        user: JwtUser;
    }): import("@prisma/client").Prisma.Prisma__DoctorClient<({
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
    }) | null, null, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    getDoctorSlots(doctorId: string, date?: string): Promise<{
        id: string;
        branchId: string;
        isAvailable: boolean;
        startTime: Date;
        endTime: Date;
        isCancelled: boolean;
        doctorId: string;
    }[]>;
    getSlots(doctorId?: string): Promise<{
        id: string;
        branchId: string;
        isAvailable: boolean;
        startTime: Date;
        endTime: Date;
        isCancelled: boolean;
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
    requestToJoin(dto: JoinRequestDto, req: {
        user: JwtUser;
    }): Promise<{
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
    requestDoctorChanges(id: string, dto: RequestChangesDto, req: {
        user: JwtUser;
    }): Promise<{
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
    cancelDoctorRequest(req: {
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
    updateSlotDuration(dto: SlotDurationDto, req: {
        user: JwtUser;
    }): Promise<{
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
}
