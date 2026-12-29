import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RescheduleAppointmentDto {
  @ApiProperty({ description: 'ID of the available time slot to reschedule into' })
  @IsString()
  @IsNotEmpty()
  newTimeSlotId: string;
}
