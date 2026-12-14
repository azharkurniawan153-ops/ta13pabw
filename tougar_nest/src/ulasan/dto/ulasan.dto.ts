import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

const toInt = ({ value }: { value: unknown }) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

export class CreateUlasanDto {
  @Transform(toInt)
  @IsInt({ message: 'Rating wajib diisi (1 sampai 5).' })
  @Min(1, { message: 'Rating minimal 1.' })
  @Max(5, { message: 'Rating maksimal 5.' })
  rating: number;

  @IsString({ message: 'Komentar wajib diisi.' })
  @IsNotEmpty({ message: 'Komentar wajib diisi.' })
  @MinLength(5, { message: 'Komentar minimal 5 karakter.' })
  @MaxLength(1000, { message: 'Komentar maksimal 1000 karakter.' })
  komentar: string;
}

export class UpdateUlasanDto {
  @IsOptional()
  @Transform(toInt)
  @IsInt({ message: 'Rating harus berupa angka 1 sampai 5.' })
  @Min(1, { message: 'Rating minimal 1.' })
  @Max(5, { message: 'Rating maksimal 5.' })
  rating?: number;

  @IsOptional()
  @IsString({ message: 'Komentar harus berupa teks.' })
  @IsNotEmpty({ message: 'Komentar tidak boleh kosong.' })
  @MinLength(5, { message: 'Komentar minimal 5 karakter.' })
  @MaxLength(1000, { message: 'Komentar maksimal 1000 karakter.' })
  komentar?: string;
}
