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

  @ApiPropertyOptional({ example: 'Cardiology' })
  @ValidateIf((dto: RegisterDto) => dto.role === Role.DOCTOR)
  @IsString()
  @IsNotEmpty()
  specialization?: string;

  @ApiPropertyOptional({ description: 'Optional branch requested by a doctor' })
  @IsOptional()
  @IsString()
  requestedBranchId?: string;
}
