import { MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import { JwtUser } from '../auth/jwt-user.interface';
import { AppointmentsService } from './appointments.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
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
    reschedule(id: string, dto: RescheduleAppointmentDto, req: {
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
    cancelByPatient(id: string, req: {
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
    cancelDay(req: {
        user: JwtUser;
    }): Promise<{
        affectedCount: number;
    }>;
    getQueue(doctorId: string): Promise<import("./appointments.service").QueueSnapshot>;
    streamQueue(doctorId: string): Observable<MessageEvent>;
}
