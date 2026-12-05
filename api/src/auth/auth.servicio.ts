import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { pool } from '../config/db.js';
import { AppError } from '../errores/appError.js';
import { crearToken, esRolUsuario } from './token.js';
import type { IdentidadUsuario, RolUsuario } from './auth.types.js';

interface UsuarioFila {
  id: number | string;
  email: string;
  password_hash: string;
  rol: RolUsuario;
  cooperativa_id: number | string | null;
  nombre: string;
}

export interface Credenciales {
  email: string;
  password: string;
}

export interface RegistroEntrada extends Credenciales {
  rol: RolUsuario;
  nombre: string;
  localidad?: string;
  provincia?: string;
}

function hashear(password: string, salt = randomBytes(16).toString('hex')): string {
  const derivado = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivado}`;
}

function validarClave(passwordHash: string, password: string): boolean {
  const [salt, hash] = passwordHash.split(':');
  if (!salt || !hash) return false;
  const esperado = Buffer.from(hash, 'hex');
  const recibido = Buffer.from(scryptSync(password, salt, 64).toString('hex'), 'hex');
  return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
}

function mapearIdentidad(fila: UsuarioFila): IdentidadUsuario {
  return {
    usuarioId: Number(fila.id),
    rol: fila.rol,
    cooperativaId: fila.cooperativa_id === null ? null : Number(fila.cooperativa_id),
    nombre: fila.nombre,
  };
}

function validarRegistro(entrada: RegistroEntrada): void {
  if (!esRolUsuario(entrada.rol)) throw new AppError(400, 'Rol inválido');
  if (entrada.nombre.trim().length < 2 || entrada.nombre.trim().length > 150) {
    throw new AppError(400, 'Nombre inválido');
  }
  if (!/^\S+@\S+\.\S+$/.test(entrada.email) || entrada.email.length > 254) {
    throw new AppError(400, 'Correo inválido');
  }
  if (entrada.password.length < 8 || entrada.password.length > 128) {
    throw new AppError(400, 'La contraseña debe tener entre 8 y 128 caracteres');
  }
  if (entrada.rol === 'cooperativa' && (!entrada.localidad?.trim() || !entrada.provincia?.trim())) {
    throw new AppError(400, 'Localidad y provincia son obligatorias para la cooperativa');
  }
}

export async function registrarUsuario(entrada: RegistroEntrada): Promise<{ token: string; usuario: IdentidadUsuario }> {
  validarRegistro(entrada);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let cooperativaId: number | null = null;
    if (entrada.rol === 'cooperativa') {
      const coop = await client.query<{ id: number | string }>(
        `INSERT INTO cooperativa (nombre, localidad, provincia)
         VALUES ($1, $2, $3) RETURNING id`,
        [entrada.nombre.trim(), entrada.localidad?.trim(), entrada.provincia?.trim()],
      );
      cooperativaId = Number(coop.rows[0].id);
    }

    const usuario = await client.query<UsuarioFila>(
      `INSERT INTO usuario (email, password_hash, rol, cooperativa_id, nombre)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, password_hash, rol, cooperativa_id, nombre`,
      [entrada.email.trim().toLowerCase(), hashear(entrada.password), entrada.rol, cooperativaId, entrada.nombre.trim()],
    );
    await client.query('COMMIT');
    const identidad = mapearIdentidad(usuario.rows[0]);
    return { token: crearToken(identidad), usuario: identidad };
  } catch (error: unknown) {
    await client.query('ROLLBACK');
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new AppError(409, 'Ese correo ya está registrado');
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function iniciarSesion(credenciales: Credenciales): Promise<{ token: string; usuario: IdentidadUsuario }> {
  const resultado = await pool.query<UsuarioFila>(
    `SELECT u.id, u.email, u.password_hash, u.rol, u.cooperativa_id,
            COALESCE(c.nombre, u.nombre) AS nombre
     FROM usuario u LEFT JOIN cooperativa c ON c.id = u.cooperativa_id
     WHERE u.email = $1`,
    [credenciales.email.trim().toLowerCase()],
  );
  const usuario = resultado.rows[0];
  if (!usuario || !validarClave(usuario.password_hash, credenciales.password)) {
    throw new AppError(401, 'Correo o contraseña incorrectos');
  }
  const identidad = mapearIdentidad(usuario);
  return { token: crearToken(identidad), usuario: identidad };
}
