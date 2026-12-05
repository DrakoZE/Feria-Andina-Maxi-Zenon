import type { Request } from 'express';

export type RolUsuario = 'comprador' | 'cooperativa';

export interface IdentidadUsuario {
  usuarioId: number;
  rol: RolUsuario;
  cooperativaId: number | null;
  nombre: string;
}

declare global {
  namespace Express {
    interface Request {
      identidad?: IdentidadUsuario;
    }
  }
}

export type SolicitudAutenticada = Request & { identidad: IdentidadUsuario };
