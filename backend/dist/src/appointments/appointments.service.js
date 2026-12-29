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
                });
                if (!slot) {
                    throw new common_1.NotFoundException('Time slot not found.');
                }
                if (!slot.isAvailable || slot.isCancelled) {
                    throw new common_1.ConflictException('This time slot is unavailable.');
                }
                const reserved = await tx.timeSlot.updateMany({
                    where: { id: slot.id, isAvailable: true, isCancelled: false },
                    data: { isAvailable: false },
                });
                if (reserved.count === 0) {
                    throw new common_1.ConflictException('This time slot is unavailable.');
                }
                const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(slot.startTime);
                const existingCount = await tx.appointment.count({
                    where: {
                        status: { not: client_1.AppointmentStatus.CANCELLED },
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
                throw new common_1.ConflictException('This time slot is unavailable.');
            }
            if (code === 'P2003') {
                throw new common_1.UnauthorizedException('Your account session is no longer valid. Please sign in again.');
            }
            throw error;
        }
    }
    async reschedule(id, patientId, dto) {
        const result = await this.prisma.$transaction(async (tx) => {
            const appointment = await tx.appointment.findUnique({
                where: { id },
                include: { slot: true },
            });
            if (!appointment) {
                throw new common_1.NotFoundException('Appointment not found.');
            }
            if (appointment.patientId !== patientId) {
                throw new common_1.ForbiddenException('You can only reschedule your own appointments.');
            }
            if (appointment.status !== client_1.AppointmentStatus.RESCHEDULE_REQUIRED) {
                throw new common_1.ConflictException('This appointment does not need rescheduling.');
            }
            const newTimeSlot = await tx.timeSlot.findUnique({
                where: { id: dto.newTimeSlotId },
            });
            if (!newTimeSlot) {
                throw new common_1.NotFoundException('Time slot not found.');
            }
            if (newTimeSlot.doctorId !== appointment.slot.doctorId) {
                throw new common_1.ConflictException('Choose a time slot for the same doctor.');
            }
            if (!newTimeSlot.isAvailable) {
                throw new common_1.ConflictException('This time slot is already booked.');
            }
            const reserved = await tx.timeSlot.updateMany({
                where: { id: newTimeSlot.id, isAvailable: true },
                data: { isAvailable: false },
            });
            if (reserved.count === 0) {
                throw new common_1.ConflictException('This time slot is already booked.');
            }
            const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(newTimeSlot.startTime);
            const existingCount = await tx.appointment.count({
                where: {
                    id: { not: appointment.id },
                    slot: {
                        doctorId: newTimeSlot.doctorId,
                        startTime: { gte: start, lt: end },
                    },
                },
            });
            const queueNumber = existingCount + 1;
            const updated = await tx.appointment.update({
                where: { id: appointment.id },
                data: {
                    slotId: newTimeSlot.id,
                    status: client_1.AppointmentStatus.BOOKED,
                    queueNumber,
                    version: { increment: 1 },
                },
                include: appointmentInclude,
            });
            await tx.auditLog.create({
                data: {
                    actorId: patientId,
                    action: 'APPOINTMENT_RESCHEDULED',
                    entityType: 'Appointment',
                    entityId: appointment.id,
                    oldValue: {
                        slotId: appointment.slotId,
                        status: appointment.status,
                        queueNumber: appointment.queueNumber,
                    },
                    newValue: {
                        slotId: newTimeSlot.id,
                        doctorId: newTimeSlot.doctorId,
                        status: updated.status,
                        queueNumber,
                    },
                },
            });
            return updated;
        }, { maxWait: 10000, timeout: 15000 });
        this.emitQueueUpdate(result.slot.doctorId);
        return result;
    }
    async cancelByPatient(id, patientId) {
        const cancelled = await this.prisma.$transaction(async (tx) => {
            const appointment = await tx.appointment.findUnique({
                where: { id },
                include: {
                    slot: { include: { doctor: true } },
                    patient: { select: { fullName: true } },
                },
            });
            if (!appointment) {
                throw new common_1.NotFoundException('Appointment not found.');
            }
            if (appointment.patientId !== patientId) {
                throw new common_1.ForbiddenException('You can only cancel your own appointments.');
            }
            if (appointment.status !== client_1.AppointmentStatus.BOOKED) {
                throw new common_1.ConflictException('Only booked appointments can be cancelled.');
            }
            const updated = await tx.appointment.update({
                where: { id: appointment.id },
                data: {
                    status: client_1.AppointmentStatus.CANCELLED,
                    version: { increment: 1 },
                },
                include: appointmentInclude,
            });
            if (!appointment.slot.isCancelled) {
                await tx.timeSlot.updateMany({
                    where: { id: appointment.slotId, isCancelled: false },
                    data: { isAvailable: true },
                });
            }
            await tx.auditLog.create({
                data: {
                    actorId: patientId,
                    action: 'CANCEL_APPOINTMENT',
                    entityType: 'Appointment',
                    entityId: appointment.id,
                    oldValue: {
                        status: appointment.status,
                        slotId: appointment.slotId,
                    },
                    newValue: { status: client_1.AppointmentStatus.CANCELLED },
                },
            });
            if (appointment.slot.doctor?.userId) {
                const patientName = appointment.patient?.fullName ?? 'A patient';
                await tx.notification.create({
                    data: {
                        userId: appointment.slot.doctor.userId,
                        message: `${patientName} cancelled their appointment (Queue #${appointment.queueNumber}). The time slot is available again.`,
                    },
                });
            }
            return updated;
        }, { maxWait: 10000, timeout: 15000 });
        this.emitQueueUpdate(cancelled.slot.doctorId);
        return cancelled;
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
            const result = await tx.appointment.findUniqueOrThrow({
                where: { id },
                include: appointmentInclude,
            });
            if (dto.status === client_1.AppointmentStatus.COMPLETED) {
                const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(new Date());
                const waiting = await tx.appointment.findMany({
                    where: {
                        status: {
                            in: [client_1.AppointmentStatus.BOOKED, client_1.AppointmentStatus.CHECKED_IN],
                        },
                        slot: {
                            doctorId: existing.slot.doctorId,
                            startTime: { gte: start, lt: end },
                        },
                    },
                    orderBy: [{ queueNumber: 'asc' }, { slot: { startTime: 'asc' } }],
                    select: { patientId: true },
                });
                if (waiting?.length > 0) {
                    const doctorName = result.slot?.doctor?.user?.fullName ?? 'your doctor';
                    const rawRoom = result.slot?.doctor?.roomNumber?.trim();
                    const roomLabel = rawRoom
                        ? rawRoom.toLowerCase().startsWith('room')
                            ? rawRoom
                            : `Room ${rawRoom}`
                        : 'assigned room';
                    await tx.notification.createMany({
                        data: waiting.map((appt, index) => ({
                            userId: appt.patientId,
                            message: index === 0
                                ? `It's your turn now! Please proceed to ${doctorName} (${roomLabel}).`
                                : `Queue update: ${index} patient(s) ahead of you for ${doctorName}.`,
                        })),
                    });
                }
            }
            return result;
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
            await tx.timeSlot.updateMany({
                where: {
                    doctorId: doctor.id,
                    startTime: { gte: start, lt: end },
                    isAvailable: true,
                },
                data: { isCancelled: true, isAvailable: false },
            });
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
            nowServing: current?.queueNumber ?? waiting[0]?.queueNumber ?? null,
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