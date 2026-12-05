import { pool } from '../../config/db.js';
import { AppError } from '../../errores/appError.js';
import type {
  CrearPedidoEntrada,
  DetallePedido,
  EstadoPedido,
  Pedido,
  PedidoConDetalles,
} from './pedido.types.js';
import type { IdentidadUsuario } from '../../auth/auth.types.js';

interface PedidoFila {
  id: number | string;
  codigo: string;
  estado: EstadoPedido;
  total: number | string;
  observaciones: string | null;
  creado_en: Date | string;
  actualizado_en: Date | string;
}

interface DetallePedidoFila {
  id: number | string;
  pedido_id: number | string;
  producto_id: number | string;
  cantidad: number | string;
  precio_unitario: number | string;
  descuento: number | string;
  subtotal: number | string;
}

interface ProductoParaPedidoFila {
  id: number | string;
  cooperativa_id: number | string;
  precio: number | string;
  stock: number | string;
  producto_activo: boolean;
  cooperativa_activa: boolean;
}

interface CodigoFila {
  codigo: string;
}

const TRANSICIONES_PERMITIDAS: Record<EstadoPedido, readonly EstadoPedido[]> = {
  recibido: ['preparado'],
  preparado: ['entregado'],
  entregado: [],
};

const CONSULTA_PRODUCTOS_BLOQUEO = `
  SELECT
    p.id,
    p.cooperativa_id,
    p.precio,
    p.stock,
    p.activo AS producto_activo,
    c.activa AS cooperativa_activa
  FROM producto p
  INNER JOIN cooperativa c ON c.id = p.cooperativa_id
  WHERE p.id = ANY($1::bigint[])
  ORDER BY p.id ASC
  FOR UPDATE OF p
`;

const CONSULTA_DESCONTAR_STOCK = `
  UPDATE producto
  SET stock = stock - $1,
      actualizado_en = NOW()
  WHERE id = $2
    AND stock >= $1
  RETURNING id
`;

const CONSULTA_GENERAR_CODIGO = `
  SELECT CONCAT(
    'FA-',
    EXTRACT(YEAR FROM NOW())::INTEGER,
    '-',
    LPAD(nextval('pedido_codigo_seq')::TEXT, 4, '0')
  ) AS codigo
`;

const CONSULTA_INSERTAR_PEDIDO = `
  INSERT INTO pedido (codigo, estado, total, observaciones, cooperativa_id, comprador_id)
  VALUES ($1, 'recibido', 0, $2, $3, $4)
  RETURNING id
`;

const CONSULTA_ACTUALIZAR_TOTAL_PEDIDO = `
  UPDATE pedido
  SET total = (
    SELECT COALESCE(SUM(subtotal), 0)
    FROM detalle_pedido
    WHERE pedido_id = $1
  ),
  actualizado_en = NOW()
  WHERE id = $1
  RETURNING id, codigo, estado, total, observaciones, creado_en, actualizado_en
`;

const CONSULTA_OBTENER_DETALLES = `
  SELECT id, pedido_id, producto_id, cantidad, precio_unitario, descuento, subtotal
  FROM detalle_pedido
  WHERE pedido_id = $1
  ORDER BY id ASC
`;

const CONSULTA_ACTUALIZAR_ESTADO = `
  UPDATE pedido
  SET estado = $1,
      actualizado_en = NOW()
  WHERE id = $2
  RETURNING id, codigo, estado, total, observaciones, creado_en, actualizado_en
`;

function formatearFecha(fecha: Date | string): string {
  return fecha instanceof Date ? fecha.toISOString() : String(fecha);
}

function mapearPedido(fila: PedidoFila): Pedido {
  return {
    id: Number(fila.id),
    codigo: fila.codigo,
    estado: fila.estado,
    total: Number(fila.total),
    observaciones: fila.observaciones,
    creado_en: formatearFecha(fila.creado_en),
    actualizado_en: formatearFecha(fila.actualizado_en),
  };
}

function mapearDetalle(fila: DetallePedidoFila): DetallePedido {
  return {
    id: Number(fila.id),
    pedido_id: Number(fila.pedido_id),
    producto_id: Number(fila.producto_id),
    cantidad: Number(fila.cantidad),
    precio_unitario: Number(fila.precio_unitario),
    descuento: Number(fila.descuento),
    subtotal: Number(fila.subtotal),
  };
}

/**
 * Crea un pedido de forma transaccional, descuenta stock, genera código vía secuencia
 * y calcula subtotales y total en PostgreSQL.
 */
export async function crearPedido(entrada: CrearPedidoEntrada, compradorId: number): Promise<PedidoConDetalles> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const idsOrdenados = entrada.detalles.map((d) => d.producto_id).sort((a, b) => a - b);
    const productosRes = await client.query<ProductoParaPedidoFila>(
      CONSULTA_PRODUCTOS_BLOQUEO,
      [idsOrdenados],
    );

    const productosMap = new Map<number, ProductoParaPedidoFila>();
    for (const fila of productosRes.rows) {
      productosMap.set(Number(fila.id), fila);
    }

    if (productosMap.size !== idsOrdenados.length) {
      throw new AppError(404, 'Producto no encontrado');
    }

    for (const detalle of entrada.detalles) {
      const producto = productosMap.get(detalle.producto_id);
      if (!producto || !producto.producto_activo || !producto.cooperativa_activa) {
        throw new AppError(409, 'Producto inactivo');
      }
    }

    const cooperativas = new Set(productosRes.rows.map((fila) => Number(fila.cooperativa_id)));
    if (cooperativas.size !== 1) {
      throw new AppError(400, 'Un pedido solo puede incluir productos de una cooperativa');
    }
    const cooperativaId = [...cooperativas][0];

    // Se descuenta en orden ascendente de producto_id para evitar deadlocks entre transacciones.
    const detallesOrdenados = [...entrada.detalles].sort(
      (a, b) => a.producto_id - b.producto_id,
    );

    for (const detalle of detallesOrdenados) {
      const producto = productosMap.get(detalle.producto_id);
      if (!producto || Number(producto.stock) < detalle.cantidad) {
        throw new AppError(409, 'Stock insuficiente');
      }

      const descuentoRes = await client.query<{ id: number | string }>(
        CONSULTA_DESCONTAR_STOCK,
        [detalle.cantidad, detalle.producto_id],
      );

      if (descuentoRes.rows.length === 0) {
        throw new AppError(409, 'Stock insuficiente');
      }
    }

    const codigoRes = await client.query<CodigoFila>(CONSULTA_GENERAR_CODIGO);
    const codigo = codigoRes.rows[0].codigo;

    const pedidoInsertRes = await client.query<{ id: number | string }>(
      CONSULTA_INSERTAR_PEDIDO,
      [codigo, entrada.observaciones, cooperativaId, compradorId],
    );
    const pedidoId = Number(pedidoInsertRes.rows[0].id);

    const placeholders: string[] = [];
    const valores: Array<number | string> = [pedidoId];
    let indice = 2;

    for (const detalle of entrada.detalles) {
      const producto = productosMap.get(detalle.producto_id)!;
      placeholders.push(`($1, $${indice}, $${indice + 1}, $${indice + 2}, $${indice + 3})`);
      valores.push(
        detalle.producto_id,
        detalle.cantidad,
        producto.precio,
        detalle.descuento,
      );
      indice += 4;
    }

    const sqlInsertarDetalles = `
      INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario, descuento)
      VALUES ${placeholders.join(', ')}
      RETURNING id, pedido_id, producto_id, cantidad, precio_unitario, descuento, subtotal
    `;

    const detallesRes = await client.query<DetallePedidoFila>(sqlInsertarDetalles, valores);

    const pedidoActualizadoRes = await client.query<PedidoFila>(
      CONSULTA_ACTUALIZAR_TOTAL_PEDIDO,
      [pedidoId],
    );

    await client.query('COMMIT');

    return {
      ...mapearPedido(pedidoActualizadoRes.rows[0]),
      detalles: detallesRes.rows.map(mapearDetalle),
    };
  } catch (error: unknown) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Consulta un pedido por su identificador junto con sus detalles.
 */
export async function obtenerPedidoPorId(id: number, identidad: IdentidadUsuario): Promise<PedidoConDetalles> {
  const columna = identidad.rol === 'cooperativa' ? 'cooperativa_id' : 'comprador_id';
  const propietarioId = identidad.rol === 'cooperativa' ? identidad.cooperativaId : identidad.usuarioId;
  const pedidoRes = await pool.query<PedidoFila>(
    `SELECT id, codigo, estado, total, observaciones, creado_en, actualizado_en
     FROM pedido WHERE id = $1 AND ${columna} = $2`,
    [id, propietarioId],
  );
  if (pedidoRes.rows.length === 0) {
    throw new AppError(404, 'Pedido no encontrado');
  }

  const detallesRes = await pool.query<DetallePedidoFila>(CONSULTA_OBTENER_DETALLES, [id]);

  return {
    ...mapearPedido(pedidoRes.rows[0]),
    detalles: detallesRes.rows.map(mapearDetalle),
  };
}

export async function listarPedidos(identidad: IdentidadUsuario): Promise<Pedido[]> {
  const columna = identidad.rol === 'cooperativa' ? 'cooperativa_id' : 'comprador_id';
  const propietarioId = identidad.rol === 'cooperativa' ? identidad.cooperativaId : identidad.usuarioId;
  const resultado = await pool.query<PedidoFila>(
    `SELECT id, codigo, estado, total, observaciones, creado_en, actualizado_en
     FROM pedido WHERE ${columna} = $1 ORDER BY creado_en DESC`,
    [propietarioId],
  );
  return resultado.rows.map(mapearPedido);
}

export interface VentaProductoMes {
  producto_id: number;
  producto: string;
  unidades_vendidas: number;
  total_vendido: number;
}

export async function resumenVentas(cooperativaId: number, mes: string): Promise<VentaProductoMes[]> {
  const resultado = await pool.query<{
    producto_id: number | string;
    producto: string;
    unidades_vendidas: number | string;
    total_vendido: number | string;
  }>(
    `SELECT d.producto_id, pr.nombre AS producto,
            SUM(d.cantidad)::INTEGER AS unidades_vendidas,
            SUM(d.subtotal)::NUMERIC(12, 2) AS total_vendido
     FROM detalle_pedido d
     INNER JOIN pedido pe ON pe.id = d.pedido_id
     INNER JOIN producto pr ON pr.id = d.producto_id
     WHERE pe.cooperativa_id = $1 AND pe.estado = 'entregado'
       AND pe.creado_en >= $2::DATE
       AND pe.creado_en < ($2::DATE + INTERVAL '1 month')
     GROUP BY d.producto_id, pr.nombre ORDER BY unidades_vendidas DESC, pr.nombre ASC`,
    [cooperativaId, `${mes}-01`],
  );
  return resultado.rows.map((fila) => ({
    producto_id: Number(fila.producto_id), producto: fila.producto,
    unidades_vendidas: Number(fila.unidades_vendidas), total_vendido: Number(fila.total_vendido),
  }));
}

/**
 * Cambia el estado de un pedido validando las transiciones del MVP.
 */
export async function cambiarEstadoPedido(
  id: number,
  nuevoEstado: EstadoPedido,
  cooperativaId: number,
): Promise<Pedido> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const pedidoRes = await client.query<PedidoFila>(
      `SELECT id, codigo, estado, total, observaciones, creado_en, actualizado_en
       FROM pedido WHERE id = $1 AND cooperativa_id = $2 FOR UPDATE`,
      [id, cooperativaId],
    );
    if (pedidoRes.rows.length === 0) {
      throw new AppError(404, 'Pedido no encontrado');
    }

    const estadoActual = pedidoRes.rows[0].estado;
    if (!TRANSICIONES_PERMITIDAS[estadoActual].includes(nuevoEstado)) {
      throw new AppError(409, 'Transición de estado no permitida');
    }

    const actualizadoRes = await client.query<PedidoFila>(CONSULTA_ACTUALIZAR_ESTADO, [
      nuevoEstado,
      id,
    ]);

    await client.query('COMMIT');
    return mapearPedido(actualizadoRes.rows[0]);
  } catch (error: unknown) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
