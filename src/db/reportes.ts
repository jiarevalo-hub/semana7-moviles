import type { SQLiteDatabase } from 'expo-sqlite';

export type Categoria = 'basura' | 'areas_verdes' | 'agua' | 'otro';

export const CATEGORIAS: { valor: Categoria; etiqueta: string; icono: string }[] = [
  { valor: 'basura', etiqueta: 'Basura', icono: '🗑️' },
  { valor: 'areas_verdes', etiqueta: 'Áreas verdes', icono: '🌳' },
  { valor: 'agua', etiqueta: 'Agua', icono: '💧' },
  { valor: 'otro', etiqueta: 'Otro', icono: '📌' },
];

// Así llega una fila desde SQLite (resuelto es 0 o 1)
type FilaReporte = {
  id: number;
  titulo: string;
  categoria: Categoria;
  barrio: string;
  resuelto: number;
  creado_en: string;
  usuario_id: number;
  foto_uri: string | null;
  latitud: number | null;
  longitud: number | null;
};

// Así la usa la app (resuelto es boolean)
export type Reporte = Omit<FilaReporte, 'resuelto'> & { resuelto: boolean };

export type NuevoReporte = {
  titulo: string;
  categoria: Categoria;
  barrio: string;
  foto_uri?: string | null;
  latitud?: number | null;
  longitud?: number | null;
};

const aReporte = (f: FilaReporte): Reporte => ({
  ...f,
  resuelto: f.resuelto === 1,
  foto_uri: f.foto_uri ?? null,
  latitud: f.latitud ?? null,
  longitud: f.longitud ?? null,
});

/** Devuelve un mensaje de error o null si los datos son válidos. */
export function validarReporte(datos: NuevoReporte): string | null {
  if (datos.titulo.trim().length < 5) return 'El título debe tener al menos 5 caracteres.';
  if (!CATEGORIAS.some((c) => c.valor === datos.categoria)) return 'Elige una categoría.';
  if (datos.barrio.trim().length === 0) return 'Indica el barrio (o guárdalo en tu perfil).';
  if (datos.foto_uri != null && datos.foto_uri.trim().length === 0) {
    return 'La ruta de la foto no es válida.';
  }
  const tieneLat = datos.latitud != null;
  const tieneLon = datos.longitud != null;
  if (tieneLat !== tieneLon) return 'La ubicación debe incluir latitud y longitud.';
  if (tieneLat && (!Number.isFinite(datos.latitud) || datos.latitud! < -90 || datos.latitud! > 90)) {
    return 'La latitud no es válida.';
  }
  if (tieneLon && (!Number.isFinite(datos.longitud) || datos.longitud! < -180 || datos.longitud! > 180)) {
    return 'La longitud no es válida.';
  }
  return null;
}

// READ: solo los reportes del usuario autenticado
export async function listarReportes(
  db: SQLiteDatabase,
  usuarioId: number
): Promise<Reporte[]> {
  const filas = await db.getAllAsync<FilaReporte>(
    'SELECT * FROM reportes WHERE usuario_id = ? ORDER BY resuelto ASC, id DESC',
    usuarioId
  );
  return filas.map(aReporte);
}

// READ ONE: solo devuelve el reporte si pertenece al usuario autenticado
export async function obtenerReportePorId(
  db: SQLiteDatabase,
  id: number,
  usuarioId: number
): Promise<Reporte | null> {
  const fila = await db.getFirstAsync<FilaReporte>(
    'SELECT * FROM reportes WHERE id = ? AND usuario_id = ?',
    id,
    usuarioId
  );
  return fila ? aReporte(fila) : null;
}

// CREATE (siempre con parámetros ?, asociando el usuario dueño)
export async function crearReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  datos: NuevoReporte
): Promise<number> {
  const error = validarReporte(datos);
  if (error) throw new Error(error);
  const resultado = await db.runAsync(
    'INSERT INTO reportes (titulo, categoria, barrio, creado_en, usuario_id, foto_uri, latitud, longitud) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString(),
    usuarioId,
    datos.foto_uri?.trim() || null,
    datos.latitud ?? null,
    datos.longitud ?? null
  );
  return resultado.lastInsertRowId;
}

// UPDATE: solo el dueño puede cambiar el estado
export async function cambiarEstado(
  db: SQLiteDatabase,
  id: number,
  resuelto: boolean,
  usuarioId: number
): Promise<void> {
  await db.runAsync(
    'UPDATE reportes SET resuelto = ? WHERE id = ? AND usuario_id = ?',
    resuelto ? 1 : 0,
    id,
    usuarioId
  );
}

// DELETE: solo el dueño puede borrar
export async function eliminarReporte(
  db: SQLiteDatabase,
  id: number,
  usuarioId: number
): Promise<void> {
  await db.runAsync(
    'DELETE FROM reportes WHERE id = ? AND usuario_id = ?',
    id,
    usuarioId
  );
}

export async function contarPendientes(
  db: SQLiteDatabase,
  usuarioId: number
): Promise<number> {
  const fila = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM reportes WHERE resuelto = 0 AND usuario_id = ?',
    usuarioId
  );
  return fila?.total ?? 0;
}
