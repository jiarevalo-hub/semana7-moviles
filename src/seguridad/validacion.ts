export type DatosRegistro = {
    nombre: string;
    correo: string;
    contrasena: string;
    confirmacion: string;
};

export const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reglas de una contraseña aceptable. Se muestran en vivo en el registro. */
export const REGLAS_CONTRASENA: { texto: string; cumple: (c: string) => boolean }[] = [
    { texto: 'Al menos 8 caracteres', cumple: (c) => c.length >= 8 },
    { texto: 'Una letra', cumple: (c) => /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(c) },
    { texto: 'Un número', cumple: (c) => /\d/.test(c) },
];

export const normalizarCorreo = (correo: string) => correo.trim().toLowerCase();

/** Devuelve el primer error encontrado o null si todo es válido. */
export function validarRegistro(d: DatosRegistro): string | null {
    if (d.nombre.trim().length < 3) return 'El nombre debe tener al menos 3 caracteres.';
    if (!REGEX_CORREO.test(normalizarCorreo(d.correo))) return 'El correo no tiene un formato válido.';
    const falla = REGLAS_CONTRASENA.find((r) => !r.cumple(d.contrasena));
    if (falla) return `La contraseña necesita: ${falla.texto.toLowerCase()}.`;
    if (d.contrasena !== d.confirmacion) return 'Las contraseñas no coinciden.';
    return null;
}

export function validarLogin(correo: string, contrasena: string): string | null {
    if (!REGEX_CORREO.test(normalizarCorreo(correo))) return 'Escribe un correo válido.';
    if (contrasena.length === 0) return 'Escribe tu contraseña.';
    return null;
}