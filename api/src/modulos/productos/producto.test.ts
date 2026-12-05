import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../../app.js';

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
});
