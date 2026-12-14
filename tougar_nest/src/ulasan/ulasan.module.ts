import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Destinasi } from '../destinasi/destinasi.entity';
import { UlasanController } from './ulasan.controller';
import { Ulasan } from './ulasan.entity';
import { UlasanService } from './ulasan.service';

@Module({
  imports: [TypeOrmModule.forFeature([Ulasan, Destinasi]), AuthModule],
  controllers: [UlasanController],
  providers: [UlasanService],
})
export class UlasanModule {}
