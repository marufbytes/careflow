import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtUser } from '../auth/jwt-user.interface';
import { PrismaService } from '../prisma/prisma.service';

// Small read-only endpoints for audit logs and notifications
@ApiTags('Logs')
@ApiBearerAuth()
@Controller()
export class LogsController {
  constructor(private prisma: PrismaService) {}

  // Admin: latest 50 audit log entries
  @Get('audit-logs')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  getAuditLogs() {
    return this.prisma.auditLog.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { fullName: true, role: true } } },
    });
  }

  // Any logged-in user: their own notifications, newest first
  @Get('notifications')
  @UseGuards(JwtAuthGuard)
  getNotifications(@Req() req: { user: JwtUser }) {
    return this.prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
  }
}
