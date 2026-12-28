import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class BookAppointmentDto {
  @ApiProperty({ description: 'ID of the time slot to book' })
  @IsString()
  @IsNotEmpty()
  slotId: string;
}
