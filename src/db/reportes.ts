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
};

// Así la usa la app (resuelto es boolean)
export type Reporte = Omit<FilaReporte, 'resuelto'> & { resuelto: boolean };

export type NuevoReporte = { titulo: string; categoria: Categoria; barrio: string };

const aReporte = (f: FilaReporte): Reporte => ({ ...f, resuelto: f.resuelto === 1 });

/** Devuelve un mensaje de error o null si los datos son válidos. */
export function validarReporte(datos: NuevoReporte): string | null {
    if (datos.titulo.trim().length < 5) return 'El título debe tener al menos 5 caracteres.';
    if (!CATEGORIAS.some((c) => c.valor === datos.categoria)) return 'Elige una categoría.';
    if (datos.barrio.trim().length === 0) return 'Indica el barrio (o guárdalo en tu perfil).';
    return null;
}

// READ
export async function listarReportes(db: SQLiteDatabase): Promise<Reporte[]> {
    const filas = await db.getAllAsync<FilaReporte>(
        'SELECT * FROM reportes ORDER BY resuelto ASC, id DESC'
    );
    return filas.map(aReporte);
}

// READ ONE (consulta parametrizada con getFirstAsync)
export async function obtenerReportePorId(
    db: SQLiteDatabase,
    id: number
): Promise<Reporte | null> {
    const fila = await db.getFirstAsync<FilaReporte>(
        'SELECT * FROM reportes WHERE id = ?',
        id
    );
    return fila ? aReporte(fila) : null;
}

// CREATE  (¡siempre con parámetros ?, nunca concatenando texto!)
export async function crearReporte(db: SQLiteDatabase, datos: NuevoReporte): Promise<number> {
    const error = validarReporte(datos);
    if (error) throw new Error(error);
    const resultado = await db.runAsync(
        'INSERT INTO reportes (titulo, categoria, barrio, creado_en) VALUES (?, ?, ?, ?)',
        datos.titulo.trim(),
        datos.categoria,
        datos.barrio.trim(),
        new Date().toISOString()
    );
    return resultado.lastInsertRowId;
}

// UPDATE
export async function cambiarEstado(db: SQLiteDatabase, id: number, resuelto: boolean): Promise<void> {
    await db.runAsync('UPDATE reportes SET resuelto = ? WHERE id = ?', resuelto ? 1 : 0, id);
}

// DELETE
export async function eliminarReporte(db: SQLiteDatabase, id: number): Promise<void> {
    await db.runAsync('DELETE FROM reportes WHERE id = ?', id);
}

export async function contarPendientes(db: SQLiteDatabase): Promise<number> {
    const fila = await db.getFirstAsync<{ total: number }>(
        'SELECT COUNT(*) AS total FROM reportes WHERE resuelto = 0'
    );
    return fila?.total ?? 0;
}