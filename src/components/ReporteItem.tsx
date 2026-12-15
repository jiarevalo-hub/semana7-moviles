import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import { CATEGORIAS, type Reporte } from '@/db/reportes';
import { formatoCoordenadas } from '@/nativo/ubicacion';

type Props = {
  reporte: Reporte;
  onPress?: (id: number) => void;
  onCambiarEstado: (id: number, resuelto: boolean) => void;
  onEliminar: (id: number) => void;
};

export function ReporteItem({ reporte, onPress, onCambiarEstado, onEliminar }: Props) {
  const categoria = CATEGORIAS.find((c) => c.valor === reporte.categoria);

  return (
    <View style={[styles.tarjeta, reporte.resuelto && styles.tarjetaResuelta]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver detalle de ${reporte.titulo}`}
        onPress={() => onPress?.(reporte.id)}
        style={({ pressed }) => [styles.areaDetalle, pressed && styles.botonPresionado]}
      >
        {reporte.foto_uri ? (
          <Image
            source={{ uri: reporte.foto_uri }}
            style={styles.miniatura}
            accessibilityLabel={`Foto de ${reporte.titulo}`}
          />
        ) : (
          <View style={styles.iconoContenedor}>
            <Text style={styles.icono}>{categoria?.icono ?? '📌'}</Text>
          </View>
        )}

        <View style={styles.contenido}>
          <Text style={[styles.titulo, reporte.resuelto && styles.tituloResuelto]}>
            {reporte.titulo}
          </Text>
          <Text style={styles.meta}>
            {categoria?.etiqueta ?? reporte.categoria} · {reporte.barrio}
          </Text>
          {reporte.latitud != null && reporte.longitud != null && (
            <Text style={styles.coordenadas}>
              📍 {formatoCoordenadas(reporte.latitud, reporte.longitud)}
            </Text>
          )}
        </View>
      </Pressable>

      <View style={styles.acciones}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            reporte.resuelto ? 'Marcar como pendiente' : 'Marcar como resuelto'
          }
          onPress={() => onCambiarEstado(reporte.id, !reporte.resuelto)}
          style={({ pressed }) => [
            styles.boton,
            reporte.resuelto ? styles.botonResueltoActivo : styles.botonResuelto,
            pressed && styles.botonPresionado,
          ]}
        >
          <Text
            style={[
              styles.botonTexto,
              reporte.resuelto ? styles.textoBlanco : styles.textoExito,
            ]}
          >
            ✓
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar reporte"
          onPress={() => onEliminar(reporte.id)}
          style={({ pressed }) => [
            styles.boton,
            styles.botonEliminar,
            pressed && styles.botonPresionado,
          ]}
        >
          <Text style={[styles.botonTexto, styles.textoError]}>✕</Text>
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
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 12,
    gap: 12,
  },
  tarjetaResuelta: {
    opacity: 0.72,
  },
  areaDetalle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconoContenedor: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: Colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniatura: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: Colores.borde,
  },
  icono: {
    fontSize: 22,
  },
  contenido: {
    flex: 1,
    gap: 4,
  },
  titulo: {
    fontSize: 15,
    fontWeight: '600',
    color: Colores.texto,
  },
  tituloResuelto: {
    textDecorationLine: 'line-through',
    color: Colores.textoSuave,
  },
  meta: {
    fontSize: 13,
    color: Colores.textoSuave,
  },
  coordenadas: {
    fontSize: 12,
    color: Colores.primario,
  },
  acciones: {
    flexDirection: 'row',
    gap: 8,
  },
  boton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  botonResuelto: {
    backgroundColor: '#F0FDF4',
    borderColor: Colores.exito,
  },
  botonResueltoActivo: {
    backgroundColor: Colores.exito,
    borderColor: Colores.exito,
  },
  botonEliminar: {
    backgroundColor: '#FEF2F2',
    borderColor: Colores.error,
  },
  botonPresionado: {
    opacity: 0.7,
  },
  botonTexto: {
    fontSize: 16,
    fontWeight: '700',
  },
  textoExito: {
    color: Colores.exito,
  },
  textoError: {
    color: Colores.error,
  },
  textoBlanco: {
    color: '#FFFFFF',
  },
});
