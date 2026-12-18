import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { Colores } from '@/constants/colores';
import type { Reporte } from '@/db/reportes';
import type { ReportePublico } from '@/servicios/reportesNube';

// Centro de Cuenca: región inicial del mapa
export const REGION_CUENCA = { latitude: -2.9001, longitude: -79.0059, latitudeDelta: 0.06, longitudeDelta: 0.06 };

type Props = { reportes: Reporte[]; comunidad: ReportePublico[] };

/**
 * Versión para el celular (Android e iOS).
 * En el navegador se usa MapaReportes.web.tsx: Expo elige el archivo según la plataforma.
 */
export function MapaReportes({ reportes, comunidad }: Props) {
    return (
        <View style={{ flex: 1 }}>
            <MapView style={StyleSheet.absoluteFill} initialRegion={REGION_CUENCA} showsUserLocation>
                {/* Mis reportes (SQLite): rojo pendiente, verde resuelto */}
                {reportes.map((r) => (
                    <Marker
                        key={`mio-${r.id}`}
                        coordinate={{ latitude: r.latitud!, longitude: r.longitud! }}
                        pinColor={r.resuelto ? 'green' : 'red'}
                        title={r.titulo}
                        description={`${r.barrio} · tuyo${r.remoto_id != null ? ' · ☁️ publicado' : ''}`}
                    />
                ))}
                {/* Reportes de la comunidad (Supabase): azul */}
                {comunidad.map((p) => (
                    <Marker
                        key={`nube-${p.id}`}
                        coordinate={{ latitude: p.latitud, longitude: p.longitud }}
                        pinColor="blue"
                        title={p.titulo}
                        description={`${p.barrio} · comunidad`}
                    />
                ))}
            </MapView>

            <View style={styles.leyenda}>
                <Text style={styles.textoLeyenda}>🔴 Pendiente   🟢 Resuelto   🔵 Comunidad</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    leyenda: {
        position: 'absolute',
        bottom: 16,
        alignSelf: 'center',
        backgroundColor: Colores.primario,
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    textoLeyenda: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
});