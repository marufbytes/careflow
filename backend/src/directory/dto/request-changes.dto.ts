import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RequestChangesDto {
  @ApiPropertyOptional({ example: 'Please choose a room with no schedule overlap.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
