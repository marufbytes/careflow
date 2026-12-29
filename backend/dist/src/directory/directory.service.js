"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DirectoryService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const dhaka_day_1 = require("../appointments/dhaka-day");
const prisma_service_1 = require("../prisma/prisma.service");
const DEFAULT_SLOT_DURATION_MINUTES = 15;
const DHAKA_UTC_OFFSET = '+06:00';
const TX_OPTIONS = { maxWait: 10000, timeout: 15000 };
let DirectoryService = class DirectoryService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    getBranches() {
        return this.prisma.branch.findMany({
            orderBy: { name: 'asc' },
            include: {
                doctors: {
                    where: { approvalStatus: client_1.DoctorApprovalStatus.APPROVED },
                    select: {
                        id: true,
                        specialization: true,
                        roomNumber: true,
                        scheduleStartTime: true,
                        scheduleEndTime: true,
                        slotDurationMinutes: true,
                        user: { select: { fullName: true, email: true } },
                    },
                    orderBy: { user: { fullName: 'asc' } },
                },
            },
        });
    }
    getDoctors(branchId) {
        return this.prisma.doctor.findMany({
            where: { branchId, approvalStatus: client_1.DoctorApprovalStatus.APPROVED },
            include: {
                user: { select: { fullName: true, email: true } },
                branch: true,
            },
            orderBy: { user: { fullName: 'asc' } },
        });
    }
    getDoctorRequests() {
        return this.prisma.doctor.findMany({
            where: {
                approvalStatus: {
                    in: [
                        client_1.DoctorApprovalStatus.PENDING,
                        client_1.DoctorApprovalStatus.CHANGES_REQUESTED,
                    ],
                },
            },
            include: {
                user: { select: { fullName: true, email: true } },
                branch: true,
                requestedBranch: true,
            },
            orderBy: { user: { fullName: 'asc' } },
        });
    }
    getMyDoctor(userId) {
        return this.prisma.doctor.findUnique({
            where: { userId },
            include: { branch: true, requestedBranch: true },
        });
    }
    async getSlots(doctorId, date) {
        let targetDate = new Date();
        if (date) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                throw new common_1.BadRequestException('date must use YYYY-MM-DD format.');
            }
            targetDate = new Date(`${date}T00:00:00${DHAKA_UTC_OFFSET}`);
            const parsedDay = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Dhaka',
            }).format(targetDate);
            if (Number.isNaN(targetDate.getTime()) || parsedDay !== date) {
                throw new common_1.BadRequestException('date must be a valid calendar date.');
            }
        }
        const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(targetDate);
        if (!doctorId) {
            return this.prisma.timeSlot.findMany({
                where: { startTime: { gte: start, lt: end } },
                orderBy: { startTime: 'asc' },
            });
        }
        const existing = await this.prisma.timeSlot.findMany({
            where: { doctorId, startTime: { gte: start, lt: end } },
            orderBy: { startTime: 'asc' },
        });
        if (existing.length > 0) {
            return existing;
        }
        const doctor = await this.prisma.doctor.findUnique({
            where: { id: doctorId },
        });
        if (doctor &&
            doctor.approvalStatus === client_1.DoctorApprovalStatus.APPROVED &&
            doctor.branchId &&
            doctor.scheduleStartTime &&
            doctor.scheduleEndTime) {
            await this.createTodaySlots(this.prisma, doctor.id, doctor.branchId, doctor.slotDurationMinutes, doctor.scheduleStartTime, doctor.scheduleEndTime, targetDate);
            return this.prisma.timeSlot.findMany({
                where: { doctorId, startTime: { gte: start, lt: end } },
                orderBy: { startTime: 'asc' },
            });
        }
        return existing;
    }
    async checkRoomClash(branchId, roomNumber, startTime, endTime, excludeDoctorId) {
        if (!startTime || !endTime || startTime >= endTime) {
            throw new common_1.BadRequestException('End time must be after start time.');
        }
        const normalizedRoom = roomNumber.trim();
        if (!normalizedRoom) {
            throw new common_1.BadRequestException('Room number is required.');
        }
        const existingDoctors = await this.prisma.doctor.findMany({
            where: {
                branchId,
                approvalStatus: client_1.DoctorApprovalStatus.APPROVED,
                roomNumber: { equals: normalizedRoom, mode: 'insensitive' },
                ...(excludeDoctorId ? { id: { not: excludeDoctorId } } : {}),
            },
            include: { user: { select: { fullName: true } } },
        });
        for (const existing of existingDoctors) {
            if (!existing.scheduleStartTime || !existing.scheduleEndTime) {
                continue;
            }
            if (startTime < existing.scheduleEndTime &&
                endTime > existing.scheduleStartTime) {
                throw new common_1.ConflictException(`Time clash! ${normalizedRoom} is already assigned to ${existing.user.fullName} (${existing.scheduleStartTime} - ${existing.scheduleEndTime}).`);
            }
        }
    }
    async createBranch(dto, actorId) {
        return this.prisma.$transaction(async (tx) => {
            const branch = await tx.branch.create({ data: dto });
            await tx.auditLog.create({
                data: {
                    actorId,
                    action: 'CREATE_BRANCH',
                    entityType: 'Branch',
                    entityId: branch.id,
                    newValue: { name: branch.name, address: branch.address },
                },
            });
            return branch;
        }, TX_OPTIONS);
    }
    async createDoctor(dto, actorId) {
        const existingUser = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });
        if (existingUser) {
            throw new common_1.ConflictException('Email is already registered');
        }
        const branch = await this.prisma.branch.findUnique({
            where: { id: dto.branchId },
        });
        if (!branch) {
            throw new common_1.NotFoundException('Branch not found');
        }
        const roomNumber = dto.roomNumber.trim();
        await this.checkRoomClash(dto.branchId, roomNumber, dto.scheduleStartTime, dto.scheduleEndTime);
        const passwordHash = await bcrypt.hash(dto.password, 10);
        try {
            return await this.prisma.$transaction(async (tx) => {
                const user = await tx.user.create({
                    data: {
                        fullName: dto.fullName,
                        email: dto.email,
                        passwordHash,
                        role: client_1.Role.DOCTOR,
                    },
                });
                const doctor = await tx.doctor.create({
                    data: {
                        userId: user.id,
                        branchId: dto.branchId,
                        specialization: dto.specialization,
                        roomNumber,
                        scheduleStartTime: dto.scheduleStartTime,
                        scheduleEndTime: dto.scheduleEndTime,
                        approvalStatus: client_1.DoctorApprovalStatus.APPROVED,
                        slotDurationMinutes: DEFAULT_SLOT_DURATION_MINUTES,
                    },
                    include: {
                        user: {
                            select: { id: true, fullName: true, email: true, role: true },
                        },
                        branch: true,
                    },
                });
                await this.createTodaySlots(tx, doctor.id, dto.branchId, DEFAULT_SLOT_DURATION_MINUTES, dto.scheduleStartTime, dto.scheduleEndTime);
                await tx.auditLog.create({
                    data: {
                        actorId,
                        action: 'CREATE_DOCTOR',
                        entityType: 'Doctor',
                        entityId: doctor.id,
                        newValue: {
                            userId: user.id,
                            email: user.email,
                            branchId: dto.branchId,
                            specialization: dto.specialization,
                            roomNumber,
                            scheduleStartTime: dto.scheduleStartTime,
                            scheduleEndTime: dto.scheduleEndTime,
                        },
                    },
                });
                return doctor;
            }, TX_OPTIONS);
        }
        catch (error) {
            this.throwEmailConflict(error);
        }
    }
    async requestToJoin(userId, dto) {
        if (dto.scheduleStartTime &&
            dto.scheduleEndTime &&
            dto.scheduleStartTime >= dto.scheduleEndTime) {
            throw new common_1.BadRequestException('End time must be after start time.');
        }
        const branch = await this.prisma.branch.findUnique({
            where: { id: dto.branchId },
        });
        if (!branch) {
            throw new common_1.NotFoundException('Branch not found');
        }
        const doctor = await this.prisma.doctor.findUnique({
            where: { userId },
            include: { user: { select: { fullName: true } } },
        });
        if (!doctor) {
            throw new common_1.NotFoundException('Doctor profile not found');
        }
        const specialization = (dto.specialization ?? doctor.specialization).trim();
        if (!specialization) {
            throw new common_1.BadRequestException('Please provide your specialization with the join request.');
        }
        const scheduleStartTime = dto.scheduleStartTime ??
            doctor.requestedScheduleStartTime ??
            doctor.scheduleStartTime;
        const scheduleEndTime = dto.scheduleEndTime ?? doctor.requestedScheduleEndTime ?? doctor.scheduleEndTime;
        const roomNumber = dto.roomNumber?.trim() || doctor.requestedRoomNumber || doctor.roomNumber;
        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.doctor.update({
                where: { id: doctor.id },
                data: {
                    requestedBranchId: dto.branchId,
                    specialization,
                    requestedRoomNumber: roomNumber,
                    requestedScheduleStartTime: scheduleStartTime,
                    requestedScheduleEndTime: scheduleEndTime,
                    approvalStatus: client_1.DoctorApprovalStatus.PENDING,
                    ownerRequestNote: null,
                },
                include: { branch: true, requestedBranch: true },
            });
            await tx.auditLog.create({
                data: {
                    actorId: userId,
                    action: 'DOCTOR_JOIN_REQUEST',
                    entityType: 'Doctor',
                    entityId: doctor.id,
                    oldValue: {
                        branchId: doctor.requestedBranchId ?? doctor.branchId,
                        roomNumber: doctor.requestedRoomNumber ?? doctor.roomNumber,
                        scheduleStartTime: doctor.requestedScheduleStartTime ?? doctor.scheduleStartTime,
                        scheduleEndTime: doctor.requestedScheduleEndTime ?? doctor.scheduleEndTime,
                        status: doctor.approvalStatus,
                    },
                    newValue: {
                        branchId: updated.requestedBranchId,
                        specialization,
                        status: updated.approvalStatus,
                        scheduleStartTime: updated.requestedScheduleStartTime,
                        scheduleEndTime: updated.requestedScheduleEndTime,
                        roomNumber: updated.requestedRoomNumber,
                    },
                },
            });
            const owners = await tx.user.findMany({
                where: { role: client_1.Role.OWNER },
                select: { id: true },
            });
            if (owners.length > 0) {
                const requestSummary = `${doctor.user.fullName} submitted a schedule/room/branch request. Branch: ${branch.name}; room: ${roomNumber ?? 'not specified'}; time: ${scheduleStartTime ?? 'not specified'} - ${scheduleEndTime ?? 'not specified'}.`;
                await tx.notification.createMany({
                    data: owners.map((owner) => ({ userId: owner.id, message: requestSummary })),
                });
            }
            return updated;
        }, TX_OPTIONS);
    }
    async requestDoctorChanges(doctorId, ownerId, dto) {
        const doctor = await this.prisma.doctor.findUnique({
            where: { id: doctorId },
            include: { user: { select: { fullName: true } } },
        });
        if (!doctor)
            throw new common_1.NotFoundException('Doctor not found');
        if (doctor.approvalStatus !== client_1.DoctorApprovalStatus.PENDING &&
            doctor.approvalStatus !== client_1.DoctorApprovalStatus.CHANGES_REQUESTED) {
            throw new common_1.ConflictException('This doctor request is no longer pending.');
        }
        const note = dto.note?.trim() || null;
        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.doctor.update({
                where: { id: doctor.id },
                data: {
                    approvalStatus: client_1.DoctorApprovalStatus.CHANGES_REQUESTED,
                    ownerRequestNote: note,
                },
                include: { user: true, requestedBranch: true },
            });
            await tx.notification.create({
                data: {
                    userId: doctor.userId,
                    message: note
                        ? `The owner asked you to update your schedule request: ${note}`
                        : 'The owner asked you to submit a different branch, room, or working time.',
                },
            });
            await tx.auditLog.create({
                data: {
                    actorId: ownerId,
                    action: 'REQUEST_DOCTOR_CHANGES',
                    entityType: 'Doctor',
                    entityId: doctor.id,
                    oldValue: { status: doctor.approvalStatus },
                    newValue: {
                        status: updated.approvalStatus,
                        note,
                        branchId: doctor.requestedBranchId,
                        roomNumber: doctor.requestedRoomNumber,
                        scheduleStartTime: doctor.requestedScheduleStartTime,
                        scheduleEndTime: doctor.requestedScheduleEndTime,
                    },
                },
            });
            return updated;
        }, TX_OPTIONS);
    }
    async cancelDoctorRequest(userId) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor)
            throw new common_1.NotFoundException('Doctor profile not found');
        if (doctor.approvalStatus !== client_1.DoctorApprovalStatus.PENDING &&
            doctor.approvalStatus !== client_1.DoctorApprovalStatus.CHANGES_REQUESTED) {
            throw new common_1.ConflictException('There is no active request to cancel.');
        }
        return this.prisma.$transaction(async (tx) => {
            const restoredStatus = doctor.branchId
                ? client_1.DoctorApprovalStatus.APPROVED
                : client_1.DoctorApprovalStatus.REJECTED;
            const updated = await tx.doctor.update({
                where: { id: doctor.id },
                data: {
                    approvalStatus: restoredStatus,
                    requestedBranchId: null,
                    requestedRoomNumber: null,
                    requestedScheduleStartTime: null,
                    requestedScheduleEndTime: null,
                    ownerRequestNote: null,
                },
                include: { branch: true },
            });
            await tx.auditLog.create({
                data: {
                    actorId: userId,
                    action: 'CANCEL_DOCTOR_REQUEST',
                    entityType: 'Doctor',
                    entityId: doctor.id,
                    oldValue: {
                        status: doctor.approvalStatus,
                        branchId: doctor.requestedBranchId,
                        roomNumber: doctor.requestedRoomNumber,
                        scheduleStartTime: doctor.requestedScheduleStartTime,
                        scheduleEndTime: doctor.requestedScheduleEndTime,
                    },
                    newValue: { status: restoredStatus },
                },
            });
            return updated;
        }, TX_OPTIONS);
    }
    async updateDoctorApproval(doctorId, dto, ownerId) {
        const doctor = await this.prisma.doctor.findUnique({
            where: { id: doctorId },
            include: { user: true },
        });
        if (!doctor) {
            throw new common_1.NotFoundException('Doctor not found');
        }
        const requestedBranchId = doctor.requestedBranchId ?? doctor.branchId;
        const resolvedRoom = (dto.roomNumber ?? doctor.requestedRoomNumber ?? doctor.roomNumber ?? '').trim();
        const resolvedStart = dto.scheduleStartTime ??
            doctor.requestedScheduleStartTime ??
            doctor.scheduleStartTime ??
            '09:00';
        const resolvedEnd = dto.scheduleEndTime ??
            doctor.requestedScheduleEndTime ??
            doctor.scheduleEndTime ??
            '13:00';
        if (dto.status === client_1.DoctorApprovalStatus.APPROVED) {
            if (!requestedBranchId) {
                throw new common_1.BadRequestException('Doctor must request a branch before approval');
            }
            if (!resolvedRoom) {
                throw new common_1.BadRequestException('Room number is required to approve a doctor.');
            }
            await this.checkRoomClash(requestedBranchId, resolvedRoom, resolvedStart, resolvedEnd, doctor.id);
        }
        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.doctor.update({
                where: { id: doctor.id },
                data: {
                    approvalStatus: dto.status,
                    ...(dto.status === client_1.DoctorApprovalStatus.APPROVED
                        ? {
                            branchId: requestedBranchId,
                            roomNumber: resolvedRoom,
                            scheduleStartTime: resolvedStart,
                            scheduleEndTime: resolvedEnd,
                            requestedBranchId: null,
                            requestedRoomNumber: null,
                            requestedScheduleStartTime: null,
                            requestedScheduleEndTime: null,
                            ownerRequestNote: null,
                        }
                        : {
                            requestedBranchId: null,
                            requestedRoomNumber: null,
                            requestedScheduleStartTime: null,
                            requestedScheduleEndTime: null,
                            ownerRequestNote: null,
                        }),
                },
                include: {
                    user: { select: { id: true, fullName: true, email: true } },
                    branch: true,
                },
            });
            if (dto.status === client_1.DoctorApprovalStatus.APPROVED && updated.branchId) {
                const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(new Date());
                await tx.timeSlot.deleteMany({
                    where: {
                        doctorId: doctor.id,
                        isAvailable: true,
                        startTime: { gte: start, lt: end },
                    },
                });
                await this.createTodaySlots(tx, doctor.id, updated.branchId, doctor.slotDurationMinutes, resolvedStart, resolvedEnd);
            }
            const statusMessage = dto.status === client_1.DoctorApprovalStatus.APPROVED
                ? `Your request to join ${updated.branch?.name ?? 'the branch'} (${resolvedRoom}, ${resolvedStart} - ${resolvedEnd}) was approved. You can now manage your appointments.`
                : `Your request to join ${updated.branch?.name ?? 'the branch'} was rejected. You can submit another request from your dashboard.`;
            await tx.notification.create({
                data: { userId: doctor.userId, message: statusMessage },
            });
            await tx.auditLog.create({
                data: {
                    actorId: ownerId,
                    action: dto.status === client_1.DoctorApprovalStatus.APPROVED
                        ? 'APPROVE_DOCTOR'
                        : 'REJECT_DOCTOR',
                    entityType: 'Doctor',
                    entityId: doctor.id,
                    oldValue: { status: doctor.approvalStatus },
                    newValue: {
                        status: dto.status,
                        branchId: updated.branchId,
                        ...(dto.status === client_1.DoctorApprovalStatus.APPROVED
                            ? {
                                roomNumber: resolvedRoom,
                                scheduleStartTime: resolvedStart,
                                scheduleEndTime: resolvedEnd,
                            }
                            : {}),
                    },
                },
            });
            return updated;
        }, TX_OPTIONS);
    }
    async updateSlotDuration(userId, dto) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor) {
            throw new common_1.NotFoundException('Doctor profile not found');
        }
        if (doctor.approvalStatus !== client_1.DoctorApprovalStatus.APPROVED) {
            throw new common_1.ForbiddenException('Only approved doctors can update slot duration');
        }
        if (!doctor.branchId) {
            throw new common_1.BadRequestException('Choose a branch before updating slot duration');
        }
        const branchId = doctor.branchId;
        const scheduleStart = doctor.scheduleStartTime ?? '09:00';
        const scheduleEnd = doctor.scheduleEndTime ?? '13:00';
        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.doctor.update({
                where: { id: doctor.id },
                data: { slotDurationMinutes: dto.slotDurationMinutes },
            });
            const { start, end } = (0, dhaka_day_1.getDhakaDayRange)(new Date());
            await tx.timeSlot.deleteMany({
                where: {
                    doctorId: doctor.id,
                    isAvailable: true,
                    startTime: { gte: start, lt: end },
                },
            });
            await this.createTodaySlots(tx, doctor.id, branchId, dto.slotDurationMinutes, scheduleStart, scheduleEnd);
            return updated;
        }, TX_OPTIONS);
    }
    async createTodaySlots(tx, doctorId, branchId, durationMinutes, scheduleStartTime, scheduleEndTime, targetDate = new Date()) {
        const today = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Dhaka',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(targetDate);
        const windowStart = new Date(`${today}T${scheduleStartTime}:00${DHAKA_UTC_OFFSET}`).getTime();
        const windowEnd = new Date(`${today}T${scheduleEndTime}:00${DHAKA_UTC_OFFSET}`).getTime();
        const durationMs = durationMinutes * 60 * 1000;
        if (Number.isNaN(windowStart) ||
            Number.isNaN(windowEnd) ||
            windowStart >= windowEnd) {
            return;
        }
        const { start: dayStart, end: dayEnd } = (0, dhaka_day_1.getDhakaDayRange)(targetDate);
        const occupied = await tx.timeSlot.findMany({
            where: {
                doctorId,
                isAvailable: false,
                startTime: { gte: dayStart, lt: dayEnd },
            },
            select: { startTime: true, endTime: true },
        });
        const slots = [];
        for (let start = windowStart; start + durationMs <= windowEnd; start += durationMs) {
            const end = start + durationMs;
            const overlapsBooking = occupied.some((slot) => start < slot.endTime.getTime() && end > slot.startTime.getTime());
            if (!overlapsBooking) {
                slots.push({
                    doctorId,
                    branchId,
                    startTime: new Date(start),
                    endTime: new Date(end),
                    isAvailable: true,
                });
            }
        }
        if (slots.length > 0) {
            await tx.timeSlot.createMany({ data: slots, skipDuplicates: true });
        }
    }
    throwEmailConflict(error) {
        if (error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002') {
            throw new common_1.ConflictException('Email is already registered');
        }
        throw error;
    }
};
exports.DirectoryService = DirectoryService;
exports.DirectoryService = DirectoryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DirectoryService);
//# sourceMappingURL=directory.service.js.map