import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
export declare class AuthService {
    private prisma;
    private jwtService;
    constructor(prisma: PrismaService, jwtService: JwtService);
    register(dto: RegisterDto): Promise<{
        accessToken: string;
        user: {
            id: string;
            createdAt: Date;
            email: string;
            fullName: string;
            role: import("@prisma/client").$Enums.Role;
        };
    }>;
    login(dto: LoginDto): Promise<{
        accessToken: string;
        user: {
            id: string;
            createdAt: Date;
            email: string;
            fullName: string;
            role: import("@prisma/client").$Enums.Role;
        };
    }>;
    getMe(userId: string): Promise<{
        doctorProfile: ({
            branch: {
                name: string;
                id: string;
                address: string;
                createdAt: Date;
            };
        } & {
            specialization: string;
            id: string;
            userId: string;
            branchId: string;
        }) | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        role: import("@prisma/client").$Enums.Role;
    }>;
    private buildAuthResponse;
}
