import { createHmac, timingSafeEqual } from 'node:crypto';
import { AppError } from '../errores/appError.js';
import type { IdentidadUsuario, RolUsuario } from './auth.types.js';

interface PayloadToken extends IdentidadUsuario {
  exp: number;
}

function secreto(): string {
  const valor = process.env.AUTH_SECRET;
  if (!valor || valor.length < 32) {
    throw new AppError(500, 'AUTH_SECRET debe tener al menos 32 caracteres');
  }
  return valor;
}

function firma(contenido: string): string {
  return createHmac('sha256', secreto()).update(contenido).digest('base64url');
}

export function crearToken(identidad: IdentidadUsuario): string {
  const payload: PayloadToken = {
    ...identidad,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const contenido = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${contenido}.${firma(contenido)}`;
}

export function verificarToken(token: string): IdentidadUsuario | null {
  const partes = token.split('.');
  if (partes.length !== 2) return null;

  try {
    const firmaRecibida = Buffer.from(partes[1], 'base64url');
    const firmaEsperada = Buffer.from(firma(partes[0]), 'base64url');
    if (
      firmaRecibida.length !== firmaEsperada.length ||
      !timingSafeEqual(firmaRecibida, firmaEsperada)
    ) {
      return null;
    }

    const payload: unknown = JSON.parse(Buffer.from(partes[0], 'base64url').toString('utf8'));
    if (!esPayload(payload) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return {
      usuarioId: payload.usuarioId,
      rol: payload.rol,
      cooperativaId: payload.cooperativaId,
      nombre: payload.nombre,
    };
  } catch {
    return null;
  }
}

function esPayload(valor: unknown): valor is PayloadToken {
  if (typeof valor !== 'object' || valor === null) return false;
  const datos = valor as Record<string, unknown>;
  return (
    Number.isSafeInteger(datos.usuarioId) &&
    typeof datos.nombre === 'string' &&
    (datos.rol === 'comprador' || datos.rol === 'cooperativa') &&
    (datos.cooperativaId === null || Number.isSafeInteger(datos.cooperativaId)) &&
    typeof datos.exp === 'number'
  );
}

export function esRolUsuario(valor: unknown): valor is RolUsuario {
  return valor === 'comprador' || valor === 'cooperativa';
}
