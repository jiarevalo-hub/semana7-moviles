import type { SQLiteDatabase } from 'expo-sqlite';

import {
  compararSeguro,
  generarSal,
  generarToken,
  hashContrasena,
} from '@/seguridad/cifrado';
import {
  normalizarCorreo,
  validarLogin,
  validarRegistro,
  type DatosRegistro,
} from '@/seguridad/validacion';

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
};

type FilaUsuario = Usuario & {
  hash: string;
  sal: string;
};

type FilaSesion = Usuario & {
  expira_en: string;
};

// Duración de la sesión guardada en SQLite (7 días)
const DIAS_SESION = 7;

// Mensaje genérico: no revela si el correo existe o si falló la contraseña
export const ERROR_CREDENCIALES = 'Correo o contraseña incorrectos.';

async function crearSesion(db: SQLiteDatabase, usuarioId: number): Promise<string> {
  const token = generarToken();
  const expira = new Date(Date.now() + DIAS_SESION * 24 * 60 * 60 * 1000).toISOString();
  await db.runAsync(
    'INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)',
    token,
    usuarioId,
    expira
  );
  return token;
}

export async function registrarUsuario(
  db: SQLiteDatabase,
  datos: DatosRegistro
): Promise<{ usuario: Usuario; token: string }> {
  const error = validarRegistro(datos);
  if (error) throw new Error(error);

  const nombre = datos.nombre.trim();
  const correo = normalizarCorreo(datos.correo);

  const existente = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM usuarios WHERE correo = ?',
    correo
  );
  if (existente) {
    throw new Error('Ya existe una cuenta registrada con ese correo.');
  }

  const sal = generarSal();
  const hash = await hashContrasena(datos.contrasena, sal);
  const creadoEn = new Date().toISOString();

  const resultado = await db.runAsync(
    'INSERT INTO usuarios (nombre, correo, hash, sal, creado_en) VALUES (?, ?, ?, ?, ?)',
    nombre,
    correo,
    hash,
    sal,
    creadoEn
  );

  const id = resultado.lastInsertRowId;
  const token = await crearSesion(db, id);
  return { usuario: { id, nombre, correo }, token };
}

export async function iniciarSesionUsuario(
  db: SQLiteDatabase,
  correo: string,
  contrasena: string
): Promise<{ usuario: Usuario; token: string }> {
  const error = validarLogin(correo, contrasena);
  if (error) throw new Error(error);

  const correoNorm = normalizarCorreo(correo);
  const fila = await db.getFirstAsync<FilaUsuario>(
    'SELECT id, nombre, correo, hash, sal FROM usuarios WHERE correo = ?',
    correoNorm
  );

  if (!fila) {
    // Ejecutamos un hash ficticio para igualar el tiempo de respuesta
    await hashContrasena(contrasena, 'sal_ficticia_ecoreporte');
    throw new Error(ERROR_CREDENCIALES);
  }

  const hashIntento = await hashContrasena(contrasena, fila.sal);
  if (!compararSeguro(hashIntento, fila.hash)) {
    throw new Error(ERROR_CREDENCIALES);
  }

  const token = await crearSesion(db, fila.id);
  return {
    usuario: { id: fila.id, nombre: fila.nombre, correo: fila.correo },
    token,
  };
}

export async function obtenerUsuarioPorToken(
  db: SQLiteDatabase,
  token: string
): Promise<Usuario | null> {
  const fila = await db.getFirstAsync<FilaSesion>(
    `SELECT u.id, u.nombre, u.correo, s.expira_en
     FROM sesiones s
     INNER JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token = ?`,
    token
  );

  if (!fila) return null;

  if (new Date(fila.expira_en).getTime() <= Date.now()) {
    await db.runAsync('DELETE FROM sesiones WHERE token = ?', token);
    return null;
  }

  return { id: fila.id, nombre: fila.nombre, correo: fila.correo };
}

export async function cerrarSesionToken(db: SQLiteDatabase, token: string): Promise<void> {
  await db.runAsync('DELETE FROM sesiones WHERE token = ?', token);
}
