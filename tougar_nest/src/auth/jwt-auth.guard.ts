import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

// Pasang dengan @UseGuards(JwtAuthGuard) pada route yang wajib membawa token:
//   Authorization: Bearer <access_token>
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header: string = req.headers['authorization'] || '';
    const [type, token] = header.split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Unauthenticated.');

    const { user, jti } = await this.auth.validateToken(token);
    req.user = user;
    req.jti = jti;
    return true;
  }
}
