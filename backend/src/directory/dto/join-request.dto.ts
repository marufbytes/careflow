import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class JoinRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  branchId: string;

  @ApiPropertyOptional({ example: 'Cardiology' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  specialization?: string;

  @ApiPropertyOptional({ example: 'Room 101', description: 'Preferred room for the requested branch' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  roomNumber?: string;

  @ApiPropertyOptional({ example: '10:00', description: '24h start time (HH:mm)' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleStartTime must be in 24h HH:mm format',
  })
  scheduleStartTime?: string;

  @ApiPropertyOptional({ example: '14:00', description: '24h end time (HH:mm)' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleEndTime must be in 24h HH:mm format',
  })
  scheduleEndTime?: string;
}
