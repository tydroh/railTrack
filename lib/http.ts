import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { InputError } from '@/lib/errors';
export function jsonError(message: string, status = 400, extra?: object) {
  return NextResponse.json({ error: message, ...extra }, { status });
}
export function handleError(error: unknown) {
  if (error instanceof InputError) return jsonError(error.message, 400);
  if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002')
    return jsonError('Такий код, номер або ідентифікатор уже існує.', 409);
  if (error instanceof ZodError)
    return jsonError(error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '), 400);
  console.error('RailTrack API:', error);
  return jsonError('Помилка обробки запиту. Перевірте підключення до бази даних.', 500);
}
