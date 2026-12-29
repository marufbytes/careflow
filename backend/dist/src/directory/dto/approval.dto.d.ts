import { DoctorApprovalStatus } from '@prisma/client';
export declare class ApprovalDto {
    status: DoctorApprovalStatus;
    roomNumber?: string;
    scheduleStartTime?: string;
    scheduleEndTime?: string;
}
