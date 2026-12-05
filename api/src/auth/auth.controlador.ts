import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errores/appError.js';
import { iniciarSesion, registrarUsuario } from './auth.servicio.js';
import type { RegistroEntrada } from './auth.servicio.js';

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

export async function registrar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!esObjeto(req.body)) throw new AppError(400, 'Datos de entrada inválidos');
    const datos = req.body;
    const resultado = await registrarUsuario({
      email: typeof datos.email === 'string' ? datos.email : '',
      password: typeof datos.password === 'string' ? datos.password : '',
      rol: datos.rol as RegistroEntrada['rol'],
      nombre: typeof datos.nombre === 'string' ? datos.nombre : '',
      localidad: typeof datos.localidad === 'string' ? datos.localidad : undefined,
      provincia: typeof datos.provincia === 'string' ? datos.provincia : undefined,
    });
    res.status(201).json(resultado);
  } catch (err: unknown) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!esObjeto(req.body)) throw new AppError(400, 'Datos de entrada inválidos');
    const email = typeof req.body.email === 'string' ? req.body.email : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    res.status(200).json(await iniciarSesion({ email, password }));
  } catch (err: unknown) {
    next(err);
  }
}

export function perfil(req: Request, res: Response): void {
  res.status(200).json(req.identidad);
}
