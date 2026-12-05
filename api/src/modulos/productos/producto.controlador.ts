import type { NextFunction, Request, Response } from 'express';
import { actualizarProducto, crearProducto, eliminarProducto, listarCooperativas, listarProductos, listarProductosGestion } from './producto.servicio.js';
import { validarListarProductos, validarProducto } from './producto.validaciones.js';
import { AppError } from '../../errores/appError.js';

function cooperativaId(req: Request): number {
  const id = req.identidad?.cooperativaId;
  if (id === null || id === undefined) throw new AppError(403, 'La cuenta no tiene una cooperativa asociada');
  return id;
}

function idPositivo(valor: unknown): number {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor) || Number(valor) <= 0 || !Number.isSafeInteger(Number(valor))) {
    throw new AppError(400, 'Identificador de producto inválido');
  }
  return Number(valor);
}

export async function obtenerCooperativas(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.status(200).json(await listarCooperativas()); } catch (error: unknown) { next(error); }
}

export async function obtenerProductosGestion(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.status(200).json(await listarProductosGestion(cooperativaId(req))); } catch (error: unknown) { next(error); }
}

export async function altaProducto(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const entrada = validarProducto(req.body);
    res.status(201).json(await crearProducto(cooperativaId(req), entrada));
  } catch (error: unknown) { next(error); }
}

export async function editarProducto(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.status(200).json(await actualizarProducto(idPositivo(req.params.id), cooperativaId(req), validarProducto(req.body, true))); }
  catch (error: unknown) { next(error); }
}

export async function bajaProducto(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await eliminarProducto(idPositivo(req.params.id), cooperativaId(req)); res.status(204).end(); }
  catch (error: unknown) { next(error); }
}

/**
 * Controlador de `GET /productos`: valida parámetros y devuelve los productos paginados.
 */
export async function obtenerProductos(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const filtros = validarListarProductos({
      cooperativaId: req.query.cooperativaId,
      pagina: req.query.pagina,
    });
    const productos = await listarProductos(filtros);
    res.status(200).json(productos);
  } catch (err: unknown) {
    next(err);
  }
}
