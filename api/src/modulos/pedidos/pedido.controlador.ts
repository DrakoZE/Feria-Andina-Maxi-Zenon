import type { NextFunction, Request, Response } from 'express';
import {
  cambiarEstadoPedido as cambiarEstadoPedidoServicio,
  crearPedido as crearPedidoServicio,
  obtenerPedidoPorId as obtenerPedidoPorIdServicio,
} from './pedido.servicio.js';
import { listarPedidos, resumenVentas } from './pedido.servicio.js';
import { AppError } from '../../errores/appError.js';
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
    const compradorId = req.identidad?.usuarioId;
    if (!compradorId) throw new AppError(401, 'Iniciá sesión para continuar');
    const pedido = await crearPedidoServicio(entrada, compradorId);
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
    if (!req.identidad) throw new AppError(401, 'Iniciá sesión para continuar');
    const pedido = await obtenerPedidoPorIdServicio(id, req.identidad);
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
    const cooperativaId = req.identidad?.cooperativaId;
    if (req.identidad?.rol !== 'cooperativa' || !cooperativaId) {
      throw new AppError(403, 'Solo la cooperativa puede actualizar el estado');
    }
    const pedido = await cambiarEstadoPedidoServicio(id, estado, cooperativaId);
    res.status(200).json(pedido);
  } catch (err: unknown) {
    next(err);
  }
}

export async function obtenerPedidos(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.identidad) throw new AppError(401, 'Iniciá sesión para continuar');
    res.status(200).json(await listarPedidos(req.identidad));
  } catch (err: unknown) {
    next(err);
  }
}

export async function obtenerResumenVentas(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cooperativaId = req.identidad?.cooperativaId;
    if (req.identidad?.rol !== 'cooperativa' || !cooperativaId) {
      throw new AppError(403, 'Solo la cooperativa puede consultar sus ventas');
    }
    const mes = req.query.mes;
    if (typeof mes !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) {
      throw new AppError(400, 'El parámetro mes debe tener formato YYYY-MM');
    }
    res.status(200).json(await resumenVentas(cooperativaId, mes));
  } catch (err: unknown) {
    next(err);
  }
}
