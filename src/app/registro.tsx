import { Link } from 'expo-router';
import { useState } from 'react';
import {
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
import { estilosAuth } from '@/constants/estilosAuth';
import { useSesion } from '@/context/SesionContext';
import { REGLAS_CONTRASENA, validarRegistro } from '@/seguridad/validacion';

export default function RegistroScreen() {
  const { registrar } = useSesion();

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const coinciden = confirmacion.length > 0 && contrasena === confirmacion;
  const noCoinciden = confirmacion.length > 0 && contrasena !== confirmacion;

  const manejarRegistro = async () => {
    const datos = { nombre, correo, contrasena, confirmacion };
    const errorValidacion = validarRegistro(datos);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      await registrar(datos);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear la cuenta.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={estilosAuth.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={estilosAuth.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={estilosAuth.encabezado}>
          <Text style={estilosAuth.logo}>🌱</Text>
          <Text style={estilosAuth.titulo}>Crear cuenta</Text>
          <Text style={estilosAuth.subtitulo}>
            Regístrate en EcoReporte Cuenca para gestionar tus reportes
          </Text>
        </View>

        <View style={estilosAuth.tarjeta}>
          <Campo
            etiqueta="Nombre completo"
            placeholder="Ej. Ana Torres"
            value={nombre}
            onChangeText={(texto) => {
              setNombre(texto);
              if (error) setError(null);
            }}
            autoCapitalize="words"
            autoComplete="name"
          />

          <Campo
            etiqueta="Correo electrónico"
            placeholder="ejemplo@correo.com"
            value={correo}
            onChangeText={(texto) => {
              setCorreo(texto);
              if (error) setError(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
          />

          <Campo
            etiqueta="Contraseña"
            placeholder="Mínimo 8 caracteres"
            value={contrasena}
            onChangeText={(texto) => {
              setContrasena(texto);
              if (error) setError(null);
            }}
            esContrasena
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.reglasCaja}>
            <Text style={styles.reglasTitulo}>Requisitos de contraseña:</Text>
            {REGLAS_CONTRASENA.map((regla) => {
              const ok = regla.cumple(contrasena);
              return (
                <Text
                  key={regla.texto}
                  style={[styles.reglaTexto, ok ? styles.reglaCumplida : styles.reglaPendiente]}
                >
                  {ok ? '✓' : '○'} {regla.texto}
                </Text>
              );
            })}
          </View>

          <Campo
            etiqueta="Confirmar contraseña"
            placeholder="Repite tu contraseña"
            value={confirmacion}
            onChangeText={(texto) => {
              setConfirmacion(texto);
              if (error) setError(null);
            }}
            esContrasena
            autoCapitalize="none"
            autoCorrect={false}
          />

          {coinciden && (
            <Text style={styles.coincide}>✓ Las contraseñas coinciden.</Text>
          )}
          {noCoinciden && (
            <Text style={estilosAuth.error}>✕ Las contraseñas no coinciden.</Text>
          )}

          {error && <Text style={estilosAuth.error}>{error}</Text>}

          <Pressable
            onPress={manejarRegistro}
            disabled={enviando}
            style={({ pressed }) => [
              estilosAuth.boton,
              (pressed || enviando) && estilosAuth.botonDeshabilitado,
            ]}
          >
            <Text style={estilosAuth.botonTexto}>
              {enviando ? 'Creando cuenta...' : 'Registrarme'}
            </Text>
          </Pressable>

          <View style={estilosAuth.pie}>
            <Text style={estilosAuth.pieTexto}>¿Ya tienes cuenta?</Text>
            <Link href="/login" style={estilosAuth.enlace}>
              Inicia sesión
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  reglasCaja: {
    backgroundColor: Colores.fondo,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  reglasTitulo: {
    fontSize: 12,
    fontWeight: '700',
    color: Colores.texto,
    marginBottom: 2,
  },
  reglaTexto: {
    fontSize: 13,
    fontWeight: '500',
  },
  reglaCumplida: {
    color: Colores.exito,
  },
  reglaPendiente: {
    color: Colores.textoSuave,
  },
  coincide: {
    fontSize: 13,
    color: Colores.exito,
    fontWeight: '600',
  },
});
