import {
  Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Ulasan } from '../ulasan/ulasan.entity';

// Tabel 1 (induk): satu destinasi dimiliki satu user dan punya banyak ulasan
@Entity('destinasis')
export class Destinasi {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true })
  user_id: number | null;

  @ManyToOne(() => User, (u) => u.destinasis, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ length: 150 })
  nama: string;

  @Column({ length: 150 })
  lokasi: string;

  @Column({ type: 'text' })
  deskripsi: string;

  @Column({ type: 'int', default: 0 })
  harga_tiket: number;

  // path relatif file di folder upload, mis. destinasi/gambar/xxxx.jpg (tidak dikirim ke client)
  @Column({ type: 'varchar', length: 255 })
  gambar: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  brosur: string | null;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;

  @OneToMany(() => Ulasan, (u) => u.destinasi)
  ulasans: Ulasan[];
}
