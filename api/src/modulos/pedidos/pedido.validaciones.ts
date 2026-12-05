import { AppError } from '../../errores/appError.js';
import {
  ESTADOS_PEDIDO,
  type CrearPedidoEntrada,
  type DetallePedidoEntrada,
  type EstadoPedido,
} from './pedido.types.js';

const MAX_INT4 = 2_147_483_647;

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esEnteroPositivoSeguro(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0;
}

function normalizarObservaciones(valor: unknown): string | null {
  if (valor === undefined || valor === null) {
    return null;
  }

  if (typeof valor !== 'string') {
    throw new AppError(400, 'Datos de entrada inválidos');
  }

  const limpio = valor.trim();
  return limpio.length === 0 ? null : limpio;
}

function validarDescuento(valor: unknown): number {
  if (valor === undefined) {
    return 0;
  }

  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > 1) {
    throw new AppError(400, 'Descuento inválido');
  }

  if (Math.round(valor * 100) / 100 !== valor) {
    throw new AppError(400, 'Descuento inválido');
  }

  return valor;
}

/**
 * Valida que el parámetro `:id` de ruta sea un entero positivo seguro.
 */
export function validarIdPedido(idParam: unknown): number {
  if (typeof idParam !== 'string') {
    throw new AppError(400, 'Identificador de pedido inválido');
  }

  const limpio = idParam.trim();
  if (!/^\d+$/.test(limpio)) {
    throw new AppError(400, 'Identificador de pedido inválido');
  }

  const numero = Number(limpio);
  if (!Number.isSafeInteger(numero) || numero <= 0) {
    throw new AppError(400, 'Identificador de pedido inválido');
  }

  return numero;
}

/**
 * Valida y normaliza el cuerpo de entrada para `POST /pedidos`.
 */
export function validarCrearPedido(body: unknown): CrearPedidoEntrada {
  if (!esObjetoPlano(body)) {
    throw new AppError(400, 'Datos de entrada inválidos');
  }

  if (!Array.isArray(body.detalles) || body.detalles.length === 0) {
    throw new AppError(400, 'El pedido debe incluir al menos un detalle');
  }

  const observaciones = normalizarObservaciones(body.observaciones);
  const productosVistos = new Set<number>();
  const detalles: DetallePedidoEntrada[] = [];

  for (const item of body.detalles) {
    if (!esObjetoPlano(item) || !esEnteroPositivoSeguro(item.producto_id)) {
      throw new AppError(400, 'Datos de entrada inválidos');
    }

    if (productosVistos.has(item.producto_id)) {
      throw new AppError(400, 'Producto duplicado en el detalle del pedido');
    }
    productosVistos.add(item.producto_id);

    if (!esEnteroPositivoSeguro(item.cantidad) || item.cantidad > MAX_INT4) {
      throw new AppError(400, 'Cantidad inválida');
    }

    const descuento = validarDescuento(item.descuento);

    detalles.push({
      producto_id: item.producto_id,
      cantidad: item.cantidad,
      descuento,
    });
  }

  return { observaciones, detalles };
}

/**
 * Valida el nuevo estado enviado en `PATCH /pedidos/:id/estado`.
 */
export function validarCambioEstado(body: unknown): EstadoPedido {
  if (!esObjetoPlano(body) || typeof body.estado !== 'string') {
    throw new AppError(400, 'Estado inválido');
  }

  const estadoEncontrado = ESTADOS_PEDIDO.find((estado) => estado === body.estado);
  if (estadoEncontrado === undefined) {
    throw new AppError(400, 'Estado inválido');
  }

  return estadoEncontrado;
}
