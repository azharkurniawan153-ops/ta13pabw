import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthUser {
  id: number;
  name: string;
  username: string;
  email: string;
}

// Mengambil pengguna yang sudah diverifikasi JwtAuthGuard dari request
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);
