import type { NextFunction, Request, Response } from 'express';
import { listarProductos } from './producto.servicio.js';
import { validarListarProductos } from './producto.validaciones.js';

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
