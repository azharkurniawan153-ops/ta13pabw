import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Destinasi } from '../destinasi/destinasi.entity';
import { Ulasan } from '../ulasan/ulasan.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 50, unique: true })
  username: string;

  @Column({ length: 255, unique: true })
  email: string;

  // select:false -> kolom password tidak ikut terbaca kecuali diminta khusus (saat login)
  @Column({ select: false })
  password: string;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;

  @OneToMany(() => Destinasi, (d) => d.user)
  destinasis: Destinasi[];

  @OneToMany(() => Ulasan, (u) => u.user)
  ulasans: Ulasan[];
}
