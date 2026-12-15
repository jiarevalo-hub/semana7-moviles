import { isRunningInExpoGo } from 'expo';
import {
    AndroidImportance,
    getPermissionsAsync,
    requestPermissionsAsync,
    scheduleNotificationAsync,
    setNotificationChannelAsync,
    setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

const disponible = Platform.OS !== 'web'; // en el navegador no hay notificaciones locales

/** Se llama una vez al abrir la app (en _layout.tsx). */
export async function configurarNotificaciones(): Promise<void> {
    if (!disponible) return;

    // Qué hacer si llega una notificación con la app abierta: mostrarla igual
    setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
        }),
    });

    // Android necesita un canal para mostrar notificaciones (omitido en Expo Go por bug nativo de SDK 53+)
    if (Platform.OS === 'android' && !isRunningInExpoGo()) {
        try {
            await setNotificationChannelAsync('reportes', {
                name: 'Reportes',
                importance: AndroidImportance.DEFAULT,
            });
        } catch {
            // Si el dispositivo no permite crear el canal, la app sigue funcionando
        }
    }
}

/** Pide permiso (Android 13+ e iOS lo exigen). Devuelve true si se concedió. */
export async function pedirPermisoNotificaciones(): Promise<boolean> {
    if (!disponible) return false;
    const actual = await getPermissionsAsync();
    if (actual.granted) return true;
    const nuevo = await requestPermissionsAsync();
    return nuevo.granted;
}

/** Notificación local inmediata al guardar un reporte. */
export async function notificarReporteGuardado(titulo: string, pendientes: number): Promise<void> {
    try {
        if (!(await pedirPermisoNotificaciones())) return; // sin permiso: la app sigue funcionando
        await scheduleNotificationAsync({
            content: {
                title: 'Reporte guardado 🌱',
                body: `"${titulo}". Tienes ${pendientes} ${pendientes === 1 ? 'reporte pendiente' : 'reportes pendientes'}.`,
            },
            trigger: null, // null = mostrar ahora
        });
    } catch (error) {
        console.warn('No se pudo mostrar la notificación local:', error);
    }
}