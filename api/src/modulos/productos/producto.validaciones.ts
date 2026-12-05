import { AppError } from '../../errores/appError.js';
import type { FiltrosListarProductos } from './producto.types.js';
import type { ProductoEntrada } from './producto.types.js';

function parsearEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== 'string') {
    return null;
  }

  const limpio = valor.trim();
  if (!/^\d+$/.test(limpio)) {
    return null;
  }

  const numero = Number(limpio);
  if (!Number.isSafeInteger(numero) || numero <= 0) {
    return null;
  }

  return numero;
}

/**
 * Valida los query params `cooperativaId` (obligatorio) y `pagina` (opcional, por defecto 1).
 */
export function validarListarProductos(query: {
  cooperativaId?: unknown;
  pagina?: unknown;
}): FiltrosListarProductos {
  if (query.cooperativaId === undefined) {
    throw new AppError(400, 'cooperativaId es obligatorio');
  }

  const cooperativaId = parsearEnteroPositivo(query.cooperativaId);
  if (cooperativaId === null) {
    throw new AppError(400, 'Identificador de cooperativa inválido');
  }

  if (query.pagina === undefined) {
    return { cooperativaId, pagina: 1 };
  }

  const pagina = parsearEnteroPositivo(query.pagina);
  if (pagina === null) {
    throw new AppError(400, 'Número de página inválido');
  }

  return { cooperativaId, pagina };
}

export function validarProducto(body: unknown): ProductoEntrada;
export function validarProducto(body: unknown, parcial: true): Partial<ProductoEntrada>;
export function validarProducto(body: unknown, parcial = false): ProductoEntrada | Partial<ProductoEntrada> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new AppError(400, 'Datos de producto inválidos');
  }
  const datos = body as Record<string, unknown>;
  const entrada: Partial<ProductoEntrada> = {};
  if (datos.sku !== undefined) {
    if (typeof datos.sku !== 'string' || datos.sku.trim().length < 2 || datos.sku.trim().length > 64) {
      throw new AppError(400, 'SKU inválido');
    }
    entrada.sku = datos.sku.trim();
  }
  if (datos.nombre !== undefined) {
    if (typeof datos.nombre !== 'string' || datos.nombre.trim().length < 2 || datos.nombre.trim().length > 150) {
      throw new AppError(400, 'Nombre de producto inválido');
    }
    entrada.nombre = datos.nombre.trim();
  }
  if (datos.descripcion !== undefined) {
    if (datos.descripcion !== null && typeof datos.descripcion !== 'string') {
      throw new AppError(400, 'Descripción inválida');
    }
    entrada.descripcion = typeof datos.descripcion === 'string' ? datos.descripcion.trim() : null;
  }
  if (datos.precio !== undefined) {
    if (typeof datos.precio !== 'number' || !Number.isFinite(datos.precio) || datos.precio <= 0) {
      throw new AppError(400, 'Precio inválido');
    }
    entrada.precio = datos.precio;
  }
  if (datos.stock !== undefined) {
    if (!Number.isSafeInteger(datos.stock) || Number(datos.stock) < 0) {
      throw new AppError(400, 'Stock inválido');
    }
    entrada.stock = Number(datos.stock);
  }
  if (datos.unidad_medida !== undefined) {
    if (typeof datos.unidad_medida !== 'string' || datos.unidad_medida.trim().length < 1 || datos.unidad_medida.trim().length > 30) {
      throw new AppError(400, 'Unidad de medida inválida');
    }
    entrada.unidad_medida = datos.unidad_medida.trim();
  }
  if (!parcial && (!entrada.sku || !entrada.nombre || entrada.precio === undefined || entrada.stock === undefined || !entrada.unidad_medida)) {
    throw new AppError(400, 'SKU, nombre, precio, stock y unidad_medida son obligatorios');
  }
  if (!parcial) {
    return {
      sku: entrada.sku ?? '',
      nombre: entrada.nombre ?? '',
      descripcion: entrada.descripcion ?? null,
      precio: entrada.precio ?? 0,
      stock: entrada.stock ?? 0,
      unidad_medida: entrada.unidad_medida ?? '',
    };
  }
  if (parcial && Object.keys(entrada).length === 0) {
    throw new AppError(400, 'Indicá al menos un campo para actualizar');
  }
  return entrada;
}
