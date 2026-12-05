import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../../app.js';
import { crearToken } from '../../auth/token.js';

process.env.AUTH_SECRET = 'clave-de-prueba-con-mas-de-treinta-y-dos-caracteres';
const tokenComprador = crearToken({ usuarioId: 9, rol: 'comprador', cooperativaId: null, nombre: 'Comprador' });
const tokenCooperativa = crearToken({ usuarioId: 3, rol: 'cooperativa', cooperativaId: 7, nombre: 'Manos del Valle' });

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn<
    (sql: string, values?: readonly unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
  >(),
}));

vi.mock('../../config/db.js', () => ({
  pool: {
    query: mockQuery,
  },
}));

describe('GET /productos', () => {
  beforeEach(() => {
    mockQuery.mockReset();
  });

  it('devuelve 200 con los productos de la cooperativa y paginación por defecto (página 1 de a 20)', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        { id: 1, nombre: 'Quinoa orgánica', precio: '1500.00', stock: 10 },
        { id: 2, nombre: 'Miel serrana', precio: '2300.50', stock: 0 },
      ],
    });

    const respuesta = await request(app).get('/productos?cooperativaId=1');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([
      { id: 1, nombre: 'Quinoa orgánica', precio: 1500, stock: 10 },
      { id: 2, nombre: 'Miel serrana', precio: 2300.5, stock: 0 },
    ]);

    expect(mockQuery).toHaveBeenCalledTimes(1);
    const [sql, params] = mockQuery.mock.calls[0];
    expect(String(sql)).toContain('SELECT id, nombre, precio, stock');
    expect(String(sql)).toContain('WHERE cooperativa_id = $1');
    expect(String(sql)).toContain('LIMIT $2 OFFSET $3');
    expect(params).toEqual([1, 20, 0]);
  });

  it('devuelve 200 aplicando el desplazamiento correcto cuando se indica ?pagina=2', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 21, nombre: 'Yerba mate', precio: 1800, stock: 5 }],
    });

    const respuesta = await request(app).get('/productos?cooperativaId=3&pagina=2');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([{ id: 21, nombre: 'Yerba mate', precio: 1800, stock: 5 }]);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), [3, 20, 20]);
  });

  it('devuelve 400 con { error } si falta cooperativaId', async () => {
    const respuesta = await request(app).get('/productos');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'cooperativaId es obligatorio' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('devuelve 400 con { error } si cooperativaId no es un entero positivo', async () => {
    const respuesta = await request(app).get('/productos?cooperativaId=abc');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'Identificador de cooperativa inválido' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('devuelve 400 con { error } si pagina es inválida', async () => {
    const respuesta = await request(app).get('/productos?cooperativaId=1&pagina=0');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'Número de página inválido' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('bloquea el ABM sin sesión y para cuentas compradoras', async () => {
    const sinSesion = await request(app).post('/productos').send({ nombre: 'Miel' });
    expect(sinSesion.status).toBe(401);
    const comprador = await request(app).post('/productos').set('Authorization', `Bearer ${tokenComprador}`).send({ nombre: 'Miel' });
    expect(comprador.status).toBe(403);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('crea productos usando la cooperativa de la sesión y no una enviada por el cliente', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{
      id: 30, sku: 'MIEL-01', nombre: 'Miel serrana', descripcion: null,
      precio: '3200.00', stock: 8, unidad_medida: 'frasco',
    }] });

    const respuesta = await request(app).post('/productos')
      .set('Authorization', `Bearer ${tokenCooperativa}`)
      .send({ cooperativa_id: 999, sku: 'MIEL-01', nombre: 'Miel serrana', precio: 3200, stock: 8, unidad_medida: 'frasco' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.id).toBe(30);
    expect(mockQuery.mock.calls[0][1]).toEqual([7, 'MIEL-01', 'Miel serrana', null, 3200, 8, 'frasco']);
  });

  it('responde 409 si el SKU ya existe', async () => {
    mockQuery.mockRejectedValueOnce({ code: '23505' });
    const respuesta = await request(app).post('/productos')
      .set('Authorization', `Bearer ${tokenCooperativa}`)
      .send({ sku: 'MIEL-01', nombre: 'Miel serrana', precio: 3200, stock: 8, unidad_medida: 'frasco' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ error: 'Ese SKU ya está registrado' });
  });

  it('no permite modificar un producto de otra cooperativa', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const respuesta = await request(app).put('/productos/45')
      .set('Authorization', `Bearer ${tokenCooperativa}`)
      .send({ stock: 4 });

    expect(respuesta.status).toBe(404);
    expect(mockQuery.mock.calls[0][1]?.slice(-2)).toEqual([45, 7]);
    expect(String(mockQuery.mock.calls[0][0])).toContain('cooperativa_id = $9');
  });

  it('desactiva productos con baja lógica limitada a su cooperativa', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ id: 45 }] });
    const respuesta = await request(app).delete('/productos/45')
      .set('Authorization', `Bearer ${tokenCooperativa}`);

    expect(respuesta.status).toBe(204);
    expect(mockQuery.mock.calls[0][1]).toEqual([45, 7]);
    expect(String(mockQuery.mock.calls[0][0])).toContain('activo = FALSE');
  });
});
