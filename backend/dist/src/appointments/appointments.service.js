"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AppointmentsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppointmentsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const rxjs_1 = require("rxjs");
const prisma_service_1 = require("../prisma/prisma.service");
const dhaka_day_1 = require("./dhaka-day");
const appointmentInclude = {
    slot: {
        include: {
            branch: true,
            doctor: {
                include: { user: { select: { fullName: true, email: true } } },
            },
        },
    },
    patient: { select: { id: true, fullName: true, email: true, age: true } },
};
let AppointmentsService = AppointmentsService_1 = class AppointmentsService {
    prisma;
    logger = new common_1.Logger(AppointmentsService_1.name);
    queueEvents = new rxjs_1.Subject();
    constructor(prisma) {
        this.prisma = prisma;
    }
    async book(patientId, dto) {
        try {
            const appointment = await this.prisma.$transaction(async (tx) => {
                const slot = await tx.timeSlot.findUnique({
                    where: { id: dto.slotId },
                    include: { appointment: { select: { id: true } } },
                });
                if (!slot) {
                    throw new common_1.NotFoundException('Time slot not found.');
                }
                if (!slot.isAvailable || slot.appointment) {
                    throw new common_1.ConflictException('This time slot is already booked.');
                }
                const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(slot.startTime);
                const existingCount = await tx.appointment.count({
                    where: {
                        slot: {
                            doctorId: slot.doctorId,
                            startTime: { gte: start, lt: end },
                        },
                    },
                });
                const queueNumber = existingCount + 1;
                const created = await tx.appointment.create({
                    data: {
                        slotId: slot.id,
                        patientId,
                        status: client_1.AppointmentStatus.BOOKED,
                        queueNumber,
                        version: 1,
                    },
                    include: appointmentInclude,
                });
                await tx.timeSlot.update({
                    where: { id: slot.id },
                    data: { isAvailable: false },
                });
                await tx.auditLog.create({
                    data: {
                        actorId: patientId,
                        action: 'BOOK_APPOINTMENT',
                        entityType: 'Appointment',
                        entityId: created.id,
                        newValue: {
                            slotId: slot.id,
                            status: created.status,
                            queueNumber,
                        },
                    },
                });
                return created;
            }, { maxWait: 10000, timeout: 15000 });
            this.emitQueueUpdate(appointment.slot.doctorId);
            return appointment;
        }
        catch (error) {
            const code = error?.code;
            if (code === 'P2002') {
                throw new common_1.ConflictException('This time slot is already booked.');
            }
            if (code === 'P2003') {
                throw new common_1.UnauthorizedException('Your account session is no longer valid. Please sign in again.');
            }
            throw error;
        }
    }
    async updateStatus(id, dto, user) {
        const appointment = await this.prisma.$transaction(async (tx) => {
            const existing = await tx.appointment.findUnique({
                where: { id },
                include: { slot: true },
            });
            if (!existing) {
                throw new common_1.NotFoundException('Appointment not found');
            }
            if (user.role === client_1.Role.DOCTOR) {
                const doctor = await tx.doctor.findUnique({
                    where: { userId: user.id },
                });
                if (!doctor || doctor.id !== existing.slot.doctorId) {
                    throw new common_1.ForbiddenException('You can only update your own appointments');
                }
            }
            const updated = await tx.appointment.updateMany({
                where: { id, version: dto.version },
                data: { status: dto.status, version: { increment: 1 } },
            });
            if (updated.count === 0) {
                throw new common_1.ConflictException('Record was modified by another user. Please refresh and try again.');
            }
            await tx.auditLog.create({
                data: {
                    actorId: user.id,
                    action: 'UPDATE_APPOINTMENT_STATUS',
                    entityType: 'Appointment',
                    entityId: id,
                    oldValue: { status: existing.status },
                    newValue: { status: dto.status },
                },
            });
            return tx.appointment.findUniqueOrThrow({
                where: { id },
                include: appointmentInclude,
            });
        });
        this.emitQueueUpdate(appointment.slot.doctorId);
        return appointment;
    }
    async cancelDay(user) {
        const doctor = await this.getDoctorProfile(user.id);
        const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(new Date());
        const activeStatuses = [
            client_1.AppointmentStatus.BOOKED,
            client_1.AppointmentStatus.CHECKED_IN,
        ];
        const affectedCount = await this.prisma.$transaction(async (tx) => {
            const appointments = await tx.appointment.findMany({
                where: {
                    status: { in: activeStatuses },
                    slot: { doctorId: doctor.id, startTime: { gte: start, lt: end } },
                },
            });
            const ids = appointments.map((a) => a.id);
            if (ids.length > 0) {
                await tx.appointment.updateMany({
                    where: { id: { in: ids } },
                    data: {
                        status: client_1.AppointmentStatus.RESCHEDULE_REQUIRED,
                        version: { increment: 1 },
                    },
                });
                await tx.notification.createMany({
                    data: appointments.map((a) => ({
                        userId: a.patientId,
                        message: 'Your doctor had an emergency. Please reschedule your appointment.',
                    })),
                });
            }
            await tx.auditLog.create({
                data: {
                    actorId: user.id,
                    action: 'DOCTOR_CANCEL_SCHEDULE',
                    entityType: 'Doctor',
                    entityId: doctor.id,
                    newValue: {
                        status: client_1.AppointmentStatus.RESCHEDULE_REQUIRED,
                        appointmentIds: ids,
                        affectedCount: ids.length,
                    },
                },
            });
            return ids.length;
        });
        this.emitQueueUpdate(doctor.id);
        return { affectedCount };
    }
    getMyAppointments(patientId) {
        return this.prisma.appointment.findMany({
            where: { patientId },
            include: appointmentInclude,
            orderBy: { slot: { startTime: 'desc' } },
        });
    }
    async findAll(user) {
        let where = {};
        if (user.role === client_1.Role.DOCTOR) {
            const doctor = await this.getDoctorProfile(user.id);
            where = { slot: { doctorId: doctor.id } };
        }
        return this.prisma.appointment.findMany({
            where,
            include: appointmentInclude,
            orderBy: { queueNumber: 'asc' },
        });
    }
    async getQueue(doctorId) {
        const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(new Date());
        const appointments = await this.prisma.appointment.findMany({
            where: {
                slot: { doctorId, startTime: { gte: start, lt: end } },
                status: {
                    in: [
                        client_1.AppointmentStatus.BOOKED,
                        client_1.AppointmentStatus.CHECKED_IN,
                        client_1.AppointmentStatus.IN_PROGRESS,
                    ],
                },
            },
            include: { slot: true },
            orderBy: { queueNumber: 'asc' },
        });
        const current = appointments.find((a) => a.status === client_1.AppointmentStatus.IN_PROGRESS);
        const waiting = appointments
            .filter((a) => a.status !== client_1.AppointmentStatus.IN_PROGRESS)
            .map((a) => ({
            appointmentId: a.id,
            queueNumber: a.queueNumber,
            status: a.status,
            startTime: a.slot.startTime,
        }));
        return {
            doctorId,
            nowServing: current ? current.queueNumber : null,
            waiting,
            waitingCount: waiting.length,
            updatedAt: new Date().toISOString(),
        };
    }
    streamQueue(doctorId) {
        const initial = (0, rxjs_1.from)(this.getQueue(doctorId));
        const updates = this.queueEvents.pipe((0, rxjs_1.filter)((event) => event.doctorId === doctorId), (0, rxjs_1.map)((event) => event.data));
        return (0, rxjs_1.concat)(initial, updates).pipe((0, rxjs_1.map)((data) => ({ data })));
    }
    emitQueueUpdate(doctorId) {
        this.getQueue(doctorId)
            .then((data) => this.queueEvents.next({ doctorId, data }))
            .catch((err) => this.logger.error(`Failed to emit queue update: ${err}`));
    }
    async getDoctorProfile(userId) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor) {
            throw new common_1.NotFoundException('Doctor profile not found for this user');
        }
        return doctor;
    }
};
exports.AppointmentsService = AppointmentsService;
exports.AppointmentsService = AppointmentsService = AppointmentsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AppointmentsService);
//# sourceMappingURL=appointments.service.js.map