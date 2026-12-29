import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
export declare class AuthService {
    private prisma;
    private jwtService;
    constructor(prisma: PrismaService, jwtService: JwtService);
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
    getMe(userId: string): Promise<{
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
    updateProfile(userId: string, dto: UpdateProfileDto): Promise<{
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
    deleteProfile(userId: string): Promise<{
        deleted: boolean;
    }>;
    private buildAuthResponse;
}
