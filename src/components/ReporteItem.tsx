import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import { CATEGORIAS, type Reporte } from '@/db/reportes';
import { formatoCoordenadas } from '@/nativo/ubicacion';

type Props = {
  reporte: Reporte;
  onCambiarEstado: (reporte: Reporte) => void;
  onEliminar: (reporte: Reporte) => void;
  onPublicar: (reporte: Reporte) => void; // semana 10
  publicando: boolean; // semana 10: true mientras se sube a Supabase
};

export function ReporteItem({ reporte, onCambiarEstado, onEliminar, onPublicar, publicando }: Props) {
  const categoria = CATEGORIAS.find((c) => c.valor === reporte.categoria);
  const fecha = new Date(reporte.creado_en).toLocaleDateString('es-EC');
  const tieneUbicacion = reporte.latitud != null && reporte.longitud != null;

  return (
    <View style={[styles.tarjeta, reporte.resuelto && styles.tarjetaResuelta]}>
      {reporte.foto_uri ? (
        <Image source={{ uri: reporte.foto_uri }} style={styles.miniatura} accessibilityLabel="Foto del reporte" />
      ) : (
        <Text style={styles.icono}>{categoria?.icono ?? '📌'}</Text>
      )}

      <View style={styles.info}>
        <Text style={[styles.titulo, reporte.resuelto && styles.tachado]}>{reporte.titulo}</Text>
        <Text style={styles.detalle}>
          {categoria?.etiqueta} · {reporte.barrio} · {fecha}
        </Text>
        {tieneUbicacion && (
          <Text style={styles.coordenadas}>📍 {formatoCoordenadas(reporte.latitud!, reporte.longitud!)}</Text>
        )}
        {reporte.remoto_id != null && <Text style={styles.nube}>☁️ Publicado en la comunidad</Text>}
      </View>

      <View style={styles.acciones}>
        {tieneUbicacion && reporte.remoto_id == null && (
          <Pressable
            onPress={() => onPublicar(reporte)}
            disabled={publicando}
            style={[styles.boton, { backgroundColor: Colores.primario }]}
            accessibilityLabel="Publicar en la comunidad"
          >
            {publicando ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.textoBoton}>☁️</Text>}
          </Pressable>
        )}
        <Pressable
          onPress={() => onCambiarEstado(reporte)}
          style={[styles.boton, { backgroundColor: reporte.resuelto ? Colores.textoSuave : Colores.exito }]}
          accessibilityLabel={reporte.resuelto ? 'Marcar como pendiente' : 'Marcar como resuelto'}
        >
          <Text style={styles.textoBoton}>{reporte.resuelto ? '↺' : '✓'}</Text>
        </Pressable>
        <Pressable
          onPress={() => onEliminar(reporte)}
          style={[styles.boton, { backgroundColor: Colores.error }]}
          accessibilityLabel="Eliminar reporte"
        >
          <Text style={styles.textoBoton}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colores.tarjeta,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colores.borde,
    gap: 10,
  },
  tarjetaResuelta: { opacity: 0.6 },
  icono: { fontSize: 26 },
  miniatura: { width: 52, height: 52, borderRadius: 8, backgroundColor: Colores.borde },
  coordenadas: { fontSize: 12, color: Colores.textoSuave, marginTop: 2 },
  nube: { fontSize: 12, color: Colores.primario, fontWeight: '600', marginTop: 2 },
  info: { flex: 1 },
  titulo: { fontSize: 16, fontWeight: '600', color: Colores.texto },
  tachado: { textDecorationLine: 'line-through' },
  detalle: { fontSize: 13, color: Colores.textoSuave, marginTop: 2 },
  acciones: { flexDirection: 'row', gap: 6 },
  boton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  textoBoton: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});