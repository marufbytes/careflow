import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateBranchDto {
  @ApiProperty({ example: 'Gulshan Branch' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Road 12, Dhaka' })
  @IsString()
  @IsNotEmpty()
  address: string;
}
