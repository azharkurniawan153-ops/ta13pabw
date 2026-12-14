import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/auth-user.decorator';
import { Destinasi } from '../destinasi/destinasi.entity';
import { CreateUlasanDto, UpdateUlasanDto } from './dto/ulasan.dto';
import { Ulasan } from './ulasan.entity';

// JSON ulasan: sertakan penulis hanya id & nama (email tidak ikut terkirim)
export function serializeUlasan(u: Ulasan) {
  return {
    id: u.id,
    destinasi_id: u.destinasi_id,
    user_id: u.user_id,
    rating: u.rating,
    komentar: u.komentar,
    created_at: u.created_at,
    updated_at: u.updated_at,
    ...(u.user ? { user: { id: u.user.id, name: u.user.name } } : {}),
  };
}

@Injectable()
export class UlasanService {
  constructor(
    @InjectRepository(Ulasan) private readonly repo: Repository<Ulasan>,
    @InjectRepository(Destinasi) private readonly destinasiRepo: Repository<Destinasi>,
  ) {}

  // GET /destinasi/:id/ulasan
  async findByDestinasi(destinasiId: number) {
    await this.ensureDestinasi(destinasiId);
    const rows = await this.repo.find({
      where: { destinasi_id: destinasiId },
      relations: { user: true },
      order: { id: 'DESC' },
    });
    return rows.map(serializeUlasan);
  }

  // GET /ulasan/:id
  async findOne(id: number) {
    const u = await this.repo.findOne({ where: { id }, relations: { user: true } });
    if (!u) throw new NotFoundException('Ulasan tidak ditemukan');
    return serializeUlasan(u);
  }

  // POST /destinasi/:id/ulasan
  async create(user: AuthUser, destinasiId: number, dto: CreateUlasanDto) {
    await this.ensureDestinasi(destinasiId);

    // satu pengguna hanya boleh satu ulasan per destinasi -> 409 Conflict
    const sudah = await this.repo.findOne({ where: { destinasi_id: destinasiId, user_id: user.id } });
    if (sudah) throw new ConflictException('Anda sudah memberi ulasan pada destinasi ini');

    const saved = await this.repo.save(
      this.repo.create({ destinasi_id: destinasiId, user_id: user.id, rating: dto.rating, komentar: dto.komentar }),
    );
    return serializeUlasan(saved);
  }

  // PATCH /ulasan/:id (hanya pemilik)
  async update(user: AuthUser, id: number, dto: UpdateUlasanDto) {
    const u = await this.findOwned(user, id);
    if (dto.rating !== undefined) u.rating = dto.rating;
    if (dto.komentar !== undefined) u.komentar = dto.komentar;
    return serializeUlasan(await this.repo.save(u));
  }

  // DELETE /ulasan/:id (hanya pemilik)
  async remove(user: AuthUser, id: number) {
    const u = await this.findOwned(user, id);
    await this.repo.delete(u.id);
    return { message: 'Ulasan berhasil dihapus' };
  }

  private async ensureDestinasi(id: number) {
    if (!(await this.destinasiRepo.findOne({ where: { id } }))) {
      throw new NotFoundException('Destinasi tidak ditemukan');
    }
  }

  private async findOwned(user: AuthUser, id: number): Promise<Ulasan> {
    const u = await this.repo.findOne({ where: { id } });
    if (!u) throw new NotFoundException('Ulasan tidak ditemukan');
    if (u.user_id !== user.id) throw new ForbiddenException('Anda tidak memiliki izin untuk mengubah ulasan ini');
    return u;
  }
}
