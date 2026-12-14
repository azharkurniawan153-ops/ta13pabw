import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString({ message: 'Nama harus berupa teks.' })
  @IsNotEmpty({ message: 'Nama wajib diisi.' })
  @MaxLength(100, { message: 'Nama maksimal 100 karakter.' })
  name: string;

  @IsString({ message: 'Username wajib diisi.' })
  @MinLength(4, { message: 'Username minimal 4 karakter.' })
  @MaxLength(50, { message: 'Username maksimal 50 karakter.' })
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'Username hanya boleh huruf, angka, strip (-) dan garis bawah (_).' })
  username: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(255, { message: 'Email maksimal 255 karakter.' })
  email: string;

  @IsString({ message: 'Password wajib diisi.' })
  @MinLength(8, { message: 'Password minimal 8 karakter.' })
  password: string;
}
