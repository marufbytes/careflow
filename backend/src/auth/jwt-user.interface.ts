import { Role } from '@prisma/client';

// The data stored inside the JWT token
export interface JwtPayload {
  sub: string; // user id
  email: string;
  role: Role;
}

// What JwtStrategy puts on `req.user` for authenticated requests
export interface JwtUser {
  id: string;
  email: string;
  role: Role;
}
