import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DoctorApprovalStatus } from '@prisma/client';
import { IsIn, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class ApprovalDto {
  @ApiProperty({
    enum: [DoctorApprovalStatus.APPROVED, DoctorApprovalStatus.REJECTED],
  })
  @IsIn([DoctorApprovalStatus.APPROVED, DoctorApprovalStatus.REJECTED])
  status: DoctorApprovalStatus;

  @ApiPropertyOptional({ example: 'Room 101' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  roomNumber?: string;

  @ApiPropertyOptional({ example: '10:00', description: 'Optional 24h start time override (HH:mm)' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleStartTime must be in 24h HH:mm format',
  })
  scheduleStartTime?: string;

  @ApiPropertyOptional({ example: '14:00', description: 'Optional 24h end time override (HH:mm)' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleEndTime must be in 24h HH:mm format',
  })
  scheduleEndTime?: string;
}
