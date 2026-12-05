import type { NextFunction, Request, Response } from 'express';
import { AppError } from './appError.js';

/**
 * Middleware global de errores que garantiza respuestas uniformes `{ error }`.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: 'Error interno del servidor' });
}
