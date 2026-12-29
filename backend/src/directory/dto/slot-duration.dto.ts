import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class SlotDurationDto {
  @ApiProperty({ example: 15, minimum: 5, maximum: 60 })
  @IsInt()
  @Min(5)
  @Max(60)
  slotDurationMinutes: number;
}
