import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtUser } from './jwt-user.interface';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    register(dto: RegisterDto): Promise<{
        accessToken: string;
        user: {
            id: string;
            createdAt: Date;
            email: string;
            fullName: string;
            age: number | null;
            role: import("@prisma/client").$Enums.Role;
        };
    }>;
    login(dto: LoginDto): Promise<{
        accessToken: string;
        user: {
            id: string;
            createdAt: Date;
            email: string;
            fullName: string;
            age: number | null;
            role: import("@prisma/client").$Enums.Role;
        };
    }>;
    me(req: {
        user: JwtUser;
    }): Promise<{
        doctor: ({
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
        }) | null;
        doctorProfile: ({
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
        }) | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        age: number | null;
        role: import("@prisma/client").$Enums.Role;
    }>;
    updateProfile(req: {
        user: JwtUser;
    }, dto: UpdateProfileDto): Promise<{
        doctor: ({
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
        }) | null;
        doctorProfile: ({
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
        }) | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        age: number | null;
        role: import("@prisma/client").$Enums.Role;
    }>;
    deleteProfile(req: {
        user: JwtUser;
    }): Promise<{
        deleted: boolean;
    }>;
}
