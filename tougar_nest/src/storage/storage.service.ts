import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { existsSync } from 'fs';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { dirname, join, resolve } from 'path';
import { FileKind } from './file-rules';

// Menyimpan file upload ke disk (bawaan: folder ./uploads) - setara Storage::disk('public') di Laravel
@Injectable()
export class StorageService {
  private readonly root: string;

  constructor(config: ConfigService) {
    this.root = resolve(config.get<string>('UPLOAD_DIR') || 'uploads');
  }

  // Simpan buffer, kembalikan path relatif, mis. "destinasi/gambar/3f2a....png"
  async save(buffer: Buffer, folder: string, kind: FileKind): Promise<string> {
    const rel = `${folder}/${randomUUID()}.${kind}`;
    const abs = join(this.root, rel);
    await mkdir(dirname(abs), { recursive: true });
    await writeFile(abs, buffer);
    return rel;
  }

  async remove(...paths: (string | null | undefined)[]) {
    for (const p of paths) {
      if (!p) continue;
      await unlink(this.absolute(p)).catch(() => undefined); // file sudah tidak ada: abaikan
    }
  }

  exists(rel: string | null | undefined): boolean {
    return !!rel && existsSync(this.absolute(rel));
  }

  // Path absolut; mencegah keluar dari folder upload (path traversal)
  absolute(rel: string): string {
    const abs = resolve(this.root, rel);
    if (!abs.startsWith(this.root)) throw new Error('Path tidak valid');
    return abs;
  }
}
