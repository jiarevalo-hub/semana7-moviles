import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Campo } from '@/components/Campo';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import {
  guardarPerfil,
  obtenerPerfil,
  PERFIL_VACIO,
  validarPerfil,
  type Perfil,
} from '@/storage/perfil';
import { confirmar } from '@/utils/confirmar';

export default function PerfilScreen() {
  const { usuario, cerrarSesion } = useSesion();
  const usuarioId = usuario?.id ?? null;

  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      if (usuarioId === null) {
        setCargando(false);
        return;
      }
      try {
        const datos = await obtenerPerfil(usuarioId);
        if (activo) setPerfil(datos);
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargar();
    return () => {
      activo = false;
    };
  }, [usuarioId]);

  if (!usuario || usuarioId === null) return null;

  const manejarGuardar = async () => {
    const errorValidacion = validarPerfil(perfil);
    if (errorValidacion) {
      setError(errorValidacion);
      setMensaje(null);
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      const perfilLimpio: Perfil = { barrio: perfil.barrio.trim() };
      await guardarPerfil(usuarioId, perfilLimpio);
      setPerfil(perfilLimpio);
      setMensaje('Barrio guardado en el teléfono.');
    } catch {
      setError('No se pudo guardar el barrio. Inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const manejarCerrarSesion = () => {
    confirmar(
      'Cerrar sesión',
      '¿Seguro que deseas cerrar tu sesión en este dispositivo?',
      () => void cerrarSesion(),
      'Cerrar sesión'
    );
  };

  if (cargando) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator size="large" color={Colores.primario} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.tarjeta}>
          <View style={styles.saludo}>
            <Text style={styles.saludoTexto}>¡Hola, {usuario.nombre}! 👋</Text>
            <Text style={styles.correoTexto}>{usuario.correo}</Text>
          </View>

          <Text style={styles.titulo}>Mi barrio predeterminado</Text>
          <Text style={styles.subtitulo}>
            Se completará automáticamente cada vez que registres un nuevo reporte.
          </Text>

          <Campo
            etiqueta="Barrio"
            placeholder="Ej. San Roque"
            value={perfil.barrio}
            onChangeText={(barrio) => {
              setPerfil({ barrio });
              if (error) setError(null);
              if (mensaje) setMensaje(null);
            }}
          />

          {error && <Text style={styles.error}>{error}</Text>}
          {mensaje && <Text style={styles.exito}>{mensaje}</Text>}

          <Pressable
            onPress={manejarGuardar}
            disabled={guardando}
            style={({ pressed }) => [
              styles.botonPrimario,
              (pressed || guardando) && styles.botonDeshabilitado,
            ]}
          >
            <Text style={styles.botonPrimarioTexto}>
              {guardando ? 'Guardando...' : 'Guardar barrio'}
            </Text>
          </Pressable>

          <View style={styles.divisor} />

          <Pressable
            onPress={manejarCerrarSesion}
            disabled={guardando}
            style={({ pressed }) => [
              styles.botonCerrarSesion,
              (pressed || guardando) && styles.botonDeshabilitado,
            ]}
          >
            <Text style={styles.botonCerrarSesionTexto}>Cerrar sesión</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: Colores.fondo,
  },
  centrado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colores.fondo,
  },
  scroll: {
    padding: 16,
  },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 16,
    gap: 14,
  },
  saludo: {
    backgroundColor: Colores.primario,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 2,
  },
  saludoTexto: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  correoTexto: {
    color: Colores.acento,
    fontSize: 13,
    fontWeight: '500',
  },
  titulo: {
    fontSize: 17,
    fontWeight: '700',
    color: Colores.texto,
  },
  subtitulo: {
    fontSize: 13,
    color: Colores.textoSuave,
    lineHeight: 18,
  },
  error: {
    fontSize: 13,
    color: Colores.error,
    fontWeight: '600',
  },
  exito: {
    fontSize: 13,
    color: Colores.exito,
    fontWeight: '600',
  },
  botonPrimario: {
    backgroundColor: Colores.primario,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  botonPrimarioTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  divisor: {
    height: 1,
    backgroundColor: Colores.borde,
    marginVertical: 2,
  },
  botonCerrarSesion: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colores.error,
    backgroundColor: '#FEF2F2',
    paddingVertical: 11,
    alignItems: 'center',
  },
  botonCerrarSesionTexto: {
    color: Colores.error,
    fontSize: 14,
    fontWeight: '700',
  },
  botonDeshabilitado: {
    opacity: 0.65,
  },
});
