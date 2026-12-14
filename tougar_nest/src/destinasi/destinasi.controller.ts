import {
  Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Req, Res,
  UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/auth-user.decorator';
import { CreateDestinasiDto, UpdateDestinasiDto } from './dto/destinasi.dto';
import { DestinasiService, UploadedFiles as Files } from './destinasi.service';

// Menerima multipart/form-data dengan dua file: gambar & brosur (disimpan di memori dulu, divalidasi, baru ditulis ke disk)
const uploadFields = FileFieldsInterceptor(
  [
    { name: 'gambar', maxCount: 1 },
    { name: 'brosur', maxCount: 1 },
  ],
  { limits: { fileSize: 5 * 1024 * 1024, files: 2 } },
);

// id non-angka -> 404 (bukan 400), sama seperti Laravel
const IdPipe = new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND });

const baseUrl = (req: Request) => `${req.protocol}://${req.get('host')}/api`;

@Controller('destinasi')
export class DestinasiController {
  constructor(private readonly service: DestinasiService) {}

  // GET /api/destinasi (publik)
  @Get()
  findAll(@Req() req: Request) {
    return this.service.findAll(baseUrl(req));
  }

  // GET /api/destinasi/:id (publik)
  @Get(':id')
  findOne(@Param('id', IdPipe) id: number, @Req() req: Request) {
    return this.service.findOneWithUlasans(id, baseUrl(req));
  }

  // GET /api/destinasi/:id/gambar (publik) - membuka gambar
  @Get(':id/gambar')
  async gambar(@Param('id', IdPipe) id: number, @Res() res: Response) {
    res.sendFile(await this.service.filePath(id, 'gambar'), { dotfiles: 'allow' });
  }

  // GET /api/destinasi/:id/brosur (publik) - membuka PDF
  @Get(':id/brosur')
  async brosur(@Param('id', IdPipe) id: number, @Res() res: Response) {
    res.sendFile(await this.service.filePath(id, 'brosur'), { dotfiles: 'allow' });
  }

  // POST /api/destinasi (login, form-data)
  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(uploadFields)
  create(
    @Body() dto: CreateDestinasiDto,
    @UploadedFiles() files: Files,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.service.create(user, dto, files, baseUrl(req));
  }

  // PATCH /api/destinasi/:id (hanya pemilik) - untuk JSON tanpa file
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(uploadFields)
  patch(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateDestinasiDto,
    @UploadedFiles() files: Files,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.service.update(user, id, dto, files, baseUrl(req));
  }

  // POST /api/destinasi/:id + field _method=PATCH (hanya pemilik)
  // Dipakai React untuk edit disertai file (method spoofing seperti di Modul 11)
  @Post(':id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(uploadFields)
  patchViaPost(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateDestinasiDto,
    @UploadedFiles() files: Files,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.service.update(user, id, dto, files, baseUrl(req));
  }

  // DELETE /api/destinasi/:id (hanya pemilik)
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id', IdPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.service.remove(user, id);
  }
}
