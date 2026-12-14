import { HttpException } from '@nestjs/common';
import { ValidationError } from 'class-validator';

export type FieldErrors = Record<string, string[]>;

// Bentuk respons 422 dibuat sama dengan Laravel: { message, errors: { field: [pesan] } }
export function unprocessable(errors: FieldErrors): HttpException {
  const first = Object.values(errors)[0]?.[0] ?? 'Data yang dikirim tidak valid.';
  return new HttpException({ message: first, errors }, 422);
}

export function validationExceptionFactory(errs: ValidationError[]): HttpException {
  const errors: FieldErrors = {};
  for (const e of errs) {
    errors[e.property] = Object.values(e.constraints ?? {});
  }
  return unprocessable(errors);
}
