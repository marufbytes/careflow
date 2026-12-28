import { Controller, Get, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { DirectoryService } from './directory.service';

@ApiTags('Directory')
@Controller()
export class DirectoryController {
  constructor(private directoryService: DirectoryService) {}

  @Get('branches')
  getBranches() {
    return this.directoryService.getBranches();
  }

  @Get('doctors')
  @ApiQuery({ name: 'branchId', required: false })
  getDoctors(@Query('branchId') branchId?: string) {
    return this.directoryService.getDoctors(branchId);
  }

  @Get('slots')
  @ApiQuery({ name: 'doctorId', required: false })
  getSlots(@Query('doctorId') doctorId?: string) {
    return this.directoryService.getSlots(doctorId);
  }
}
