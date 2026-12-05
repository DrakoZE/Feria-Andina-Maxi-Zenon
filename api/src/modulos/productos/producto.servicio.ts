import { pool } from '../../config/db.js';
import { AppError } from '../../errores/appError.js';
import type { FiltrosListarProductos, ProductoCatalogo, ProductoEntrada } from './producto.types.js';

export const TAMANO_PAGINA_PRODUCTOS = 20;

interface ProductoFila {
  id: number | string;
  nombre: string;
  precio: number | string;
  stock: number | string;
}

interface ProductoCompletoFila extends ProductoFila {
  sku: string;
  descripcion: string | null;
  unidad_medida: string;
}

interface CooperativaFila {
  id: number | string;
  nombre: string;
  localidad: string;
  provincia: string;
}

const CONSULTA_LISTAR_PRODUCTOS = `
  SELECT id, nombre, precio, stock
  FROM producto
  WHERE cooperativa_id = $1
    AND activo = TRUE
  ORDER BY id ASC
  LIMIT $2 OFFSET $3
`;

/**
 * Lista los productos activos de una cooperativa paginados de a 20,
 * trayendo únicamente las columnas que usa el frontend.
 */
export async function listarProductos(
  filtros: FiltrosListarProductos,
): Promise<ProductoCatalogo[]> {
  const offset = (filtros.pagina - 1) * TAMANO_PAGINA_PRODUCTOS;
  const resultado = await pool.query<ProductoFila>(CONSULTA_LISTAR_PRODUCTOS, [
    filtros.cooperativaId,
    TAMANO_PAGINA_PRODUCTOS,
    offset,
  ]);

  return resultado.rows.map((fila) => ({
    id: Number(fila.id),
    nombre: fila.nombre,
    precio: Number(fila.precio),
    stock: Number(fila.stock),
  }));
}

export async function listarCooperativas(): Promise<Array<{
  id: number;
  nombre: string;
  localidad: string;
  provincia: string;
}>> {
  const resultado = await pool.query<CooperativaFila>(
    `SELECT id, nombre, localidad, provincia FROM cooperativa
     WHERE activa = TRUE ORDER BY nombre ASC`,
  );
  return resultado.rows.map((fila) => ({ ...fila, id: Number(fila.id) }));
}

export async function listarProductosGestion(cooperativaId: number): Promise<ProductoCatalogo[]> {
  const resultado = await pool.query<ProductoCompletoFila>(
    `SELECT id, sku, nombre, descripcion, precio, stock, unidad_medida
     FROM producto WHERE cooperativa_id = $1 AND activo = TRUE ORDER BY id DESC`,
    [cooperativaId],
  );
  return resultado.rows.map((fila) => ({
    id: Number(fila.id), sku: fila.sku, nombre: fila.nombre,
    descripcion: fila.descripcion, precio: Number(fila.precio),
    stock: Number(fila.stock), unidad_medida: fila.unidad_medida,
  }));
}

export async function crearProducto(cooperativaId: number, entrada: ProductoEntrada): Promise<ProductoCatalogo> {
  try {
    const resultado = await pool.query<ProductoCompletoFila>(
      `INSERT INTO producto (cooperativa_id, sku, nombre, descripcion, precio, stock, unidad_medida)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, sku, nombre, descripcion, precio, stock, unidad_medida`,
      [cooperativaId, entrada.sku, entrada.nombre, entrada.descripcion, entrada.precio, entrada.stock, entrada.unidad_medida],
    );
    return mapearProducto(resultado.rows[0]);
  } catch (error: unknown) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new AppError(409, 'Ese SKU ya está registrado');
    }
    throw error;
  }
}

export async function actualizarProducto(
  id: number, cooperativaId: number, entrada: Partial<ProductoEntrada>,
): Promise<ProductoCatalogo> {
  const resultado = await pool.query<ProductoCompletoFila>(
    `UPDATE producto SET
       sku = COALESCE($1, sku), nombre = COALESCE($2, nombre),
       descripcion = CASE WHEN $3::boolean THEN $4 ELSE descripcion END,
       precio = COALESCE($5, precio), stock = COALESCE($6, stock),
       unidad_medida = COALESCE($7, unidad_medida), actualizado_en = NOW()
     WHERE id = $8 AND cooperativa_id = $9 AND activo = TRUE
     RETURNING id, sku, nombre, descripcion, precio, stock, unidad_medida`,
    [entrada.sku ?? null, entrada.nombre ?? null, entrada.descripcion !== undefined,
      entrada.descripcion ?? null, entrada.precio ?? null, entrada.stock ?? null,
      entrada.unidad_medida ?? null, id, cooperativaId],
  );
  if (!resultado.rows[0]) throw new AppError(404, 'Producto no encontrado');
  return mapearProducto(resultado.rows[0]);
}

export async function eliminarProducto(id: number, cooperativaId: number): Promise<void> {
  const resultado = await pool.query<{ id: number | string }>(
    `UPDATE producto SET activo = FALSE, actualizado_en = NOW()
     WHERE id = $1 AND cooperativa_id = $2 AND activo = TRUE RETURNING id`,
    [id, cooperativaId],
  );
  if (resultado.rows.length === 0) throw new AppError(404, 'Producto no encontrado');
}

function mapearProducto(fila: ProductoCompletoFila): ProductoCatalogo {
  return {
    id: Number(fila.id), sku: fila.sku, nombre: fila.nombre,
    descripcion: fila.descripcion, precio: Number(fila.precio),
    stock: Number(fila.stock), unidad_medida: fila.unidad_medida,
  };
}
