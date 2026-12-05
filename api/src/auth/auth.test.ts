import { scryptSync } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../app.js';
import { crearToken, verificarToken } from './token.js';

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn<(sql: string, values?: readonly unknown[]) => Promise<{ rows: Record<string, unknown>[] }>>(),
}));

vi.mock('../config/db.js', () => ({ pool: { query: mockQuery } }));

process.env.AUTH_SECRET = 'clave-de-prueba-con-mas-de-treinta-y-dos-caracteres';

describe('Autenticación y roles', () => {
  beforeEach(() => mockQuery.mockReset());

  it('firma tokens de sesión y rechaza firmas alteradas', () => {
    const token = crearToken({ usuarioId: 4, rol: 'cooperativa', cooperativaId: 8, nombre: 'Cooperativa' });
    expect(verificarToken(token)).toMatchObject({ usuarioId: 4, cooperativaId: 8, rol: 'cooperativa' });
    expect(verificarToken(`${token.slice(0, -2)}zz`)).toBeNull();
  });

  it('inicia sesión con contraseña válida y entrega identidad firmada', async () => {
    const salt = 'sal-de-prueba';
    const hash = scryptSync('clave-segura-123', salt, 64).toString('hex');
    mockQuery.mockResolvedValueOnce({ rows: [{
      id: 19, email: 'comprador@feria.test', password_hash: `${salt}:${hash}`,
      rol: 'comprador', cooperativa_id: null, nombre: 'Ana',
    }] });

    const respuesta = await request(app).post('/auth/login').send({ email: 'comprador@feria.test', password: 'clave-segura-123' });
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario).toEqual({ usuarioId: 19, rol: 'comprador', cooperativaId: null, nombre: 'Ana' });
    expect(verificarToken(respuesta.body.token)).toMatchObject({ usuarioId: 19, rol: 'comprador' });
    expect(mockQuery.mock.calls[0][1]).toEqual(['comprador@feria.test']);
  });

  it('rechaza credenciales incorrectas', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const respuesta = await request(app).post('/auth/login').send({ email: 'nadie@feria.test', password: 'incorrecta' });
    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: 'Correo o contraseña incorrectos' });
  });

  it('exige una sesión válida para obtener el perfil', async () => {
    const sinSesion = await request(app).get('/auth/me');
    expect(sinSesion.status).toBe(401);

    const token = crearToken({ usuarioId: 5, rol: 'cooperativa', cooperativaId: 11, nombre: 'Manos de la Quebrada' });
    const conSesion = await request(app).get('/auth/me').set('Authorization', `Bearer ${token}`);
    expect(conSesion.status).toBe(200);
    expect(conSesion.body.cooperativaId).toBe(11);
  });
});
