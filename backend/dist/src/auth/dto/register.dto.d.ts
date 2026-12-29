import { Role } from '@prisma/client';
export declare class RegisterDto {
    fullName: string;
    email: string;
    password: string;
    role?: Role;
    age?: number;
    specialization?: string;
    roomNumber?: string;
    requestedBranchId?: string;
    scheduleStartTime?: string;
    scheduleEndTime?: string;
}
