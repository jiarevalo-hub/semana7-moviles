import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FotoYUbicacion } from '@/components/FotosYUbicacion';
import { ReporteItem } from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import {
  CATEGORIAS,
  cambiarEstado,
  contarPendientes,
  crearReporte,
  eliminarReporte,
  listarReportes,
  validarReporte,
  type Categoria,
  type Reporte,
} from '@/db/reportes';
import { borrarFoto, guardarFotoPermanente } from '@/nativo/camara';
import { notificarReporteGuardado } from '@/nativo/notoficaciones';
import type { Ubicacion } from '@/nativo/ubicacion';
import { obtenerPerfil } from '@/storage/perfil';
import { confirmar } from '@/utils/confirmar';

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const usuarioId = usuario?.id ?? null;

  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [pendientes, setPendientes] = useState(0);

  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [barrio, setBarrio] = useState('');
  const [barrioPerfil, setBarrioPerfil] = useState('');
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const ultimoBarrioPerfilRef = useRef('');

  const recargarReportes = useCallback(async () => {
    if (usuarioId === null) return 0;
    const [lista, totalPendientes] = await Promise.all([
      listarReportes(db, usuarioId),
      contarPendientes(db, usuarioId),
    ]);
    setReportes(lista);
    setPendientes(totalPendientes);
    return totalPendientes;
  }, [db, usuarioId]);

  useFocusEffect(
    useCallback(() => {
      if (usuarioId === null) return;
      let activo = true;

      async function cargarAlEnfocar(idActual: number) {
        const [lista, totalPendientes, perfil] = await Promise.all([
          listarReportes(db, idActual),
          contarPendientes(db, idActual),
          obtenerPerfil(idActual),
        ]);
        if (!activo) return;
        setReportes(lista);
        setPendientes(totalPendientes);
        setBarrioPerfil(perfil.barrio);
        setBarrio((actual) => {
          const anteriorPerfil = ultimoBarrioPerfilRef.current;
          if (actual.trim() === '' || actual === anteriorPerfil) {
            return perfil.barrio;
          }
          return actual;
        });
        ultimoBarrioPerfilRef.current = perfil.barrio;
      }

      cargarAlEnfocar(usuarioId);
      return () => {
        activo = false;
      };
    }, [db, usuarioId])
  );

  if (!usuario || usuarioId === null) return null;

  const manejarUbicacion = (u: Ubicacion | null) => {
    setUbicacion(u);
    if (error) setError(null);
    if (u?.barrio && barrio.trim() === '') {
      setBarrio(u.barrio);
    }
  };

  const manejarCrear = async () => {
    const datosBase = {
      titulo,
      categoria: (categoria ?? '') as Categoria,
      barrio,
      foto_uri: fotoUri,
      latitud: ubicacion?.latitud ?? null,
      longitud: ubicacion?.longitud ?? null,
    };
    const errorValidacion = validarReporte(datosBase);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      const fotoPermanente = fotoUri ? guardarFotoPermanente(fotoUri) : null;
      await crearReporte(db, usuarioId, {
        ...datosBase,
        foto_uri: fotoPermanente,
      });
      const tituloGuardado = titulo.trim();
      setTitulo('');
      setCategoria(null);
      setBarrio(barrioPerfil);
      setFotoUri(null);
      setUbicacion(null);
      const totalPendientes = await recargarReportes();
      void notificarReporteGuardado(tituloGuardado, totalPendientes);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el reporte.');
    } finally {
      setEnviando(false);
    }
  };

  const manejarCambiarEstado = async (id: number, resuelto: boolean) => {
    await cambiarEstado(db, id, resuelto, usuarioId);
    await recargarReportes();
  };

  const manejarEliminar = (id: number) => {
    const reporteAEliminar = reportes.find((r) => r.id === id);
    confirmar(
      'Eliminar reporte',
      '¿Seguro que deseas eliminar este reporte?',
      () => {
        void eliminarReporte(db, id, usuarioId).then(async () => {
          borrarFoto(reporteAEliminar?.foto_uri ?? null);
          await recargarReportes();
        });
      },
      'Eliminar'
    );
  };

  const encabezadoFormulario = (
    <View style={styles.encabezado}>
      <Text style={styles.saludo}>¡Hola, {usuario.nombre}!</Text>

      <View style={styles.formulario}>
        <Text style={styles.seccionTitulo}>Nuevo reporte</Text>

        <TextInput
          style={styles.input}
          placeholder="Describe el problema (mín. 5 caracteres)"
          placeholderTextColor={Colores.textoSuave}
          value={titulo}
          onChangeText={(texto) => {
            setTitulo(texto);
            if (error) setError(null);
          }}
        />

        <View style={styles.chips}>
          {CATEGORIAS.map((cat) => {
            const seleccionado = cat.valor === categoria;
            return (
              <Pressable
                key={cat.valor}
                onPress={() => {
                  setCategoria((actual) => (actual === cat.valor ? null : cat.valor));
                  if (error) setError(null);
                }}
                style={[styles.chip, seleccionado && styles.chipActivo]}
              >
                <Text style={styles.chipIcono}>{cat.icono}</Text>
                <Text style={[styles.chipTexto, seleccionado && styles.chipTextoActivo]}>
                  {cat.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Barrio (o guárdalo en Mi perfil)"
          placeholderTextColor={Colores.textoSuave}
          value={barrio}
          onChangeText={(texto) => {
            setBarrio(texto);
            if (error) setError(null);
          }}
        />

        <FotoYUbicacion
          fotoUri={fotoUri}
          onFoto={(uri) => {
            setFotoUri(uri);
            if (error) setError(null);
          }}
          ubicacion={ubicacion}
          onUbicacion={manejarUbicacion}
          onError={(mensaje) => setError(mensaje)}
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          onPress={manejarCrear}
          disabled={enviando}
          style={({ pressed }) => [
            styles.botonCrear,
            (pressed || enviando) && styles.botonDeshabilitado,
          ]}
        >
          <Text style={styles.botonCrearTexto}>
            {enviando ? 'Guardando...' : 'Agregar reporte'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.resumen}>
        <Text style={styles.resumenTitulo}>
          {reportes.length} {reportes.length === 1 ? 'reporte' : 'reportes'} · {pendientes}{' '}
          {pendientes === 1 ? 'pendiente' : 'pendientes'}
        </Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <FlatList
        data={reportes}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ReporteItem
            reporte={item}
            onPress={(id) =>
              router.push({ pathname: '/reporte/[id]', params: { id: String(id) } })
            }
            onCambiarEstado={manejarCambiarEstado}
            onEliminar={manejarEliminar}
          />
        )}
        ListHeaderComponent={encabezadoFormulario}
        ListEmptyComponent={
          <View style={styles.vacio}>
            <Text style={styles.vacioTexto}>
              Aún no tienes reportes registrados. Crea el primero arriba.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listaContenido}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
        keyboardShouldPersistTaps="handled"
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: Colores.fondo,
  },
  listaContenido: {
    padding: 16,
    paddingBottom: 32,
  },
  encabezado: {
    gap: 12,
    marginBottom: 12,
  },
  saludo: {
    fontSize: 16,
    fontWeight: '700',
    color: Colores.primario,
  },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 14,
    gap: 12,
  },
  seccionTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: Colores.texto,
  },
  input: {
    backgroundColor: Colores.fondo,
    borderWidth: 1,
    borderColor: Colores.borde,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colores.texto,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colores.borde,
    backgroundColor: Colores.fondo,
  },
  chipActivo: {
    backgroundColor: Colores.primario,
    borderColor: Colores.acento,
  },
  chipIcono: {
    fontSize: 15,
  },
  chipTexto: {
    fontSize: 13,
    fontWeight: '600',
    color: Colores.texto,
  },
  chipTextoActivo: {
    color: '#FFFFFF',
  },
  error: {
    fontSize: 13,
    color: Colores.error,
    fontWeight: '500',
  },
  botonCrear: {
    backgroundColor: Colores.primario,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  botonCrearTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  botonDeshabilitado: {
    opacity: 0.65,
  },
  resumen: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  resumenTitulo: {
    fontSize: 15,
    fontWeight: '700',
    color: Colores.texto,
  },
  separador: {
    height: 10,
  },
  vacio: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 20,
    alignItems: 'center',
  },
  vacioTexto: {
    fontSize: 14,
    color: Colores.textoSuave,
    textAlign: 'center',
  },
});
