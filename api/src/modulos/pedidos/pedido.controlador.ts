import type { NextFunction, Request, Response } from 'express';
import {
  cambiarEstadoPedido as cambiarEstadoPedidoServicio,
  crearPedido as crearPedidoServicio,
  obtenerPedidoPorId as obtenerPedidoPorIdServicio,
} from './pedido.servicio.js';
import {
  validarCambioEstado,
  validarCrearPedido,
  validarIdPedido,
} from './pedido.validaciones.js';

/**
 * Controlador de `POST /pedidos`: valida el payload y crea un pedido con sus detalles.
 */
export async function crearPedido(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const entrada = validarCrearPedido(req.body);
    const pedido = await crearPedidoServicio(entrada);
    res.status(201).json(pedido);
  } catch (err: unknown) {
    next(err);
  }
}

/**
 * Controlador de `GET /pedidos/:id`: devuelve un pedido existente con sus detalles.
 */
export async function obtenerPedidoPorId(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = validarIdPedido(req.params.id);
    const pedido = await obtenerPedidoPorIdServicio(id);
    res.status(200).json(pedido);
  } catch (err: unknown) {
    next(err);
  }
}

/**
 * Controlador de `PATCH /pedidos/:id/estado`: actualiza el estado de un pedido.
 */
export async function cambiarEstadoPedido(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = validarIdPedido(req.params.id);
    const estado = validarCambioEstado(req.body);
    const pedido = await cambiarEstadoPedidoServicio(id, estado);
    res.status(200).json(pedido);
  } catch (err: unknown) {
    next(err);
  }
}
