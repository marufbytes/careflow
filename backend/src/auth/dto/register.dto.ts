import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  IsDefined,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Rahim Uddin' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: 'rahim@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Password123!', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ enum: [Role.PATIENT, Role.DOCTOR], default: Role.PATIENT })
  @IsOptional()
  @IsIn([Role.PATIENT, Role.DOCTOR])
  role?: Role;

  @ApiPropertyOptional({ example: 26, minimum: 1, maximum: 120 })
  @ValidateIf((dto: RegisterDto) => dto.role !== Role.DOCTOR)
  @IsDefined()
  @IsInt()
  @Min(1)
  @Max(120)
  age?: number;

  @ApiPropertyOptional({
    example: 'Cardiology',
    description: 'Optional for doctors — can be set later in the branch join request',
  })
  @IsOptional()
  @IsString()
  specialization?: string;

  @ApiPropertyOptional({ example: 'Room 101' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  roomNumber?: string;

  @ApiPropertyOptional({ description: 'Optional branch requested by a doctor' })
  @IsOptional()
  @IsString()
  requestedBranchId?: string;

  @ApiPropertyOptional({ example: '10:00', description: 'Doctor shift start time (24h HH:mm)' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleStartTime must be in 24h HH:mm format',
  })
  scheduleStartTime?: string;

  @ApiPropertyOptional({ example: '14:00', description: 'Doctor shift end time (24h HH:mm)' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduleEndTime must be in 24h HH:mm format',
  })
  scheduleEndTime?: string;
}
