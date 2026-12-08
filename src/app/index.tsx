import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ReporteItem } from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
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
import { obtenerPerfil } from '@/storage/perfil';

export default function ReportesScreen() {
  const db = useSQLiteContext();

  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [pendientes, setPendientes] = useState(0);

  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [barrio, setBarrio] = useState('');
  const [barrioPerfil, setBarrioPerfil] = useState('');
  const [nombrePerfil, setNombrePerfil] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const ultimoBarrioPerfilRef = useRef('');

  const recargarReportes = useCallback(async () => {
    const [lista, totalPendientes] = await Promise.all([
      listarReportes(db),
      contarPendientes(db),
    ]);
    setReportes(lista);
    setPendientes(totalPendientes);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargarAlEnfocar() {
        const [lista, totalPendientes, perfil] = await Promise.all([
          listarReportes(db),
          contarPendientes(db),
          obtenerPerfil(),
        ]);
        if (!activo) return;
        setReportes(lista);
        setPendientes(totalPendientes);
        setNombrePerfil(perfil.nombre);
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

      cargarAlEnfocar();
      return () => {
        activo = false;
      };
    }, [db])
  );

  const manejarCrear = async () => {
    const datos = {
      titulo,
      categoria: (categoria ?? '') as Categoria,
      barrio,
    };
    const errorValidacion = validarReporte(datos);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      await crearReporte(db, datos);
      setTitulo('');
      setCategoria(null);
      setBarrio(barrioPerfil);
      await recargarReportes();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el reporte.');
    } finally {
      setEnviando(false);
    }
  };

  const manejarCambiarEstado = async (id: number, resuelto: boolean) => {
    await cambiarEstado(db, id, resuelto);
    await recargarReportes();
  };

  const ejecutarEliminacion = async (id: number) => {
    await eliminarReporte(db, id);
    await recargarReportes();
  };

  const manejarEliminar = (id: number) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('¿Eliminar este reporte?')) {
        void ejecutarEliminacion(id);
      }
      return;
    }

    Alert.alert('Eliminar reporte', '¿Seguro que deseas eliminar este reporte?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => void ejecutarEliminacion(id),
      },
    ]);
  };

  const encabezadoFormulario = (
    <View style={styles.encabezado}>
      {nombrePerfil !== '' && (
        <Text style={styles.saludo}>¡Hola, {nombrePerfil}!</Text>
      )}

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
              Aún no hay reportes registrados. Crea el primero arriba.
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
