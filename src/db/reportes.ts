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
  foto_uri: string | null; // semana 9
  latitud: number | null; // semana 9
  longitud: number | null; // semana 9
  remoto_id: number | null; // semana 10: id en Supabase (null = no publicado)
};

// Así la usa la app (resuelto es boolean)
export type Reporte = Omit<FilaReporte, 'resuelto'> & { resuelto: boolean };

export type NuevoReporte = {
  titulo: string;
  categoria: Categoria;
  barrio: string;
  fotoUri?: string | null; // opcional: foto tomada con la cámara o elegida de la galería
  latitud?: number | null; // opcional: ubicación GPS
  longitud?: number | null;
};

const aReporte = (f: FilaReporte): Reporte => ({ ...f, resuelto: f.resuelto === 1 });

/** Devuelve un mensaje de error o null si los datos son válidos. */
export function validarReporte(datos: NuevoReporte): string | null {
  if (datos.titulo.trim().length < 5) return 'El título debe tener al menos 5 caracteres.';
  if (!CATEGORIAS.some((c) => c.valor === datos.categoria)) return 'Elige una categoría.';
  if (datos.barrio.trim().length === 0) return 'Indica el barrio (o guárdalo en tu perfil).';
  const tieneLat = datos.latitud != null;
  const tieneLon = datos.longitud != null;
  if (tieneLat !== tieneLon) return 'La ubicación está incompleta.';
  if (tieneLat && (Math.abs(datos.latitud!) > 90 || Math.abs(datos.longitud!) > 180)) return 'La ubicación no es válida.';
  return null;
}

// READ
// Desde la semana 8 cada consulta filtra por usuario_id:
// un usuario solo ve y modifica SUS reportes (autorización).
export async function listarReportes(db: SQLiteDatabase, usuarioId: number): Promise<Reporte[]> {
  const filas = await db.getAllAsync<FilaReporte>(
    'SELECT * FROM reportes WHERE usuario_id = ? ORDER BY resuelto ASC, id DESC',
    usuarioId
  );
  return filas.map(aReporte);
}

export async function obtenerReportePorId(
  db: SQLiteDatabase,
  usuarioId: number,
  id: number
): Promise<Reporte | null> {
  const fila = await db.getFirstAsync<FilaReporte>(
    'SELECT * FROM reportes WHERE id = ? AND usuario_id = ?',
    id,
    usuarioId
  );
  return fila ? aReporte(fila) : null;
}

// CREATE  (¡siempre con parámetros ?, nunca concatenando texto!)
export async function crearReporte(db: SQLiteDatabase, usuarioId: number, datos: NuevoReporte): Promise<number> {
  const error = validarReporte(datos);
  if (error) throw new Error(error);
  const resultado = await db.runAsync(
    `INSERT INTO reportes
       (titulo, categoria, barrio, creado_en, usuario_id, foto_uri, latitud, longitud)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString(),
    usuarioId,
    datos.fotoUri ?? null,
    datos.latitud ?? null,
    datos.longitud ?? null
  );
  return resultado.lastInsertRowId;
}

// UPDATE
export async function cambiarEstado(db: SQLiteDatabase, usuarioId: number, id: number, resuelto: boolean): Promise<void> {
  await db.runAsync(
    'UPDATE reportes SET resuelto = ? WHERE id = ? AND usuario_id = ?',
    resuelto ? 1 : 0,
    id,
    usuarioId
  );
}

// Semana 10: guardar el id que devolvió Supabase al publicar
export async function marcarPublicado(db: SQLiteDatabase, usuarioId: number, id: number, remotoId: number): Promise<void> {
  await db.runAsync('UPDATE reportes SET remoto_id = ? WHERE id = ? AND usuario_id = ?', remotoId, id, usuarioId);
}

// DELETE
export async function eliminarReporte(db: SQLiteDatabase, usuarioId: number, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ? AND usuario_id = ?', id, usuarioId);
}

export async function contarPendientes(db: SQLiteDatabase, usuarioId: number): Promise<number> {
  const fila = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM reportes WHERE resuelto = 0 AND usuario_id = ?',
    usuarioId
  );
  return fila?.total ?? 0;
}