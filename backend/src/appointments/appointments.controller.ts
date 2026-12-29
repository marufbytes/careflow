import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  Patch,
  Post,
  Req,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Observable } from 'rxjs';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtUser } from '../auth/jwt-user.interface';
import { AppointmentsService } from './appointments.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';

@ApiTags('Appointments')
@Controller('appointments')
export class AppointmentsController {
  constructor(private appointmentsService: AppointmentsService) {}

  // Patient books a slot
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATIENT)
  book(@Req() req: { user: JwtUser }, @Body() dto: BookAppointmentDto) {
    return this.appointmentsService.book(req.user.id, dto);
  }

  // Patient's own appointments
  @Get('my')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATIENT)
  getMyAppointments(@Req() req: { user: JwtUser }) {
    return this.appointmentsService.getMyAppointments(req.user.id);
  }

  @Patch(':id/reschedule')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATIENT)
  reschedule(
    @Param('id') id: string,
    @Body() dto: RescheduleAppointmentDto,
    @Req() req: { user: JwtUser },
  ) {
    return this.appointmentsService.reschedule(id, req.user.id, dto);
  }

  @Patch(':id/cancel')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATIENT)
  cancelByPatient(@Param('id') id: string, @Req() req: { user: JwtUser }) {
    return this.appointmentsService.cancelByPatient(id, req.user.id);
  }

  // Owner: all appointments. Doctor: only their own.
  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.DOCTOR)
  findAll(@Req() req: { user: JwtUser }) {
    return this.appointmentsService.findAll(req.user);
  }

  // Change status with optimistic locking (send the current `version`)
  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.DOCTOR)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @Req() req: { user: JwtUser },
  ) {
    return this.appointmentsService.updateStatus(id, dto, req.user);
  }

  // Doctor emergency: cancel all of today's remaining appointments
  @Post('doctor/cancel-day')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  cancelDay(@Req() req: { user: JwtUser }) {
    return this.appointmentsService.cancelDay(req.user);
  }

  // Public: today's queue for a doctor
  @Get('queue/:doctorId')
  getQueue(@Param('doctorId') doctorId: string) {
    return this.appointmentsService.getQueue(doctorId);
  }

  // Public: live queue updates via Server-Sent Events.
  // Frontend: new EventSource(`${API_URL}/appointments/queue/stream/${doctorId}`)
  @Sse('queue/stream/:doctorId')
  streamQueue(@Param('doctorId') doctorId: string): Observable<MessageEvent> {
    return this.appointmentsService.streamQueue(doctorId);
  }
}
