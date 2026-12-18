import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { FotoYUbicacion } from '@/components/FotoYUbicacion';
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
  marcarPublicado,
  validarReporte,
  type Categoria,
  type Reporte,
} from '@/db/reportes';
import { borrarFoto, guardarFotoPermanente } from '@/nativo/camara';
import { notificarReporteGuardado } from '@/nativo/notificaciones';
import type { Ubicacion } from '@/nativo/ubicacion';
import { mensajeDeError, publicarReporte } from '@/servicios/reportesNube';
import { obtenerPerfil } from '@/storage/perfil';
import { confirmar } from '@/utils/confirmar';

export default function ReportesScreen() {
  const db = useSQLiteContext(); // conexión abierta por <SQLiteProvider>
  const { usuario } = useSesion();
  const usuarioId = usuario!.id; // esta pantalla es protegida: siempre hay usuario

  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [barrio, setBarrio] = useState('');
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [fotoUri, setFotoUri] = useState<string | null>(null); // semana 9
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null); // semana 9
  const [publicandoId, setPublicandoId] = useState<number | null>(null); // semana 10
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null); // semana 10

  const cargar = useCallback(async () => {
    setReportes(await listarReportes(db, usuarioId));
  }, [db, usuarioId]);

  // Cada vez que la pestaña recibe el foco: recargar lista y barrio del perfil
  useFocusEffect(
    useCallback(() => {
      cargar();
      obtenerPerfil(usuarioId).then((p) => {
        if (p.barrio) setBarrio((actual) => actual || p.barrio);
      });
    }, [cargar, usuarioId])
  );

  async function guardar() {
    const datos = {
      titulo,
      categoria: categoria as Categoria,
      barrio,
      latitud: ubicacion?.latitud ?? null,
      longitud: ubicacion?.longitud ?? null,
    };
    const error = validarReporte(datos);
    if (error) {
      setMensajeError(error);
      return;
    }
    // 1. Copiar la foto a una carpeta permanente  2. Guardar en SQLite  3. Notificar
    const fotoGuardada = fotoUri ? guardarFotoPermanente(fotoUri) : null;
    await crearReporte(db, usuarioId, { ...datos, fotoUri: fotoGuardada });
    const tituloGuardado = titulo.trim();
    setTitulo('');
    setCategoria(null);
    setFotoUri(null);
    setUbicacion(null);
    setMensajeError(null);
    await cargar();
    await notificarReporteGuardado(tituloGuardado, await contarPendientes(db, usuarioId));
  }

  async function alternar(r: Reporte) {
    await cambiarEstado(db, usuarioId, r.id, !r.resuelto);
    await cargar();
  }

  // Semana 10: subir el reporte a Supabase. Si falla, el reporte sigue en SQLite.
  async function publicar(r: Reporte) {
    setPublicandoId(r.id);
    setAviso(null);
    try {
      const remotoId = await publicarReporte(r);
      await marcarPublicado(db, usuarioId, r.id, remotoId);
      setAviso({ texto: `☁️ "${r.titulo}" ya está en el mapa de la comunidad.`, ok: true });
      await cargar();
    } catch (e) {
      setAviso({ texto: mensajeDeError(e), ok: false });
    } finally {
      setPublicandoId(null);
    }
  }

  function confirmarEliminar(r: Reporte) {
    confirmar(
      'Eliminar reporte',
      `¿Eliminar "${r.titulo}"?`,
      async () => {
        await eliminarReporte(db, usuarioId, r.id);
        borrarFoto(r.foto_uri); // también borramos el archivo de la foto
        await cargar();
      },
      'Eliminar'
    );
  }

  const pendientes = reportes.filter((r) => !r.resuelto).length;

  return (
    <FlatList
      style={styles.contenedor}
      data={reportes}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <ReporteItem
          reporte={item}
          onCambiarEstado={alternar}
          onEliminar={confirmarEliminar}
          onPublicar={publicar}
          publicando={publicandoId === item.id}
        />
      )}
      ListEmptyComponent={<Text style={styles.vacio}>Aún no hay reportes. ¡Crea el primero! 🌱</Text>}
      ListHeaderComponent={
        <>
          <View style={styles.formulario}>
            <TextInput
              style={styles.input}
              placeholder="¿Qué problema viste? (mín. 5 caracteres)"
              value={titulo}
              onChangeText={(t) => {
                setTitulo(t);
                setMensajeError(null);
              }}
            />

            <View style={styles.chips}>
              {CATEGORIAS.map((c) => (
                <Pressable
                  key={c.valor}
                  onPress={() => setCategoria(c.valor)}
                  style={[styles.chip, categoria === c.valor && styles.chipActivo]}
                >
                  <Text style={[styles.textoChip, categoria === c.valor && styles.textoChipActivo]}>
                    {c.icono} {c.etiqueta}
                  </Text>
                </Pressable>
              ))}
            </View>

            <TextInput style={styles.input} placeholder="Barrio" value={barrio} onChangeText={setBarrio} />

            <FotoYUbicacion
              fotoUri={fotoUri}
              onFoto={setFotoUri}
              ubicacion={ubicacion}
              onUbicacion={(u) => {
                setUbicacion(u);
                if (u?.barrio && !barrio) setBarrio(u.barrio); // el GPS sugiere el barrio
              }}
              onError={setMensajeError}
            />

            {mensajeError && <Text style={styles.error}>{mensajeError}</Text>}

            <Pressable style={styles.botonGuardar} onPress={guardar}>
              <Text style={styles.textoGuardar}>Guardar reporte</Text>
            </Pressable>
          </View>

          <Text style={styles.resumen}>
            {reportes.length} reportes · {pendientes} pendientes
          </Text>

          {aviso && (
            <Text style={[styles.aviso, { color: aviso.ok ? Colores.exito : Colores.error }]}>{aviso.texto}</Text>
          )}
        </>
      }
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
    />
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: Colores.borde,
  },
  input: {
    borderWidth: 1,
    borderColor: Colores.borde,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colores.texto,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colores.primario,
  },
  chipActivo: { backgroundColor: Colores.primario },
  textoChip: { color: Colores.primario, fontSize: 13 },
  textoChipActivo: { color: '#FFFFFF' },
  error: { color: Colores.error, fontSize: 13 },
  botonGuardar: {
    backgroundColor: Colores.acento,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  textoGuardar: { color: Colores.primario, fontWeight: '700', fontSize: 15 },
  resumen: { marginVertical: 12, color: Colores.textoSuave, fontWeight: '600' },
  aviso: { marginBottom: 10, fontSize: 13, fontWeight: '600' },
  vacio: { textAlign: 'center', color: Colores.textoSuave, marginTop: 24 },
});