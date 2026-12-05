import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../../app.js';
import { AppError } from '../../errores/appError.js';
import { validarCrearPedido } from './pedido.validaciones.js';

interface QueryResultadoMock {
  rows: Record<string, unknown>[];
}

const { mockPoolQuery, mockClientQuery, mockClientRelease, mockConnect } = vi.hoisted(() => {
  const clientQuery = vi.fn<
    (sql: string, values?: readonly unknown[]) => Promise<QueryResultadoMock>
  >();
  const clientRelease = vi.fn<() => void>();
  const connect = vi.fn<() => Promise<{ query: typeof clientQuery; release: typeof clientRelease }>>();
  const poolQuery = vi.fn<
    (sql: string, values?: readonly unknown[]) => Promise<QueryResultadoMock>
  >();

  return {
    mockPoolQuery: poolQuery,
    mockClientQuery: clientQuery,
    mockClientRelease: clientRelease,
    mockConnect: connect,
  };
});

vi.mock('../../config/db.js', () => ({
  pool: {
    query: mockPoolQuery,
    connect: mockConnect,
  },
}));

describe('Tests unitarios · validarCrearPedido (casos borde)', () => {
  it('acepta valores límite de descuento (0, 1 y omitido) y cantidad mínima (1)', () => {
    const resultado = validarCrearPedido({
      detalles: [
        { producto_id: 1, cantidad: 1, descuento: 0 },
        { producto_id: 2, cantidad: 1, descuento: 1 },
        { producto_id: 3, cantidad: 2147483647 },
      ],
    });

    expect(resultado).toEqual({
      observaciones: null,
      detalles: [
        { producto_id: 1, cantidad: 1, descuento: 0 },
        { producto_id: 2, cantidad: 1, descuento: 1 },
        { producto_id: 3, cantidad: 2147483647, descuento: 0 },
      ],
    });
  });

  it('rechaza descuentos fuera de [0, 1] o con más de 2 decimales con 400 "Descuento inválido"', () => {
    const casosInvalidos = [-0.01, 1.01, 1.5, 0.125, Number.NaN, null];

    for (const descuento of casosInvalidos) {
      expect(() =>
        validarCrearPedido({
          detalles: [{ producto_id: 1, cantidad: 1, descuento }],
        }),
      ).toThrowError(new AppError(400, 'Descuento inválido'));
    }
  });

  it('normaliza observaciones (null, vacío/espacios a null, trim en texto) y rechaza tipos inválidos', () => {
    expect(
      validarCrearPedido({
        observaciones: null,
        detalles: [{ producto_id: 1, cantidad: 1 }],
      }).observaciones,
    ).toBeNull();

    expect(
      validarCrearPedido({
        observaciones: '   \t\n  ',
        detalles: [{ producto_id: 1, cantidad: 1 }],
      }).observaciones,
    ).toBeNull();

    expect(
      validarCrearPedido({
        observaciones: '  Entregar por la tarde  ',
        detalles: [{ producto_id: 1, cantidad: 1 }],
      }).observaciones,
    ).toBe('Entregar por la tarde');

    for (const obsInvalida of [123, true, {}, []]) {
      expect(() =>
        validarCrearPedido({
          observaciones: obsInvalida,
          detalles: [{ producto_id: 1, cantidad: 1 }],
        }),
      ).toThrowError(new AppError(400, 'Datos de entrada inválidos'));
    }
  });

  it('rechaza cantidad <= 0, decimal o superior a INT4 con 400 "Cantidad inválida"', () => {
    for (const cantidad of [0, -1, 1.5, 2147483648]) {
      expect(() =>
        validarCrearPedido({
          detalles: [{ producto_id: 1, cantidad }],
        }),
      ).toThrowError(new AppError(400, 'Cantidad inválida'));
    }
  });

  it('rechaza producto_id duplicado en detalles con 400 "Producto duplicado en el detalle del pedido"', () => {
    expect(() =>
      validarCrearPedido({
        detalles: [
          { producto_id: 12, cantidad: 1 },
          { producto_id: 12, cantidad: 2 },
        ],
      }),
    ).toThrowError(new AppError(400, 'Producto duplicado en el detalle del pedido'));
  });
});

describe('Tests de integración · POST /pedidos', () => {
  beforeEach(() => {
    mockPoolQuery.mockReset();
    mockClientQuery.mockReset();
    mockClientRelease.mockReset();
    mockConnect.mockReset();
    mockConnect.mockResolvedValue({
      query: mockClientQuery,
      release: mockClientRelease,
    });
  });

  it('devuelve 201 Created cuando el pedido es válido, descuenta stock y calcula total en PostgreSQL', async () => {
    mockClientQuery
      // BEGIN
      .mockResolvedValueOnce({ rows: [] })
      // SELECT ... FOR UPDATE OF p
      .mockResolvedValueOnce({
        rows: [
          {
            id: 12,
            precio: '1500.00',
            stock: 5,
            producto_activo: true,
            cooperativa_activa: true,
          },
          {
            id: 18,
            precio: '1600.00',
            stock: 1,
            producto_activo: true,
            cooperativa_activa: true,
          },
        ],
      })
      // UPDATE stock producto 12
      .mockResolvedValueOnce({ rows: [{ id: 12 }] })
      // UPDATE stock producto 18 (límite exacto: stock 1 -> 0)
      .mockResolvedValueOnce({ rows: [{ id: 18 }] })
      // SELECT nextval('pedido_codigo_seq')
      .mockResolvedValueOnce({ rows: [{ codigo: 'FA-2026-0101' }] })
      // INSERT INTO pedido
      .mockResolvedValueOnce({ rows: [{ id: 101 }] })
      // INSERT INTO detalle_pedido
      .mockResolvedValueOnce({
        rows: [
          {
            id: 201,
            pedido_id: 101,
            producto_id: 12,
            cantidad: 2,
            precio_unitario: '1500.00',
            descuento: '0.10',
            subtotal: '2700.00',
          },
          {
            id: 202,
            pedido_id: 101,
            producto_id: 18,
            cantidad: 1,
            precio_unitario: '1600.00',
            descuento: '0.00',
            subtotal: '1600.00',
          },
        ],
      })
      // UPDATE pedido SET total = SUM(subtotal)
      .mockResolvedValueOnce({
        rows: [
          {
            id: 101,
            codigo: 'FA-2026-0101',
            estado: 'pendiente',
            total: '4300.00',
            observaciones: 'Entregar por la tarde',
            creado_en: '2026-12-04T18:15:00.000Z',
            actualizado_en: '2026-12-04T18:15:00.000Z',
          },
        ],
      })
      // COMMIT
      .mockResolvedValueOnce({ rows: [] });

    const respuesta = await request(app)
      .post('/pedidos')
      .send({
        observaciones: '  Entregar por la tarde  ',
        detalles: [
          { producto_id: 12, cantidad: 2, descuento: 0.1 },
          { producto_id: 18, cantidad: 1 },
        ],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({
      id: 101,
      codigo: 'FA-2026-0101',
      estado: 'pendiente',
      total: 4300,
      observaciones: 'Entregar por la tarde',
      creado_en: '2026-12-04T18:15:00.000Z',
      actualizado_en: '2026-12-04T18:15:00.000Z',
      detalles: [
        {
          id: 201,
          pedido_id: 101,
          producto_id: 12,
          cantidad: 2,
          precio_unitario: 1500,
          descuento: 0.1,
          subtotal: 2700,
        },
        {
          id: 202,
          pedido_id: 101,
          producto_id: 18,
          cantidad: 1,
          precio_unitario: 1600,
          descuento: 0,
          subtotal: 1600,
        },
      ],
    });

    expect(mockConnect).toHaveBeenCalledTimes(1);
    expect(mockClientRelease).toHaveBeenCalledTimes(1);
    expect(mockClientQuery.mock.calls.at(-1)?.[0]).toBe('COMMIT');
  });

  it('devuelve 400 Bad Request si la entrada es inválida sin abrir transacción', async () => {
    const respuesta = await request(app)
      .post('/pedidos')
      .send({
        detalles: [{ producto_id: 12, cantidad: 2, descuento: 0.125 }],
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'Descuento inválido' });
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it('devuelve 409 Conflict y hace ROLLBACK cuando no hay stock suficiente', async () => {
    mockClientQuery
      // BEGIN
      .mockResolvedValueOnce({ rows: [] })
      // SELECT ... FOR UPDATE OF p
      .mockResolvedValueOnce({
        rows: [
          {
            id: 12,
            precio: '1500.00',
            stock: 1,
            producto_activo: true,
            cooperativa_activa: true,
          },
        ],
      })
      // ROLLBACK
      .mockResolvedValueOnce({ rows: [] });

    const respuesta = await request(app)
      .post('/pedidos')
      .send({
        detalles: [{ producto_id: 12, cantidad: 2 }],
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ error: 'Stock insuficiente' });
    expect(mockClientQuery.mock.calls.at(-1)?.[0]).toBe('ROLLBACK');
    expect(mockClientRelease).toHaveBeenCalledTimes(1);
  });
});
