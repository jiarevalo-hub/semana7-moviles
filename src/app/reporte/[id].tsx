import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import {
  CATEGORIAS,
  cambiarEstado,
  eliminarReporte,
  obtenerReportePorId,
  type Reporte,
} from '@/db/reportes';
import { borrarFoto } from '@/nativo/camara';
import { formatoCoordenadas } from '@/nativo/ubicacion';
import { confirmar } from '@/utils/confirmar';

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleString('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function DetalleReporteScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const usuarioId = usuario?.id ?? null;

  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const idTexto = Array.isArray(id) ? id[0] : id;
  const idNumerico = Number(idTexto);
  const idValido = Number.isInteger(idNumerico) && idNumerico > 0;

  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const cargarReporte = useCallback(async () => {
    if (!idValido || usuarioId === null) {
      setReporte(null);
      setCargando(false);
      return;
    }

    setCargando(true);
    try {
      const encontrado = await obtenerReportePorId(db, usuarioId, idNumerico);
      setReporte(encontrado);
    } finally {
      setCargando(false);
    }
  }, [db, idNumerico, idValido, usuarioId]);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargarAlEnfocar() {
        if (!idValido || usuarioId === null) {
          if (activo) {
            setReporte(null);
            setCargando(false);
          }
          return;
        }

        setCargando(true);
        try {
          const encontrado = await obtenerReportePorId(db, usuarioId, idNumerico);
          if (activo) setReporte(encontrado);
        } finally {
          if (activo) setCargando(false);
        }
      }

      cargarAlEnfocar();
      return () => {
        activo = false;
      };
    }, [db, idNumerico, idValido, usuarioId])
  );

  const volverAReportes = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const manejarCambiarEstado = async () => {
    if (!reporte || usuarioId === null || procesando) return;
    setProcesando(true);
    try {
      await cambiarEstado(db, usuarioId, reporte.id, !reporte.resuelto);
      await cargarReporte();
    } finally {
      setProcesando(false);
    }
  };

  const manejarEliminar = () => {
    if (!reporte || usuarioId === null || procesando) return;

    confirmar(
      'Eliminar reporte',
      '¿Seguro que deseas eliminar este reporte?',
      () => {
        setProcesando(true);
        const fotoUri = reporte.foto_uri;
        void eliminarReporte(db, usuarioId, reporte.id)
          .then(() => {
            borrarFoto(fotoUri);
            router.replace('/');
          })
          .finally(() => setProcesando(false));
      },
      'Eliminar'
    );
  };

  if (cargando) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator size="large" color={Colores.primario} />
      </View>
    );
  }

  if (!reporte) {
    return (
      <View style={styles.centrado}>
        <View style={styles.tarjetaVacia}>
          <Text style={styles.tituloNoEncontrado}>Reporte no encontrado</Text>
          <Text style={styles.textoSuave}>
            Es posible que este reporte haya sido eliminado o no pertenezca a tu cuenta.
          </Text>
          <Pressable onPress={volverAReportes} style={styles.botonPrimario}>
            <Text style={styles.botonPrimarioTexto}>Volver a reportes</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const categoria = CATEGORIAS.find((c) => c.valor === reporte.categoria);

  return (
    <ScrollView style={styles.contenedor} contentContainerStyle={styles.contenido}>
      <View style={styles.tarjeta}>
        <View style={styles.cabecera}>
          <View style={styles.iconoCaja}>
            <Text style={styles.icono}>{categoria?.icono ?? '📌'}</Text>
          </View>
          <View
            style={[
              styles.insigniaEstado,
              reporte.resuelto ? styles.insigniaResuelto : styles.insigniaPendiente,
            ]}
          >
            <Text
              style={[
                styles.insigniaTexto,
                reporte.resuelto ? styles.textoResuelto : styles.textoPendiente,
              ]}
            >
              {reporte.resuelto ? '✓ Resuelto' : '⏳ Pendiente'}
            </Text>
          </View>
        </View>

        <Text style={[styles.titulo, reporte.resuelto && styles.tituloTachado]}>
          {reporte.titulo}
        </Text>

        {reporte.foto_uri && (
          <Image
            source={{ uri: reporte.foto_uri }}
            style={styles.fotoGrande}
            accessibilityLabel={`Foto de ${reporte.titulo}`}
          />
        )}

        <View style={styles.divisor} />

        <View style={styles.detalles}>
          <View style={styles.filaDetalle}>
            <Text style={styles.etiqueta}>ID</Text>
            <Text style={styles.valor}>#{reporte.id}</Text>
          </View>

          <View style={styles.filaDetalle}>
            <Text style={styles.etiqueta}>Categoría</Text>
            <Text style={styles.valor}>
              {categoria ? `${categoria.icono} ${categoria.etiqueta}` : reporte.categoria}
            </Text>
          </View>

          <View style={styles.filaDetalle}>
            <Text style={styles.etiqueta}>Barrio</Text>
            <Text style={styles.valor}>{reporte.barrio}</Text>
          </View>

          {reporte.latitud != null && reporte.longitud != null && (
            <View style={styles.filaDetalle}>
              <Text style={styles.etiqueta}>Ubicación GPS</Text>
              <Text style={styles.valor}>
                📍 {formatoCoordenadas(reporte.latitud, reporte.longitud)}
              </Text>
            </View>
          )}

          <View style={styles.filaDetalle}>
            <Text style={styles.etiqueta}>Registrado el</Text>
            <Text style={styles.valor}>{formatearFecha(reporte.creado_en)}</Text>
          </View>
        </View>

        <View style={styles.acciones}>
          <Pressable
            onPress={manejarCambiarEstado}
            disabled={procesando}
            style={({ pressed }) => [
              styles.botonPrimario,
              reporte.resuelto && styles.botonSecundarioPrimario,
              (pressed || procesando) && styles.deshabilitado,
            ]}
          >
            <Text
              style={[
                styles.botonPrimarioTexto,
                reporte.resuelto && styles.botonSecundarioPrimarioTexto,
              ]}
            >
              {reporte.resuelto ? 'Marcar como pendiente' : 'Marcar como resuelto'}
            </Text>
          </Pressable>

          <Pressable
            onPress={manejarEliminar}
            disabled={procesando}
            style={({ pressed }) => [
              styles.botonEliminar,
              (pressed || procesando) && styles.deshabilitado,
            ]}
          >
            <Text style={styles.botonEliminarTexto}>Eliminar reporte</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: Colores.fondo,
  },
  contenido: {
    padding: 16,
  },
  centrado: {
    flex: 1,
    backgroundColor: Colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 18,
    gap: 16,
  },
  tarjetaVacia: {
    width: '100%',
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 20,
    gap: 12,
    alignItems: 'center',
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconoCaja: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: Colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icono: {
    fontSize: 28,
  },
  insigniaEstado: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  insigniaResuelto: {
    backgroundColor: '#F0FDF4',
    borderColor: Colores.exito,
  },
  insigniaPendiente: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.primario,
  },
  insigniaTexto: {
    fontSize: 13,
    fontWeight: '700',
  },
  textoResuelto: {
    color: Colores.exito,
  },
  textoPendiente: {
    color: Colores.primario,
  },
  titulo: {
    fontSize: 20,
    fontWeight: '700',
    color: Colores.texto,
  },
  tituloTachado: {
    textDecorationLine: 'line-through',
    color: Colores.textoSuave,
  },
  tituloNoEncontrado: {
    fontSize: 18,
    fontWeight: '700',
    color: Colores.texto,
  },
  textoSuave: {
    fontSize: 14,
    color: Colores.textoSuave,
    textAlign: 'center',
  },
  divisor: {
    height: 1,
    backgroundColor: Colores.borde,
  },
  fotoGrande: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: Colores.borde,
  },
  detalles: {
    gap: 12,
  },
  filaDetalle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  etiqueta: {
    fontSize: 14,
    color: Colores.textoSuave,
    fontWeight: '500',
  },
  valor: {
    fontSize: 14,
    color: Colores.texto,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  acciones: {
    gap: 10,
    marginTop: 4,
  },
  botonPrimario: {
    backgroundColor: Colores.primario,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  botonPrimarioTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  botonSecundarioPrimario: {
    backgroundColor: Colores.fondo,
    borderWidth: 1,
    borderColor: Colores.primario,
  },
  botonSecundarioPrimarioTexto: {
    color: Colores.primario,
  },
  botonEliminar: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colores.error,
    backgroundColor: '#FEF2F2',
    paddingVertical: 11,
    alignItems: 'center',
  },
  botonEliminarTexto: {
    color: Colores.error,
    fontSize: 14,
    fontWeight: '700',
  },
  deshabilitado: {
    opacity: 0.65,
  },
});
