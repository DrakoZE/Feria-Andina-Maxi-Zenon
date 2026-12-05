import { Router } from 'express';
import {
  cambiarEstadoPedido,
  crearPedido,
  obtenerPedidoPorId,
} from './pedido.controlador.js';

export const pedidosRouter = Router();

pedidosRouter.post('/', crearPedido);
pedidosRouter.get('/:id', obtenerPedidoPorId);
pedidosRouter.patch('/:id/estado', cambiarEstadoPedido);
