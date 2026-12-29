import { JwtUser } from '../auth/jwt-user.interface';
import { PrismaService } from '../prisma/prisma.service';
export declare class LogsController {
    private prisma;
    constructor(prisma: PrismaService);
    getAuditLogs(): import("@prisma/client").Prisma.PrismaPromise<({
        actor: {
            fullName: string;
            role: import("@prisma/client").$Enums.Role;
        };
    } & {
        id: string;
        createdAt: Date;
        actorId: string;
        action: string;
        entityType: string;
        entityId: string;
        oldValue: import("@prisma/client/runtime/library").JsonValue | null;
        newValue: import("@prisma/client/runtime/library").JsonValue | null;
    })[]>;
    getNotifications(req: {
        user: JwtUser;
    }): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        createdAt: Date;
        userId: string;
        message: string;
        isRead: boolean;
    }[]>;
    markNotificationsRead(req: {
        user: JwtUser;
    }): Promise<{
        updatedCount: number;
    }>;
}
