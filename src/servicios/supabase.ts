// Completa la clase URL en Android/iOS (supabase-js la usa para armar las peticiones)
import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Se leen del archivo .env (Expo solo expone las variables que empiezan con EXPO_PUBLIC_)
const URL_SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const CLAVE_PUBLICA = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

let cliente: SupabaseClient | null = null;

/** true si el .env tiene la URL y la clave pública. */
export function supabaseConfigurado(): boolean {
    return URL_SUPABASE.startsWith('https://') && CLAVE_PUBLICA.length > 0;
}

/**
 * Devuelve el cliente de Supabase (se crea una sola vez).
 * Usamos la clave PUBLICABLE: va dentro de la app y cualquiera puede verla,
 * por eso la seguridad real está en las políticas RLS de la tabla.
 * La clave secreta (service_role / secret) NUNCA va en la app.
 */
export function obtenerSupabase(): SupabaseClient {
    if (!supabaseConfigurado()) {
        throw new Error('Falta configurar Supabase: revisa el archivo .env');
    }
    if (!cliente) {
        cliente = createClient(URL_SUPABASE, CLAVE_PUBLICA, {
            // El inicio de sesión lo seguimos haciendo con SQLite (semana 8),
            // así que no guardamos sesión de Supabase.
            auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        });
    }
    return cliente;
}