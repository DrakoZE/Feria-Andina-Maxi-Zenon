import { Router } from 'express';
import { autenticar, exigirRol } from '../../auth/auth.middleware.js';
import {
  cambiarEstadoPedido,
  crearPedido,
  obtenerPedidoPorId,
  obtenerPedidos,
  obtenerResumenVentas,
} from './pedido.controlador.js';

export const pedidosRouter = Router();

pedidosRouter.post('/', autenticar, exigirRol('comprador'), crearPedido);
pedidosRouter.get('/', autenticar, obtenerPedidos);
pedidosRouter.get('/ventas', autenticar, exigirRol('cooperativa'), obtenerResumenVentas);
pedidosRouter.get('/:id', autenticar, obtenerPedidoPorId);
pedidosRouter.patch('/:id/estado', autenticar, exigirRol('cooperativa'), cambiarEstadoPedido);
