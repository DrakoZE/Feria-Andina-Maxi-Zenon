import { pool } from '../../config/db.js';
import type { FiltrosListarProductos, ProductoCatalogo } from './producto.types.js';

export const TAMANO_PAGINA_PRODUCTOS = 20;

interface ProductoFila {
  id: number | string;
  nombre: string;
  precio: number | string;
  stock: number | string;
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
