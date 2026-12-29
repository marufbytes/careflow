import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateDoctorDto {
  @ApiProperty({ example: 'Dr. Ahsanur Rahman' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: 'doctor@careflow.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Password123!', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ example: 'Cardiology' })
  @IsString()
  @IsNotEmpty()
  specialization: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  branchId: string;

  @ApiProperty({ example: 'Room 101' })
  @IsString()
  @IsNotEmpty()
  roomNumber: string;

  @ApiProperty({ example: '10:00', description: '24h start time (HH:mm)' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleStartTime must be in 24h HH:mm format',
  })
  scheduleStartTime: string;

  @ApiProperty({ example: '14:00', description: '24h end time (HH:mm)' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleEndTime must be in 24h HH:mm format',
  })
  scheduleEndTime: string;
}
