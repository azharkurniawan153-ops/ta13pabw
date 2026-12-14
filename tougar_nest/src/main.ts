import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  setupApp(app, config.get<string>('FRONTEND_URL'));

  const port = Number(config.get('PORT')) || 3000;
  await app.listen(port);
  console.log(`TOUGAR API berjalan di http://127.0.0.1:${port}/api`);
}
bootstrap();
