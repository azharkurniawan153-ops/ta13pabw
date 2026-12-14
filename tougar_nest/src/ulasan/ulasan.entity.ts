import {
  Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn,
} from 'typeorm';
import { Destinasi } from '../destinasi/destinasi.entity';
import { User } from '../users/user.entity';

// Tabel 2 (anak): banyak ulasan milik satu destinasi (relasi 1-N lewat destinasi_id)
// Satu pengguna hanya boleh satu ulasan per destinasi (unique destinasi_id + user_id)
@Entity('ulasans')
@Unique(['destinasi_id', 'user_id'])
export class Ulasan {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  destinasi_id: number;

  @ManyToOne(() => Destinasi, (d) => d.ulasans, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'destinasi_id' })
  destinasi: Destinasi;

  @Column({ type: 'int' })
  user_id: number;

  @ManyToOne(() => User, (u) => u.ulasans, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'int' })
  rating: number; // 1 - 5

  @Column({ type: 'text' })
  komentar: string;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;
}
