import { INestApplication, ValidationPipe } from '@nestjs/common';
import { validationExceptionFactory } from './common/validation';

// Konfigurasi bersama untuk aplikasi asli (main.ts) dan pengujian (test/)
export function setupApp(app: INestApplication, frontendUrl?: string) {
  app.setGlobalPrefix('api');

  const origins = (frontendUrl || 'http://127.0.0.1:5173,http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // field di luar DTO dibuang (mis. _method dari form React)
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
}
