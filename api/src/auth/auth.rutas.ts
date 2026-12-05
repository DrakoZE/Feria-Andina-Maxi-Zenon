import { Router } from 'express';
import { autenticar } from './auth.middleware.js';
import { login, perfil, registrar } from './auth.controlador.js';

export const authRouter = Router();
authRouter.post('/registro', registrar);
authRouter.post('/login', login);
authRouter.get('/me', autenticar, perfil);
