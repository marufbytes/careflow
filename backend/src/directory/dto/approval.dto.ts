import { ApiProperty } from '@nestjs/swagger';
import { DoctorApprovalStatus } from '@prisma/client';
import { IsIn } from 'class-validator';

export class ApprovalDto {
  @ApiProperty({ enum: [DoctorApprovalStatus.APPROVED, DoctorApprovalStatus.REJECTED] })
  @IsIn([DoctorApprovalStatus.APPROVED, DoctorApprovalStatus.REJECTED])
  status: DoctorApprovalStatus;
}
