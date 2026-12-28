import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Use with @UseGuards(JwtAuthGuard) to require a valid JWT
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
