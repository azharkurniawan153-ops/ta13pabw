import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/auth-user.decorator';
import { User } from '../users/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RevokedToken } from './revoked-token.entity';

const publicUser = (u: User): AuthUser => ({ id: u.id, name: u.name, username: u.username, email: u.email });

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RevokedToken) private readonly revoked: Repository<RevokedToken>,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (await this.users.findOne({ where: { email: dto.email } })) {
      throw new ConflictException('Email sudah terdaftar');
    }
    if (await this.users.findOne({ where: { username: dto.username } })) {
      throw new ConflictException('Username sudah dipakai');
    }

    const user = await this.users.save(
      this.users.create({
        name: dto.name,
        username: dto.username,
        email: dto.email,
        password: await bcrypt.hash(dto.password, 10), // password disimpan dalam bentuk hash
      }),
    );
    return { message: 'Registrasi berhasil', user: publicUser(user) };
  }

  async login(dto: LoginDto) {
    // password bersifat select:false, jadi diminta khusus di sini
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.email = :email', { email: dto.email })
      .getOne();

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const access_token = await this.jwt.signAsync({ sub: user.id }, { jwtid: randomUUID() });
    return { message: 'Login berhasil', token_type: 'Bearer', access_token, user: publicUser(user) };
  }

  async logout(jti: string) {
    await this.revoked.save(this.revoked.create({ jti }));
    return { message: 'Logout berhasil' };
  }

  // Dipakai JwtAuthGuard: periksa tanda tangan, masa berlaku, daftar logout, dan keberadaan user
  async validateToken(token: string): Promise<{ user: AuthUser; jti: string }> {
    let payload: { sub: number; jti: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Unauthenticated.');
    }
    if (await this.revoked.findOne({ where: { jti: payload.jti } })) {
      throw new UnauthorizedException('Unauthenticated.');
    }
    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('Unauthenticated.');
    return { user: publicUser(user), jti: payload.jti };
  }
}
