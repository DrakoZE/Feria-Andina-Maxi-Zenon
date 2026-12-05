import express from 'express';
import { errorHandler } from './errores/errorHandler.js';
import { pedidosRouter } from './modulos/pedidos/pedido.rutas.js';
import { productosRouter } from './modulos/productos/producto.rutas.js';
import { authRouter } from './auth/auth.rutas.js';

export const app = express();

app.use(express.json());
app.use('/auth', authRouter);
app.use('/productos', productosRouter);
app.use('/pedidos', pedidosRouter);
app.use(errorHandler);
