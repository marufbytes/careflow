import { MessageEvent } from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { Observable } from 'rxjs';
import { JwtUser } from '../auth/jwt-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
export interface QueueSnapshot {
    doctorId: string;
    nowServing: number | null;
    waiting: {
        appointmentId: string;
        queueNumber: number;
        status: AppointmentStatus;
        startTime: Date;
    }[];
    waitingCount: number;
    updatedAt: string;
}
export declare class AppointmentsService {
    private prisma;
    private readonly logger;
    private queueEvents;
    constructor(prisma: PrismaService);
    book(patientId: string, dto: BookAppointmentDto): Promise<{
        slot: {
            branch: {
                name: string;
                id: string;
                address: string;
                createdAt: Date;
            };
            doctor: {
                user: {
                    email: string;
                    fullName: string;
                };
            } & {
                id: string;
                roomNumber: string | null;
                specialization: string;
                requestedRoomNumber: string | null;
                scheduleStartTime: string | null;
                scheduleEndTime: string | null;
                requestedScheduleStartTime: string | null;
                requestedScheduleEndTime: string | null;
                ownerRequestNote: string | null;
                approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
                slotDurationMinutes: number;
                userId: string;
                branchId: string | null;
                requestedBranchId: string | null;
            };
        } & {
            id: string;
            branchId: string;
            isAvailable: boolean;
            startTime: Date;
            endTime: Date;
            isCancelled: boolean;
            doctorId: string;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
            age: number | null;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        patientId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        queueNumber: number;
        version: number;
        updatedAt: Date;
    }>;
    reschedule(id: string, patientId: string, dto: RescheduleAppointmentDto): Promise<{
        slot: {
            branch: {
                name: string;
                id: string;
                address: string;
                createdAt: Date;
            };
            doctor: {
                user: {
                    email: string;
                    fullName: string;
                };
            } & {
                id: string;
                roomNumber: string | null;
                specialization: string;
                requestedRoomNumber: string | null;
                scheduleStartTime: string | null;
                scheduleEndTime: string | null;
                requestedScheduleStartTime: string | null;
                requestedScheduleEndTime: string | null;
                ownerRequestNote: string | null;
                approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
                slotDurationMinutes: number;
                userId: string;
                branchId: string | null;
                requestedBranchId: string | null;
            };
        } & {
            id: string;
            branchId: string;
            isAvailable: boolean;
            startTime: Date;
            endTime: Date;
            isCancelled: boolean;
            doctorId: string;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
            age: number | null;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        patientId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        queueNumber: number;
        version: number;
        updatedAt: Date;
    }>;
    cancelByPatient(id: string, patientId: string): Promise<{
        slot: {
            branch: {
                name: string;
                id: string;
                address: string;
                createdAt: Date;
            };
            doctor: {
                user: {
                    email: string;
                    fullName: string;
                };
            } & {
                id: string;
                roomNumber: string | null;
                specialization: string;
                requestedRoomNumber: string | null;
                scheduleStartTime: string | null;
                scheduleEndTime: string | null;
                requestedScheduleStartTime: string | null;
                requestedScheduleEndTime: string | null;
                ownerRequestNote: string | null;
                approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
                slotDurationMinutes: number;
                userId: string;
                branchId: string | null;
                requestedBranchId: string | null;
            };
        } & {
            id: string;
            branchId: string;
            isAvailable: boolean;
            startTime: Date;
            endTime: Date;
            isCancelled: boolean;
            doctorId: string;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
            age: number | null;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        patientId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        queueNumber: number;
        version: number;
        updatedAt: Date;
    }>;
    updateStatus(id: string, dto: UpdateStatusDto, user: JwtUser): Promise<{
        slot: {
            branch: {
                name: string;
                id: string;
                address: string;
                createdAt: Date;
            };
            doctor: {
                user: {
                    email: string;
                    fullName: string;
                };
            } & {
                id: string;
                roomNumber: string | null;
                specialization: string;
                requestedRoomNumber: string | null;
                scheduleStartTime: string | null;
                scheduleEndTime: string | null;
                requestedScheduleStartTime: string | null;
                requestedScheduleEndTime: string | null;
                ownerRequestNote: string | null;
                approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
                slotDurationMinutes: number;
                userId: string;
                branchId: string | null;
                requestedBranchId: string | null;
            };
        } & {
            id: string;
            branchId: string;
            isAvailable: boolean;
            startTime: Date;
            endTime: Date;
            isCancelled: boolean;
            doctorId: string;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
            age: number | null;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        patientId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        queueNumber: number;
        version: number;
        updatedAt: Date;
    }>;
    cancelDay(user: JwtUser): Promise<{
        affectedCount: number;
    }>;
    getMyAppointments(patientId: string): Prisma.PrismaPromise<({
        slot: {
            branch: {
                name: string;
                id: string;
                address: string;
                createdAt: Date;
            };
            doctor: {
                user: {
                    email: string;
                    fullName: string;
                };
            } & {
                id: string;
                roomNumber: string | null;
                specialization: string;
                requestedRoomNumber: string | null;
                scheduleStartTime: string | null;
                scheduleEndTime: string | null;
                requestedScheduleStartTime: string | null;
                requestedScheduleEndTime: string | null;
                ownerRequestNote: string | null;
                approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
                slotDurationMinutes: number;
                userId: string;
                branchId: string | null;
                requestedBranchId: string | null;
            };
        } & {
            id: string;
            branchId: string;
            isAvailable: boolean;
            startTime: Date;
            endTime: Date;
            isCancelled: boolean;
            doctorId: string;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
            age: number | null;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        patientId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        queueNumber: number;
        version: number;
        updatedAt: Date;
    })[]>;
    findAll(user: JwtUser): Promise<({
        slot: {
            branch: {
                name: string;
                id: string;
                address: string;
                createdAt: Date;
            };
            doctor: {
                user: {
                    email: string;
                    fullName: string;
                };
            } & {
                id: string;
                roomNumber: string | null;
                specialization: string;
                requestedRoomNumber: string | null;
                scheduleStartTime: string | null;
                scheduleEndTime: string | null;
                requestedScheduleStartTime: string | null;
                requestedScheduleEndTime: string | null;
                ownerRequestNote: string | null;
                approvalStatus: import("@prisma/client").$Enums.DoctorApprovalStatus;
                slotDurationMinutes: number;
                userId: string;
                branchId: string | null;
                requestedBranchId: string | null;
            };
        } & {
            id: string;
            branchId: string;
            isAvailable: boolean;
            startTime: Date;
            endTime: Date;
            isCancelled: boolean;
            doctorId: string;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
            age: number | null;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        patientId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        queueNumber: number;
        version: number;
        updatedAt: Date;
    })[]>;
    getQueue(doctorId: string): Promise<QueueSnapshot>;
    streamQueue(doctorId: string): Observable<MessageEvent>;
    private emitQueueUpdate;
    private getDoctorProfile;
}
