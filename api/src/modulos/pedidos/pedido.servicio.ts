import { pool } from '../../config/db.js';
import { AppError } from '../../errores/appError.js';
import type {
  CrearPedidoEntrada,
  DetallePedido,
  EstadoPedido,
  Pedido,
  PedidoConDetalles,
} from './pedido.types.js';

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
  precio: number | string;
  stock: number | string;
  producto_activo: boolean;
  cooperativa_activa: boolean;
}

interface CodigoFila {
  codigo: string;
}

interface DetalleStockFila {
  producto_id: number | string;
  cantidad: number | string;
}

const TRANSICIONES_PERMITIDAS: Record<EstadoPedido, readonly EstadoPedido[]> = {
  pendiente: ['confirmado', 'cancelado'],
  confirmado: ['en_preparacion', 'cancelado'],
  en_preparacion: ['enviado'],
  enviado: ['entregado'],
  entregado: [],
  cancelado: [],
};

const CONSULTA_PRODUCTOS_BLOQUEO = `
  SELECT
    p.id,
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
  INSERT INTO pedido (codigo, estado, total, observaciones)
  VALUES ($1, 'pendiente', 0, $2)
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

const CONSULTA_OBTENER_PEDIDO = `
  SELECT id, codigo, estado, total, observaciones, creado_en, actualizado_en
  FROM pedido
  WHERE id = $1
`;

const CONSULTA_OBTENER_PEDIDO_BLOQUEO = `
  SELECT id, codigo, estado, total, observaciones, creado_en, actualizado_en
  FROM pedido
  WHERE id = $1
  FOR UPDATE
`;

const CONSULTA_OBTENER_DETALLES = `
  SELECT id, pedido_id, producto_id, cantidad, precio_unitario, descuento, subtotal
  FROM detalle_pedido
  WHERE pedido_id = $1
  ORDER BY id ASC
`;

const CONSULTA_DETALLES_STOCK = `
  SELECT producto_id, cantidad
  FROM detalle_pedido
  WHERE pedido_id = $1
  ORDER BY producto_id ASC
`;

const CONSULTA_REPONER_STOCK = `
  UPDATE producto
  SET stock = stock + $1,
      actualizado_en = NOW()
  WHERE id = $2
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
export async function crearPedido(entrada: CrearPedidoEntrada): Promise<PedidoConDetalles> {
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
      [codigo, entrada.observaciones],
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
export async function obtenerPedidoPorId(id: number): Promise<PedidoConDetalles> {
  const pedidoRes = await pool.query<PedidoFila>(CONSULTA_OBTENER_PEDIDO, [id]);
  if (pedidoRes.rows.length === 0) {
    throw new AppError(404, 'Pedido no encontrado');
  }

  const detallesRes = await pool.query<DetallePedidoFila>(CONSULTA_OBTENER_DETALLES, [id]);

  return {
    ...mapearPedido(pedidoRes.rows[0]),
    detalles: detallesRes.rows.map(mapearDetalle),
  };
}

/**
 * Cambia el estado de un pedido validando transiciones permitidas y repone stock al cancelar.
 */
export async function cambiarEstadoPedido(
  id: number,
  nuevoEstado: EstadoPedido,
): Promise<Pedido> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const pedidoRes = await client.query<PedidoFila>(CONSULTA_OBTENER_PEDIDO_BLOQUEO, [id]);
    if (pedidoRes.rows.length === 0) {
      throw new AppError(404, 'Pedido no encontrado');
    }

    const estadoActual = pedidoRes.rows[0].estado;
    if (!TRANSICIONES_PERMITIDAS[estadoActual].includes(nuevoEstado)) {
      throw new AppError(409, 'Transición de estado no permitida');
    }

    if (nuevoEstado === 'cancelado') {
      const detallesRes = await client.query<DetalleStockFila>(CONSULTA_DETALLES_STOCK, [id]);
      for (const detalle of detallesRes.rows) {
        await client.query(CONSULTA_REPONER_STOCK, [
          Number(detalle.cantidad),
          Number(detalle.producto_id),
        ]);
      }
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
