import { Router } from 'express';
import { autenticar, exigirRol } from '../../auth/auth.middleware.js';
import { altaProducto, bajaProducto, editarProducto, obtenerCooperativas, obtenerProductos, obtenerProductosGestion } from './producto.controlador.js';

export const productosRouter = Router();

productosRouter.get('/cooperativas', obtenerCooperativas);
productosRouter.get('/gestion', autenticar, exigirRol('cooperativa'), obtenerProductosGestion);
productosRouter.post('/', autenticar, exigirRol('cooperativa'), altaProducto);
productosRouter.put('/:id', autenticar, exigirRol('cooperativa'), editarProducto);
productosRouter.delete('/:id', autenticar, exigirRol('cooperativa'), bajaProducto);
productosRouter.get('/', obtenerProductos);
