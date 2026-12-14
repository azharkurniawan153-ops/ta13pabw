import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

// Dari multipart/form-data semua nilai tiba sebagai teks. Teks kosong dianggap "tidak diisi".
const toInt = ({ value }: { value: unknown }) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

export class CreateDestinasiDto {
  @IsString({ message: 'Nama wajib diisi.' })
  @IsNotEmpty({ message: 'Nama wajib diisi.' })
  @MaxLength(150, { message: 'Nama maksimal 150 karakter.' })
  nama: string;

  @IsString({ message: 'Lokasi wajib diisi.' })
  @IsNotEmpty({ message: 'Lokasi wajib diisi.' })
  @MaxLength(150, { message: 'Lokasi maksimal 150 karakter.' })
  lokasi: string;

  @IsString({ message: 'Deskripsi wajib diisi.' })
  @MinLength(10, { message: 'Deskripsi minimal 10 karakter.' })
  deskripsi: string;

  @Transform(toInt)
  @IsInt({ message: 'Harga tiket wajib diisi dengan angka bulat.' })
  @Min(0, { message: 'Harga tiket tidak boleh negatif.' })
  harga_tiket: number;
}

// Untuk ubah data: semua field opsional, tetapi jika dikirim harus valid
export class UpdateDestinasiDto {
  @IsOptional()
  @IsString({ message: 'Nama harus berupa teks.' })
  @IsNotEmpty({ message: 'Nama tidak boleh kosong.' })
  @MaxLength(150, { message: 'Nama maksimal 150 karakter.' })
  nama?: string;

  @IsOptional()
  @IsString({ message: 'Lokasi harus berupa teks.' })
  @IsNotEmpty({ message: 'Lokasi tidak boleh kosong.' })
  @MaxLength(150, { message: 'Lokasi maksimal 150 karakter.' })
  lokasi?: string;

  @IsOptional()
  @IsString({ message: 'Deskripsi harus berupa teks.' })
  @MinLength(10, { message: 'Deskripsi minimal 10 karakter.' })
  deskripsi?: string;

  @IsOptional()
  @Transform(toInt)
  @IsInt({ message: 'Harga tiket harus berupa angka bulat.' })
  @Min(0, { message: 'Harga tiket tidak boleh negatif.' })
  harga_tiket?: number;

  // kirim hapus_brosur=1 untuk menghapus brosur tanpa menggantinya
  @IsOptional()
  hapus_brosur?: unknown;
}
