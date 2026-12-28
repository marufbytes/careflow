import { ApiProperty } from '@nestjs/swagger';
import { AppointmentStatus } from '@prisma/client';
import { IsEnum, IsInt, Min } from 'class-validator';

export class UpdateStatusDto {
  @ApiProperty({
    enum: AppointmentStatus,
    example: AppointmentStatus.CHECKED_IN,
  })
  @IsEnum(AppointmentStatus)
  status: AppointmentStatus;

  // Optimistic locking: send the version you last saw.
  // If someone else changed the record since then, the update is rejected.
  @ApiProperty({
    example: 1,
    description: 'Current version of the appointment',
  })
  @IsInt()
  @Min(1)
  version: number;
}
