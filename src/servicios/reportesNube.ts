import type { Categoria, Reporte } from '@/db/reportes';
import { obtenerSupabase } from '@/servicios/supabase';

const TABLA = 'reportes_publicos';
const TIEMPO_LIMITE_MS = 8000;

// Así es una fila de la tabla reportes_publicos en Supabase
export type ReportePublico = {
    id: number;
    titulo: string;
    categoria: Categoria;
    barrio: string;
    latitud: number;
    longitud: number;
    resuelto: boolean;
    creado_en: string;
};

// El error que devuelve Supabase (tiene más campos, solo usamos estos)
type ErrorSupabase = { code?: string; message: string } | null;

/** Convierte un error técnico en un mensaje que entiende la persona usuaria. */
export function mensajeDeError(error: unknown): string {
    const e = error as { code?: string; message?: string; name?: string };
    const texto = (e?.message ?? '').toLowerCase();
    if (e?.name === 'AbortError' || texto.includes('abort')) return 'Supabase tardó demasiado. Intenta otra vez.';
    if (texto.includes('fetch') || texto.includes('network')) return 'Sin conexión a internet. El reporte sigue guardado en tu celular.';
    if (texto.includes('.env')) return e.message!;
    if (e?.code === '42501') return 'Supabase no dio permiso (revisa el GRANT y las políticas RLS).';
    if (e?.code === '23514') return 'Supabase rechazó los datos (no cumplen las reglas de la tabla).';
    if (e?.code === 'PGRST205' || e?.code === '42P01') return 'No existe la tabla reportes_publicos en Supabase.';
    return 'No se pudo conectar con Supabase. Intenta más tarde.';
}

// Supabase acepta una señal para cancelar la petición si tarda mucho
function senalConTiempoLimite(): { signal: AbortSignal; limpiar: () => void } {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), TIEMPO_LIMITE_MS);
    return { signal: control.signal, limpiar: () => clearTimeout(temporizador) };
}

function revisar<T>(data: T | null, error: ErrorSupabase): T {
    if (error) throw error;
    if (data === null) throw new Error('Supabase no devolvió datos');
    return data;
}

/** Publica un reporte local en la nube y devuelve el id que le dio Supabase. */
export async function publicarReporte(reporte: Reporte): Promise<number> {
    if (reporte.latitud == null || reporte.longitud == null) {
        throw new Error('Solo se publican reportes con ubicación 📍');
    }
    // Solo enviamos lo necesario: nada de foto, nombre ni correo (privacidad)
    const fila = {
        titulo: reporte.titulo,
        categoria: reporte.categoria,
        barrio: reporte.barrio,
        latitud: reporte.latitud,
        longitud: reporte.longitud,
    };
    const { signal, limpiar } = senalConTiempoLimite();
    try {
        const { data, error } = await obtenerSupabase()
            .from(TABLA)
            .insert(fila)
            .select('id')
            .abortSignal(signal)
            .single();
        return revisar(data, error).id as number;
    } finally {
        limpiar();
    }
}

/** Trae los últimos reportes publicados por toda la comunidad. */
export async function listarReportesPublicos(limite = 100): Promise<ReportePublico[]> {
    const { signal, limpiar } = senalConTiempoLimite();
    try {
        const { data, error } = await obtenerSupabase()
            .from(TABLA)
            .select('id, titulo, categoria, barrio, latitud, longitud, resuelto, creado_en')
            .order('creado_en', { ascending: false })
            .limit(limite)
            .abortSignal(signal);
        return revisar(data, error) as ReportePublico[];
    } finally {
        limpiar();
    }
}