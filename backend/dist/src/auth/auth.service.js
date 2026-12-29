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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const prisma_service_1 = require("../prisma/prisma.service");
let AuthService = class AuthService {
    prisma;
    jwtService;
    constructor(prisma, jwtService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
    }
    async register(dto) {
        const existing = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });
        if (existing) {
            throw new common_1.ConflictException('Email is already registered');
        }
        const role = dto.role ?? client_1.Role.PATIENT;
        let requestedBranchName = null;
        if (role === client_1.Role.DOCTOR) {
            if (dto.scheduleStartTime &&
                dto.scheduleEndTime &&
                dto.scheduleStartTime >= dto.scheduleEndTime) {
                throw new common_1.BadRequestException('End time must be after start time.');
            }
            if (dto.requestedBranchId) {
                const branch = await this.prisma.branch.findUnique({
                    where: { id: dto.requestedBranchId },
                });
                if (!branch) {
                    throw new common_1.NotFoundException('Requested branch not found');
                }
                requestedBranchName = branch.name;
            }
        }
        const passwordHash = await bcrypt.hash(dto.password, 10);
        const user = await this.prisma.$transaction(async (tx) => {
            const createdUser = await tx.user.create({
                data: {
                    fullName: dto.fullName,
                    email: dto.email,
                    age: role === client_1.Role.PATIENT ? dto.age : undefined,
                    passwordHash,
                    role,
                },
            });
            if (role === client_1.Role.DOCTOR) {
                await tx.doctor.create({
                    data: {
                        userId: createdUser.id,
                        requestedBranchId: dto.requestedBranchId ?? null,
                        specialization: dto.specialization?.trim() ?? '',
                        requestedRoomNumber: dto.roomNumber?.trim() || null,
                        requestedScheduleStartTime: dto.scheduleStartTime ?? null,
                        requestedScheduleEndTime: dto.scheduleEndTime ?? null,
                        approvalStatus: client_1.DoctorApprovalStatus.PENDING,
                    },
                });
                const owners = await tx.user.findMany({
                    where: { role: client_1.Role.OWNER },
                    select: { id: true },
                });
                if (owners.length > 0) {
                    const requestSummary = `${createdUser.fullName} submitted a doctor registration request. Branch: ${requestedBranchName ?? 'not selected'}; room: ${dto.roomNumber?.trim() || 'not specified'}; time: ${dto.scheduleStartTime ?? 'not specified'} - ${dto.scheduleEndTime ?? 'not specified'}.`;
                    await tx.notification.createMany({
                        data: owners.map((owner) => ({ userId: owner.id, message: requestSummary })),
                    });
                }
            }
            return createdUser;
        });
        return this.buildAuthResponse(user);
    }
    async login(dto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
        if (!passwordMatches) {
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        return this.buildAuthResponse(user);
    }
    async getMe(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { doctorProfile: { include: { branch: true } } },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const { passwordHash, ...safeUser } = user;
        return {
            ...safeUser,
            doctor: safeUser.doctorProfile ?? null,
        };
    }
    async updateProfile(userId, dto) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { doctorProfile: true },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        await this.prisma.$transaction(async (tx) => {
            const userData = {};
            if (dto.fullName !== undefined) {
                userData.fullName = dto.fullName.trim();
            }
            if (user.role === client_1.Role.PATIENT && dto.age !== undefined) {
                userData.age = dto.age;
            }
            if (Object.keys(userData).length > 0) {
                await tx.user.update({
                    where: { id: userId },
                    data: userData,
                });
            }
            if (user.role === client_1.Role.DOCTOR &&
                user.doctorProfile &&
                dto.specialization !== undefined) {
                await tx.doctor.update({
                    where: { id: user.doctorProfile.id },
                    data: { specialization: dto.specialization.trim() },
                });
            }
        });
        return this.getMe(userId);
    }
    async deleteProfile(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { doctorProfile: true },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (user.role === client_1.Role.OWNER) {
            throw new common_1.BadRequestException('Owner account cannot be deleted');
        }
        await this.prisma.$transaction(async (tx) => {
            const patientAppointments = await tx.appointment.findMany({
                where: { patientId: userId },
                select: { id: true, slotId: true },
            });
            if (patientAppointments.length > 0) {
                await tx.appointment.deleteMany({ where: { patientId: userId } });
                await tx.timeSlot.updateMany({
                    where: { id: { in: patientAppointments.map((a) => a.slotId) } },
                    data: { isAvailable: true },
                });
            }
            if (user.doctorProfile) {
                const doctorSlots = await tx.timeSlot.findMany({
                    where: { doctorId: user.doctorProfile.id },
                    select: { id: true },
                });
                const slotIds = doctorSlots.map((s) => s.id);
                if (slotIds.length > 0) {
                    await tx.appointment.deleteMany({
                        where: { slotId: { in: slotIds } },
                    });
                    await tx.timeSlot.deleteMany({
                        where: { id: { in: slotIds } },
                    });
                }
                await tx.doctor.delete({ where: { id: user.doctorProfile.id } });
            }
            await tx.notification.deleteMany({ where: { userId } });
            await tx.auditLog.deleteMany({ where: { actorId: userId } });
            await tx.user.delete({ where: { id: userId } });
            const owner = await tx.user.findFirst({
                where: { role: client_1.Role.OWNER },
                select: { id: true },
            });
            if (owner) {
                await tx.auditLog.create({
                    data: {
                        actorId: owner.id,
                        action: 'DELETE_ACCOUNT',
                        entityType: 'User',
                        entityId: user.id,
                        oldValue: {
                            email: user.email,
                            fullName: user.fullName,
                            role: user.role,
                        },
                    },
                });
            }
        });
        return { deleted: true };
    }
    buildAuthResponse(user) {
        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };
        const accessToken = this.jwtService.sign(payload);
        const { passwordHash, ...safeUser } = user;
        return { accessToken, user: safeUser };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService])
], AuthService);
//# sourceMappingURL=auth.service.js.map