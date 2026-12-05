import { AppError } from '../../errores/appError.js';
import type { FiltrosListarProductos } from './producto.types.js';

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
