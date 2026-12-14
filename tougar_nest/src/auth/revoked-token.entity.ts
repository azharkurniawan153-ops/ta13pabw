import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Daftar token JWT yang sudah di-logout (JWT bersifat stateless, jadi logout dicatat di sini)
@Entity('revoked_tokens')
export class RevokedToken {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64, unique: true })
  jti: string;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;
}
