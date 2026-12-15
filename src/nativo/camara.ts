import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type ResultadoFoto = { uri: string } | { error: string } | null; // null = el usuario canceló

const OPCIONES: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true, // recortar antes de usar
    aspect: [4, 3],
    quality: 0.6, // foto más liviana: menos espacio en el teléfono
};

/** Abre la cámara. Pide permiso la primera vez. */
export async function tomarFoto(): Promise<ResultadoFoto> {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) return { error: 'Sin permiso de cámara. Actívalo en Ajustes > Aplicaciones.' };
    const resultado = await ImagePicker.launchCameraAsync(OPCIONES);
    if (resultado.canceled) return null;
    return { uri: resultado.assets[0].uri };
}

/** Abre la galería del teléfono. */
export async function elegirDeGaleria(): Promise<ResultadoFoto> {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) return { error: 'Sin permiso para la galería.' };
    const resultado = await ImagePicker.launchImageLibraryAsync(OPCIONES);
    if (resultado.canceled) return null;
    return { uri: resultado.assets[0].uri };
}

/**
 * La foto que entrega la cámara está en una carpeta temporal (caché) que el sistema puede borrar.
 * La copiamos a la carpeta de documentos de la app para que dure.
 */
export function guardarFotoPermanente(uriTemporal: string): string {
    if (Platform.OS === 'web') return uriTemporal; // en el navegador no hay sistema de archivos
    const carpeta = new Directory(Paths.document, 'fotos');
    if (!carpeta.exists) carpeta.create();
    const destino = new File(carpeta, `reporte_${Date.now()}.jpg`);
    new File(uriTemporal).copy(destino);
    return destino.uri;
}

/** Borra la foto del teléfono cuando se elimina el reporte. */
export function borrarFoto(uri: string | null): void {
    if (!uri || Platform.OS === 'web') return;
    const archivo = new File(uri);
    if (archivo.exists) archivo.delete();
}