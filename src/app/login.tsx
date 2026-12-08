import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { Campo } from '@/components/Campo';
import { estilosAuth } from '@/constants/estilosAuth';
import { useSesion } from '@/context/SesionContext';
import { ERROR_CREDENCIALES } from '@/db/usuarios';
import { validarLogin } from '@/seguridad/validacion';

const MAX_INTENTOS = 3;
const SEGUNDOS_BLOQUEO = 30;

export default function LoginScreen() {
  const { iniciarSesion } = useSesion();

  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [intentosFallidos, setIntentosFallidos] = useState(0);
  const [segundosBloqueo, setSegundosBloqueo] = useState(0);

  const bloqueado = segundosBloqueo > 0;

  useEffect(() => {
    if (segundosBloqueo <= 0) return;

    const temporizador = setInterval(() => {
      setSegundosBloqueo((actual) => {
        if (actual <= 1) {
          setIntentosFallidos(0);
          return 0;
        }
        return actual - 1;
      });
    }, 1000);

    return () => clearInterval(temporizador);
  }, [segundosBloqueo]);

  const manejarLogin = async () => {
    if (bloqueado || enviando) return;

    const errorValidacion = validarLogin(correo, contrasena);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      await iniciarSesion(correo, contrasena);
      setIntentosFallidos(0);
    } catch {
      const nuevosIntentos = intentosFallidos + 1;
      setIntentosFallidos(nuevosIntentos);

      if (nuevosIntentos >= MAX_INTENTOS) {
        setSegundosBloqueo(SEGUNDOS_BLOQUEO);
        setError(ERROR_CREDENCIALES);
      } else {
        const restantes = MAX_INTENTOS - nuevosIntentos;
        setError(
          `${ERROR_CREDENCIALES} Te ${restantes === 1 ? 'queda' : 'quedan'} ${restantes} ${restantes === 1 ? 'intento' : 'intentos'}.`
        );
      }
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
          <Text style={estilosAuth.logo}>🔐</Text>
          <Text style={estilosAuth.titulo}>EcoReporte Cuenca</Text>
          <Text style={estilosAuth.subtitulo}>
            Inicia sesión para ver y administrar tus reportes
          </Text>
        </View>

        <View style={estilosAuth.tarjeta}>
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
            editable={!bloqueado}
          />

          <Campo
            etiqueta="Contraseña"
            placeholder="Tu contraseña"
            value={contrasena}
            onChangeText={(texto) => {
              setContrasena(texto);
              if (error) setError(null);
            }}
            esContrasena
            autoCapitalize="none"
            autoCorrect={false}
            editable={!bloqueado}
          />

          {error && <Text style={estilosAuth.error}>{error}</Text>}

          {bloqueado && (
            <View style={estilosAuth.avisoBloqueo}>
              <Text style={estilosAuth.avisoBloqueoTexto}>
                Demasiados intentos fallidos. Intenta de nuevo en {segundosBloqueo}s.
              </Text>
            </View>
          )}

          <Pressable
            onPress={manejarLogin}
            disabled={enviando || bloqueado}
            style={({ pressed }) => [
              estilosAuth.boton,
              (pressed || enviando || bloqueado) && estilosAuth.botonDeshabilitado,
            ]}
          >
            <Text style={estilosAuth.botonTexto}>
              {bloqueado
                ? `Bloqueado (${segundosBloqueo}s)`
                : enviando
                  ? 'Verificando...'
                  : 'Iniciar sesión'}
            </Text>
          </Pressable>

          <View style={estilosAuth.pie}>
            <Text style={estilosAuth.pieTexto}>¿No tienes cuenta?</Text>
            <Link href="/registro" style={estilosAuth.enlace}>
              Regístrate
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
