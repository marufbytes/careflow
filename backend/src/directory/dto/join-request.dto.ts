import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class JoinRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  branchId: string;
}
