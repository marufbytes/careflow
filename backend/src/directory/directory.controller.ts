import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtUser } from '../auth/jwt-user.interface';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { ApprovalDto } from './dto/approval.dto';
import { JoinRequestDto } from './dto/join-request.dto';
import { SlotDurationDto } from './dto/slot-duration.dto';
import { RequestChangesDto } from './dto/request-changes.dto';
import { DirectoryService } from './directory.service';

@ApiTags('Directory')
@Controller()
export class DirectoryController {
  constructor(private directoryService: DirectoryService) {}

  @Get('branches')
  getBranches() {
    return this.directoryService.getBranches();
  }

  @Post('branches')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  createBranch(@Body() dto: CreateBranchDto, @Req() req: { user: JwtUser }) {
    return this.directoryService.createBranch(dto, req.user.id);
  }

  // All approved doctors with branch, room, and working hours.
  // Any logged-in user (PATIENT, DOCTOR, OWNER) can view the schedule directory.
  @Get('doctors')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiQuery({ name: 'branchId', required: false })
  getDoctors(@Query('branchId') branchId?: string) {
    return this.directoryService.getDoctors(branchId);
  }

  @Get('doctors/requests')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  getDoctorRequests() {
    return this.directoryService.getDoctorRequests();
  }

  @Get('doctors/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  getMyDoctor(@Req() req: { user: JwtUser }) {
    return this.directoryService.getMyDoctor(req.user.id);
  }

  @Get('doctors/:id/slots')
  @ApiQuery({ name: 'date', required: false, example: '2026-12-30' })
  getDoctorSlots(
    @Param('id') doctorId: string,
    @Query('date') date?: string,
  ) {
    return this.directoryService.getSlots(doctorId, date);
  }

  @Get('slots')
  @ApiQuery({ name: 'doctorId', required: false })
  getSlots(@Query('doctorId') doctorId?: string) {
    return this.directoryService.getSlots(doctorId);
  }

  @Post('doctors')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  createDoctor(@Body() dto: CreateDoctorDto, @Req() req: { user: JwtUser }) {
    return this.directoryService.createDoctor(dto, req.user.id);
  }

  @Post('doctors/join-request')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  requestToJoin(@Body() dto: JoinRequestDto, @Req() req: { user: JwtUser }) {
    return this.directoryService.requestToJoin(req.user.id, dto);
  }

  @Patch('doctors/:id/approval')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  updateDoctorApproval(
    @Param('id') id: string,
    @Body() dto: ApprovalDto,
    @Req() req: { user: JwtUser },
  ) {
    return this.directoryService.updateDoctorApproval(id, dto, req.user.id);
  }

  @Patch('doctors/:id/request-changes')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  requestDoctorChanges(
    @Param('id') id: string,
    @Body() dto: RequestChangesDto,
    @Req() req: { user: JwtUser },
  ) {
    return this.directoryService.requestDoctorChanges(id, req.user.id, dto);
  }

  @Patch('doctors/me/join-request/cancel')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  cancelDoctorRequest(@Req() req: { user: JwtUser }) {
    return this.directoryService.cancelDoctorRequest(req.user.id);
  }

  @Patch('doctors/me/slot-duration')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  updateSlotDuration(
    @Body() dto: SlotDurationDto,
    @Req() req: { user: JwtUser },
  ) {
    return this.directoryService.updateSlotDuration(req.user.id, dto);
  }
}
