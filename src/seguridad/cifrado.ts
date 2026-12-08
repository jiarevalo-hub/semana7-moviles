import * as Crypto from 'expo-crypto';

// Cuántas veces se repite el hash. Más vueltas = más lento para un atacante.
export const ITERACIONES = 1000;

const aHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Sal: 16 bytes aleatorios, distinta para cada usuario. */
export function generarSal(): string {
    return aHex(Crypto.getRandomBytes(16));
}

/** Token de sesión: 32 bytes aleatorios (imposible de adivinar). */
export function generarToken(): string {
    return aHex(Crypto.getRandomBytes(32));
}

/**
 * Hash de la contraseña con sal y estiramiento (SHA-256 repetido).
 * La contraseña NUNCA se guarda: solo este resultado.
 * Nota: en un servidor real se usa bcrypt o Argon2.
 */
export async function hashContrasena(contrasena: string, sal: string, iteraciones = ITERACIONES): Promise<string> {
    let hash = sal + contrasena;
    for (let i = 0; i < iteraciones; i++) {
        hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, sal + hash);
    }
    return hash;
}

/** Compara dos textos tardando lo mismo aunque difieran al inicio (evita ataques de tiempo). */
export function compararSeguro(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diferencia = 0;
    for (let i = 0; i < a.length; i++) diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diferencia === 0;
}