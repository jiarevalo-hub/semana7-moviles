import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colores } from '@/constants/colores';
import {
  borrarPerfil,
  guardarPerfil,
  obtenerPerfil,
  PERFIL_VACIO,
  validarPerfil,
  type Perfil,
} from '@/storage/perfil';

export default function PerfilScreen() {
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [nombreGuardado, setNombreGuardado] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        const datos = await obtenerPerfil();
        if (activo) {
          setPerfil(datos);
          setNombreGuardado(datos.nombre);
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargar();
    return () => {
      activo = false;
    };
  }, []);

  const actualizarCampo = (campo: keyof Perfil, valor: string) => {
    setPerfil((anterior) => ({ ...anterior, [campo]: valor }));
    setError(null);
    setMensaje(null);
  };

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
      const perfilLimpio: Perfil = {
        nombre: perfil.nombre.trim(),
        barrio: perfil.barrio.trim(),
        correo: perfil.correo.trim(),
      };
      await guardarPerfil(perfilLimpio);
      setPerfil(perfilLimpio);
      setNombreGuardado(perfilLimpio.nombre);
      setMensaje('Perfil guardado en el teléfono');
    } catch {
      setError('No se pudo guardar el perfil. Inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const manejarBorrar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await borrarPerfil();
      setPerfil(PERFIL_VACIO);
      setNombreGuardado('');
      setMensaje('Perfil borrado.');
    } catch {
      setError('No se pudo borrar el perfil.');
    } finally {
      setGuardando(false);
    }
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
          {nombreGuardado !== '' && (
            <View style={styles.saludo}>
              <Text style={styles.saludoTexto}>¡Hola, {nombreGuardado}! 👋</Text>
            </View>
          )}

          <Text style={styles.titulo}>Tus datos</Text>
          <Text style={styles.subtitulo}>
            El barrio guardado se completará automáticamente al crear un nuevo reporte.
          </Text>

          <View style={styles.campo}>
            <Text style={styles.etiqueta}>Nombre *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Ana Torres"
              placeholderTextColor={Colores.textoSuave}
              value={perfil.nombre}
              onChangeText={(texto) => actualizarCampo('nombre', texto)}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.campo}>
            <Text style={styles.etiqueta}>Barrio</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. San Roque"
              placeholderTextColor={Colores.textoSuave}
              value={perfil.barrio}
              onChangeText={(texto) => actualizarCampo('barrio', texto)}
            />
          </View>

          <View style={styles.campo}>
            <Text style={styles.etiqueta}>Correo (opcional)</Text>
            <TextInput
              style={styles.input}
              placeholder="ejemplo@correo.com"
              placeholderTextColor={Colores.textoSuave}
              value={perfil.correo}
              onChangeText={(texto) => actualizarCampo('correo', texto)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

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
              {guardando ? 'Guardando...' : 'Guardar perfil'}
            </Text>
          </Pressable>

          <Pressable
            onPress={manejarBorrar}
            disabled={guardando}
            style={({ pressed }) => [
              styles.botonSecundario,
              (pressed || guardando) && styles.botonDeshabilitado,
            ]}
          >
            <Text style={styles.botonSecundarioTexto}>Borrar perfil</Text>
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
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  saludoTexto: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  titulo: {
    fontSize: 20,
    fontWeight: '700',
    color: Colores.texto,
  },
  subtitulo: {
    fontSize: 13,
    color: Colores.textoSuave,
    lineHeight: 18,
  },
  campo: {
    gap: 6,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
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
  error: {
    fontSize: 13,
    color: Colores.error,
    fontWeight: '500',
  },
  exito: {
    fontSize: 13,
    color: Colores.exito,
    fontWeight: '500',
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
  botonSecundario: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colores.borde,
    paddingVertical: 10,
    alignItems: 'center',
  },
  botonSecundarioTexto: {
    color: Colores.error,
    fontSize: 14,
    fontWeight: '600',
  },
  botonDeshabilitado: {
    opacity: 0.65,
  },
});
