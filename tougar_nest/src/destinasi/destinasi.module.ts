import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { StorageService } from '../storage/storage.service';
import { Ulasan } from '../ulasan/ulasan.entity';
import { DestinasiController } from './destinasi.controller';
import { Destinasi } from './destinasi.entity';
import { DestinasiService } from './destinasi.service';

@Module({
  imports: [TypeOrmModule.forFeature([Destinasi, Ulasan]), AuthModule],
  controllers: [DestinasiController],
  providers: [DestinasiService, StorageService],
})
export class DestinasiModule {}
