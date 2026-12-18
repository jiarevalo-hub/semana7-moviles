import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MapaReportes } from '@/components/MapaReportes';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import { listarReportes, type Reporte } from '@/db/reportes';
import { listarReportesPublicos, mensajeDeError, type ReportePublico } from '@/servicios/reportesNube';

// Estados de la carga desde Supabase (igual idea que cualquier API)
type EstadoNube = { tipo: 'cargando' } | { tipo: 'listo' } | { tipo: 'error'; mensaje: string };

export default function MapaScreen() {
    const db = useSQLiteContext();
    const { usuario } = useSesion();
    const [mios, setMios] = useState<Reporte[]>([]);
    const [comunidad, setComunidad] = useState<ReportePublico[]>([]);
    const [estado, setEstado] = useState<EstadoNube>({ tipo: 'cargando' });

    const cargar = useCallback(async () => {
        // 1. Mis reportes (SQLite): funcionan siempre, aunque no haya internet
        const todos = await listarReportes(db, usuario!.id);
        const conUbicacion = todos.filter((r) => r.latitud != null && r.longitud != null);
        setMios(conUbicacion);

        // 2. Reportes de la comunidad (Supabase): pueden fallar
        setEstado({ tipo: 'cargando' });
        try {
            const publicos = await listarReportesPublicos();
            // Quitamos los que ya son míos para no dibujarlos dos veces
            const misIdsRemotos = new Set(todos.map((r) => r.remoto_id).filter((id) => id != null));
            setComunidad(publicos.filter((p) => !misIdsRemotos.has(p.id)));
            setEstado({ tipo: 'listo' });
        } catch (e) {
            setEstado({ tipo: 'error', mensaje: mensajeDeError(e) });
        }
    }, [db, usuario]);

    useFocusEffect(
        useCallback(() => {
            cargar();
        }, [cargar])
    );

    const barra = (
        <View style={styles.barra}>
            {estado.tipo === 'cargando' && <Text style={styles.textoBarra}>🌐 Cargando reportes de la comunidad…</Text>}
            {estado.tipo === 'listo' && (
                <Text style={styles.textoBarra}>🌐 {comunidad.length} reportes de la comunidad · {mios.length} tuyos</Text>
            )}
            {estado.tipo === 'error' && (
                <>
                    <Text style={[styles.textoBarra, { color: Colores.error, flex: 1 }]}>{estado.mensaje}</Text>
                    <Pressable onPress={cargar} style={styles.reintentar} accessibilityLabel="Reintentar comunidad">
                        <Text style={styles.textoReintentar}>Reintentar</Text>
                    </Pressable>
                </>
            )}
        </View>
    );

    if (mios.length === 0 && comunidad.length === 0) {
        return (
            <View style={{ flex: 1, backgroundColor: Colores.fondo }}>
                {barra}
                <View style={styles.vacio}>
                    <Text style={{ fontSize: 40 }}>🗺️</Text>
                    <Text style={styles.textoVacio}>Aún no hay reportes con ubicación. Usa el botón 📍 Ubicación al crear uno.</Text>
                </View>
            </View>
        );
    }
    return (
        <View style={{ flex: 1 }}>
            {barra}
            <MapaReportes reportes={mios} comunidad={comunidad} />
        </View>
    );
}

const styles = StyleSheet.create({
    barra: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        backgroundColor: Colores.tarjeta,
        borderBottomWidth: 1,
        borderColor: Colores.borde,
    },
    textoBarra: { color: Colores.texto, fontSize: 13, fontWeight: '600' },
    reintentar: { backgroundColor: Colores.primario, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
    textoReintentar: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
    vacio: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
    textoVacio: { textAlign: 'center', color: Colores.textoSuave },
});