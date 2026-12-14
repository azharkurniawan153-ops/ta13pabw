import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/auth-user.decorator';
import { FieldErrors, unprocessable } from '../common/validation';
import { checkBrosur, checkGambar } from '../storage/file-rules';
import { StorageService } from '../storage/storage.service';
import { Ulasan } from '../ulasan/ulasan.entity';
import { serializeUlasan } from '../ulasan/ulasan.service';
import { CreateDestinasiDto, UpdateDestinasiDto } from './dto/destinasi.dto';
import { Destinasi } from './destinasi.entity';

export interface UploadedFiles {
  gambar?: Express.Multer.File[];
  brosur?: Express.Multer.File[];
}

// Bentuk JSON sama dengan API Laravel: path file disembunyikan, diganti gambar_url & brosur_url
export function serializeDestinasi(d: Destinasi, baseUrl: string) {
  return {
    id: d.id,
    user_id: d.user_id,
    nama: d.nama,
    lokasi: d.lokasi,
    deskripsi: d.deskripsi,
    harga_tiket: d.harga_tiket,
    created_at: d.created_at,
    updated_at: d.updated_at,
    gambar_url: d.gambar ? `${baseUrl}/destinasi/${d.id}/gambar` : null,
    brosur_url: d.brosur ? `${baseUrl}/destinasi/${d.id}/brosur` : null,
  };
}

@Injectable()
export class DestinasiService {
  constructor(
    @InjectRepository(Destinasi) private readonly repo: Repository<Destinasi>,
    @InjectRepository(Ulasan) private readonly ulasanRepo: Repository<Ulasan>,
    private readonly storage: StorageService,
  ) {}

  // GET /destinasi - semua destinasi + jumlah & rata-rata rating ulasan
  async findAll(baseUrl: string) {
    const rows = await this.repo.find({ relations: { ulasans: true }, order: { id: 'DESC' } });
    return rows.map((d) => {
      const n = d.ulasans.length;
      const avg = n ? d.ulasans.reduce((s, u) => s + u.rating, 0) / n : null;
      return { ...serializeDestinasi(d, baseUrl), ulasans_count: n, ulasans_avg_rating: avg };
    });
  }

  // GET /destinasi/:id - satu destinasi beserta ulasan (dan nama penulisnya)
  async findOneWithUlasans(id: number, baseUrl: string) {
    const d = await this.repo.findOne({
      where: { id },
      relations: { ulasans: { user: true } },
      order: { ulasans: { id: 'DESC' } },
    });
    if (!d) throw new NotFoundException('Destinasi tidak ditemukan');
    return { ...serializeDestinasi(d, baseUrl), ulasans: d.ulasans.map(serializeUlasan) };
  }

  async create(user: AuthUser, dto: CreateDestinasiDto, files: UploadedFiles, baseUrl: string) {
    const gambar = files?.gambar?.[0];
    const brosur = files?.brosur?.[0];

    // validasi file: kumpulkan semua pesan lalu kirim sebagai 422
    const errors: FieldErrors = {};
    let gambarKind, brosurKind;
    if (!gambar) errors.gambar = ['Gambar destinasi wajib diunggah.'];
    else {
      const r = checkGambar(gambar);
      if (r.error) errors.gambar = [r.error];
      gambarKind = r.kind;
    }
    if (brosur) {
      const r = checkBrosur(brosur);
      if (r.error) errors.brosur = [r.error];
      brosurKind = r.kind;
    }
    if (Object.keys(errors).length) throw unprocessable(errors);

    const gambarPath = await this.storage.save(gambar.buffer, 'destinasi/gambar', gambarKind);
    const brosurPath = brosur ? await this.storage.save(brosur.buffer, 'destinasi/brosur', brosurKind) : null;
    try {
      const saved = await this.repo.save(
        this.repo.create({
          user_id: user.id, // pemilik = pengguna yang sedang login
          nama: dto.nama,
          lokasi: dto.lokasi,
          deskripsi: dto.deskripsi,
          harga_tiket: dto.harga_tiket,
          gambar: gambarPath,
          brosur: brosurPath,
        }),
      );
      return serializeDestinasi(saved, baseUrl);
    } catch (e) {
      await this.storage.remove(gambarPath, brosurPath); // jangan tinggalkan file yatim
      throw e;
    }
  }

  async update(user: AuthUser, id: number, dto: UpdateDestinasiDto, files: UploadedFiles, baseUrl: string) {
    const d = await this.findOwned(user, id);
    const gambar = files?.gambar?.[0];
    const brosur = files?.brosur?.[0];

    const errors: FieldErrors = {};
    let gambarKind, brosurKind;
    if (gambar) {
      const r = checkGambar(gambar);
      if (r.error) errors.gambar = [r.error];
      gambarKind = r.kind;
    }
    if (brosur) {
      const r = checkBrosur(brosur);
      if (r.error) errors.brosur = [r.error];
      brosurKind = r.kind;
    }
    if (Object.keys(errors).length) throw unprocessable(errors);

    for (const k of ['nama', 'lokasi', 'deskripsi', 'harga_tiket'] as const) {
      if (dto[k] !== undefined) (d as any)[k] = dto[k];
    }

    const lama: string[] = [];
    if (gambar) {
      lama.push(d.gambar);
      d.gambar = await this.storage.save(gambar.buffer, 'destinasi/gambar', gambarKind);
    }
    if (brosur) {
      if (d.brosur) lama.push(d.brosur);
      d.brosur = await this.storage.save(brosur.buffer, 'destinasi/brosur', brosurKind);
    } else if (this.isTrue(dto.hapus_brosur) && d.brosur) {
      lama.push(d.brosur);
      d.brosur = null;
    }

    const saved = await this.repo.save(d);
    await this.storage.remove(...lama); // hapus file lama setelah data berhasil disimpan
    return serializeDestinasi(saved, baseUrl);
  }

  async remove(user: AuthUser, id: number) {
    const d = await this.findOwned(user, id);
    await this.ulasanRepo.delete({ destinasi_id: d.id }); // ulasan ikut terhapus
    await this.repo.delete(d.id);
    await this.storage.remove(d.gambar, d.brosur);
    return { message: 'Destinasi berhasil dihapus' };
  }

  // Path file untuk GET /destinasi/:id/gambar dan /brosur
  async filePath(id: number, field: 'gambar' | 'brosur'): Promise<string> {
    const d = await this.repo.findOne({ where: { id } });
    if (!d) throw new NotFoundException('Destinasi tidak ditemukan');
    const rel = d[field];
    if (!rel || !this.storage.exists(rel)) throw new NotFoundException('File tidak ditemukan');
    return this.storage.absolute(rel);
  }

  private async findOwned(user: AuthUser, id: number): Promise<Destinasi> {
    const d = await this.repo.findOne({ where: { id } });
    if (!d) throw new NotFoundException('Destinasi tidak ditemukan');
    if (d.user_id !== user.id) {
      throw new ForbiddenException('Anda tidak memiliki izin untuk mengubah destinasi ini');
    }
    return d;
  }

  private isTrue(v: unknown): boolean {
    return v === true || v === 1 || v === '1' || v === 'true' || v === 'on';
  }
}
