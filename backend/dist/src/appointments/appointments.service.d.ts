import { MessageEvent } from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { Observable } from 'rxjs';
import { JwtUser } from '../auth/jwt-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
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
                specialization: string;
                id: string;
                userId: string;
                branchId: string;
            };
        } & {
            id: string;
            branchId: string;
            doctorId: string;
            startTime: Date;
            endTime: Date;
            isAvailable: boolean;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        version: number;
        queueNumber: number;
        updatedAt: Date;
        patientId: string;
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
                specialization: string;
                id: string;
                userId: string;
                branchId: string;
            };
        } & {
            id: string;
            branchId: string;
            doctorId: string;
            startTime: Date;
            endTime: Date;
            isAvailable: boolean;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        version: number;
        queueNumber: number;
        updatedAt: Date;
        patientId: string;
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
                specialization: string;
                id: string;
                userId: string;
                branchId: string;
            };
        } & {
            id: string;
            branchId: string;
            doctorId: string;
            startTime: Date;
            endTime: Date;
            isAvailable: boolean;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        version: number;
        queueNumber: number;
        updatedAt: Date;
        patientId: string;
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
                specialization: string;
                id: string;
                userId: string;
                branchId: string;
            };
        } & {
            id: string;
            branchId: string;
            doctorId: string;
            startTime: Date;
            endTime: Date;
            isAvailable: boolean;
        };
        patient: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        slotId: string;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        version: number;
        queueNumber: number;
        updatedAt: Date;
        patientId: string;
    })[]>;
    getQueue(doctorId: string): Promise<QueueSnapshot>;
    streamQueue(doctorId: string): Observable<MessageEvent>;
    private emitQueueUpdate;
    private getDoctorProfile;
}
