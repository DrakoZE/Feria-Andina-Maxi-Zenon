import type { RootState } from './store';

let obtenerToken: () => string | null = () => null;
export function conectarToken(lector: () => string | null): void {
  obtenerToken = lector;
}

export async function api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const encabezados = new Headers(opciones.headers);
  if (opciones.body && !encabezados.has('Content-Type')) {
    encabezados.set('Content-Type', 'application/json');
  }
  const token = obtenerToken();
  if (token) encabezados.set('Authorization', `Bearer ${token}`);
  const respuesta = await fetch(`/api${ruta}`, { ...opciones, headers: encabezados });
  if (respuesta.status === 204) return undefined as T;
  const contenido: unknown = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const mensaje = typeof contenido === 'object' && contenido !== null && 'error' in contenido && typeof contenido.error === 'string'
      ? contenido.error
      : 'No se pudo completar la operación';
    throw new Error(mensaje);
  }
  return contenido as T;
}

export function conectarStore(estado: () => RootState): void {
  conectarToken(() => estado().sesion.token);
}
