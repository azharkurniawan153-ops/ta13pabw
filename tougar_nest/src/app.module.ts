import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { mkdirSync } from 'fs';
import { dirname } from 'path';
import { AuthModule } from './auth/auth.module';
import { DestinasiModule } from './destinasi/destinasi.module';
import { UlasanModule } from './ulasan/ulasan.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        if (config.get('DB_TYPE') === 'mysql') {
          return {
            type: 'mysql',
            host: config.get('DB_HOST') || '127.0.0.1',
            port: Number(config.get('DB_PORT')) || 3306,
            username: config.get('DB_USERNAME') || 'root',
            password: config.get('DB_PASSWORD') || '',
            database: config.get('DB_DATABASE') || 'tougar_nest',
            autoLoadEntities: true,
            synchronize: true, // tabel dibuat/diperbarui otomatis dari entity (cukup untuk tugas)
          };
        }
        // Bawaan: SQLite lewat sql.js (murni JavaScript, tanpa kompilasi native)
        const file = config.get<string>('DB_FILE') || 'data/tougar.sqlite';
        if (file === ':memory:') {
          return { type: 'sqljs', autoLoadEntities: true, synchronize: true };
        }
        mkdirSync(dirname(file), { recursive: true });
        return { type: 'sqljs', location: file, autoSave: true, autoLoadEntities: true, synchronize: true };
      },
    }),
    AuthModule,
    DestinasiModule,
    UlasanModule,
  ],
})
export class AppModule {}
