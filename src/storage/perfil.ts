import AsyncStorage from '@react-native-async-storage/async-storage';

// Desde la semana 8 cada usuario tiene sus propias preferencias.
// El nombre y el correo ahora vienen de la cuenta (tabla usuarios).
const clavePerfil = (usuarioId: number) => `@ecoreporte/perfil/${usuarioId}`;

export type Perfil = { barrio: string };

export const PERFIL_VACIO: Perfil = { barrio: '' };

export function validarPerfil(p: Perfil): string | null {
    if (p.barrio.trim().length < 3) return 'El barrio debe tener al menos 3 caracteres.';
    return null;
}

export async function guardarPerfil(usuarioId: number, perfil: Perfil): Promise<void> {
    await AsyncStorage.setItem(clavePerfil(usuarioId), JSON.stringify(perfil));
}

export async function obtenerPerfil(usuarioId: number): Promise<Perfil> {
    const texto = await AsyncStorage.getItem(clavePerfil(usuarioId));
    if (texto === null) return PERFIL_VACIO;
    try {
        return { ...PERFIL_VACIO, ...JSON.parse(texto) };
    } catch {
        return PERFIL_VACIO;
    }
}