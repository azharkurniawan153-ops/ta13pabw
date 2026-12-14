import { Body, Controller, Delete, Get, HttpStatus, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/auth-user.decorator';
import { CreateUlasanDto, UpdateUlasanDto } from './dto/ulasan.dto';
import { UlasanService } from './ulasan.service';

const IdPipe = new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND });

// Tanpa prefix karena ada dua awalan: /destinasi/:id/ulasan dan /ulasan/:id
@Controller()
export class UlasanController {
  constructor(private readonly service: UlasanService) {}

  @Get('destinasi/:id/ulasan')
  findByDestinasi(@Param('id', IdPipe) id: number) {
    return this.service.findByDestinasi(id);
  }

  @Get('ulasan/:id')
  findOne(@Param('id', IdPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post('destinasi/:id/ulasan')
  @UseGuards(JwtAuthGuard)
  create(@Param('id', IdPipe) id: number, @Body() dto: CreateUlasanDto, @CurrentUser() user: AuthUser) {
    return this.service.create(user, id, dto);
  }

  @Patch('ulasan/:id')
  @UseGuards(JwtAuthGuard)
  update(@Param('id', IdPipe) id: number, @Body() dto: UpdateUlasanDto, @CurrentUser() user: AuthUser) {
    return this.service.update(user, id, dto);
  }

  @Delete('ulasan/:id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.service.remove(user, id);
  }
}
