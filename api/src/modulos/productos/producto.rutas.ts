import { Router } from 'express';
import { obtenerProductos } from './producto.controlador.js';

export const productosRouter = Router();

productosRouter.get('/', obtenerProductos);
