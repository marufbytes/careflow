import { MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import { JwtUser } from '../auth/jwt-user.interface';
import { AppointmentsService } from './appointments.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
export declare class AppointmentsController {
    private appointmentsService;
    constructor(appointmentsService: AppointmentsService);
    book(req: {
        user: JwtUser;
    }, dto: BookAppointmentDto): Promise<{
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
    getMyAppointments(req: {
        user: JwtUser;
    }): import("@prisma/client").Prisma.PrismaPromise<({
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
    findAll(req: {
        user: JwtUser;
    }): Promise<({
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
    updateStatus(id: string, dto: UpdateStatusDto, req: {
        user: JwtUser;
    }): Promise<{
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
    cancelDay(req: {
        user: JwtUser;
    }): Promise<{
        affectedCount: number;
    }>;
    getQueue(doctorId: string): Promise<import("./appointments.service").QueueSnapshot>;
    streamQueue(doctorId: string): Observable<MessageEvent>;
}
