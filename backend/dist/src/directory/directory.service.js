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
const SLOTS_TO_CREATE = 4;
let DirectoryService = class DirectoryService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    getBranches() {
        return this.prisma.branch.findMany({ orderBy: { name: 'asc' } });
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
            where: { approvalStatus: client_1.DoctorApprovalStatus.PENDING },
            include: {
                user: { select: { fullName: true, email: true } },
                branch: true,
            },
            orderBy: { user: { fullName: 'asc' } },
        });
    }
    getMyDoctor(userId) {
        return this.prisma.doctor.findUnique({
            where: { userId },
            include: { branch: true },
        });
    }
    getSlots(doctorId) {
        return this.prisma.timeSlot.findMany({
            where: { doctorId },
            orderBy: { startTime: 'asc' },
        });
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
        });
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
                await this.createTodaySlots(tx, doctor.id, dto.branchId, DEFAULT_SLOT_DURATION_MINUTES);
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
                        },
                    },
                });
                return doctor;
            });
        }
        catch (error) {
            this.throwEmailConflict(error);
        }
    }
    async requestToJoin(userId, dto) {
        const branch = await this.prisma.branch.findUnique({
            where: { id: dto.branchId },
        });
        if (!branch) {
            throw new common_1.NotFoundException('Branch not found');
        }
        const doctor = await this.prisma.doctor.findUnique({
            where: { userId },
        });
        if (!doctor) {
            throw new common_1.NotFoundException('Doctor profile not found');
        }
        return this.prisma.$transaction(async (tx) => {
            await tx.timeSlot.deleteMany({
                where: {
                    doctorId: doctor.id,
                    isAvailable: true,
                    startTime: { gte: new Date() },
                },
            });
            const updated = await tx.doctor.update({
                where: { id: doctor.id },
                data: {
                    branchId: dto.branchId,
                    approvalStatus: client_1.DoctorApprovalStatus.PENDING,
                },
                include: { branch: true },
            });
            await tx.auditLog.create({
                data: {
                    actorId: userId,
                    action: 'DOCTOR_JOIN_REQUEST',
                    entityType: 'Doctor',
                    entityId: doctor.id,
                    oldValue: { branchId: doctor.branchId, status: doctor.approvalStatus },
                    newValue: { branchId: dto.branchId, status: updated.approvalStatus },
                },
            });
            return updated;
        });
    }
    async updateDoctorApproval(doctorId, dto, ownerId) {
        const doctor = await this.prisma.doctor.findUnique({
            where: { id: doctorId },
            include: { user: true },
        });
        if (!doctor) {
            throw new common_1.NotFoundException('Doctor not found');
        }
        if (dto.status === client_1.DoctorApprovalStatus.APPROVED && !doctor.branchId) {
            throw new common_1.BadRequestException('Doctor must request a branch before approval');
        }
        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.doctor.update({
                where: { id: doctor.id },
                data: { approvalStatus: dto.status },
                include: {
                    user: { select: { id: true, fullName: true, email: true } },
                    branch: true,
                },
            });
            await tx.timeSlot.deleteMany({
                where: {
                    doctorId: doctor.id,
                    isAvailable: true,
                    startTime: { gte: new Date() },
                },
            });
            if (dto.status === client_1.DoctorApprovalStatus.APPROVED && updated.branchId) {
                await this.createTodaySlots(tx, doctor.id, updated.branchId, doctor.slotDurationMinutes);
            }
            const statusMessage = dto.status === client_1.DoctorApprovalStatus.APPROVED
                ? `Your request to join ${updated.branch?.name ?? 'the branch'} was approved. You can now manage your appointments.`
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
                    newValue: { status: dto.status, branchId: updated.branchId },
                },
            });
            return updated;
        });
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
                    startTime: { gte: new Date(), lt: end },
                },
            });
            await this.createTodaySlots(tx, doctor.id, branchId, dto.slotDurationMinutes, start, end);
            return updated;
        });
    }
    async createTodaySlots(tx, doctorId, branchId, durationMinutes, dayStart, dayEnd) {
        const range = (0, dhaka_day_1.getDhakaDayRange)(new Date());
        const startOfDay = dayStart ?? range.start;
        const endOfDay = dayEnd ?? range.end;
        const durationMs = durationMinutes * 60 * 1000;
        const firstStart = Math.ceil(Math.max(Date.now(), startOfDay.getTime()) / durationMs) *
            durationMs;
        const occupied = await tx.timeSlot.findMany({
            where: {
                doctorId,
                isAvailable: false,
                startTime: { gte: startOfDay, lt: endOfDay },
            },
            select: { startTime: true, endTime: true },
        });
        const slots = [];
        for (let start = firstStart; start + durationMs <= endOfDay.getTime() && slots.length < SLOTS_TO_CREATE; start += durationMs) {
            const end = start + durationMs;
            const overlapsBooking = occupied.some((slot) => start < slot.endTime.getTime() && end > slot.startTime.getTime());
            if (!overlapsBooking) {
                const startTime = new Date(start);
                slots.push({
                    doctorId,
                    branchId,
                    startTime,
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