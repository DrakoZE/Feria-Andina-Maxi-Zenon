import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errores/appError.js';
import type { RolUsuario } from './auth.types.js';
import { verificarToken } from './token.js';

export function autenticar(req: Request, _res: Response, next: NextFunction): void {
  const encabezado = req.header('authorization');
  const token = encabezado?.startsWith('Bearer ') ? encabezado.slice(7) : '';
  const identidad = token ? verificarToken(token) : null;
  if (!identidad) {
    next(new AppError(401, 'Iniciá sesión para continuar'));
    return;
  }
  req.identidad = identidad;
  next();
}

export function exigirRol(rol: RolUsuario) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.identidad || req.identidad.rol !== rol) {
      next(new AppError(403, 'No tenés permiso para realizar esta acción'));
      return;
    }
    next();
  };
}
