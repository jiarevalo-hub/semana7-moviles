import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import {
  cerrarSesionToken,
  iniciarSesionUsuario,
  obtenerUsuarioPorToken,
  registrarUsuario,
  type Usuario,
} from '@/db/usuarios';
import type { DatosRegistro } from '@/seguridad/validacion';
import { borrarToken, guardarToken, leerToken } from '@/storage/sesion';

type ContextoSesion = {
  usuario: Usuario | null;
  cargando: boolean;
  iniciarSesion: (correo: string, contrasena: string) => Promise<void>;
  registrar: (datos: DatosRegistro) => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

const SesionContext = createContext<ContextoSesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    async function restaurarSesion() {
      try {
        const token = await leerToken();
        if (!token) return;
        const encontrado = await obtenerUsuarioPorToken(db, token);
        if (!activo) return;
        if (encontrado) {
          setUsuario(encontrado);
        } else {
          await borrarToken();
        }
      } catch {
        if (activo) setUsuario(null);
      } finally {
        if (activo) setCargando(false);
      }
    }

    restaurarSesion();
    return () => {
      activo = false;
    };
  }, [db]);

  const iniciarSesion = useCallback(
    async (correo: string, contrasena: string) => {
      const { usuario: u, token } = await iniciarSesionUsuario(db, correo, contrasena);
      await guardarToken(token);
      setUsuario(u);
    },
    [db]
  );

  const registrar = useCallback(
    async (datos: DatosRegistro) => {
      const { usuario: u, token } = await registrarUsuario(db, datos);
      await guardarToken(token);
      setUsuario(u);
    },
    [db]
  );

  const cerrarSesion = useCallback(async () => {
    const token = await leerToken();
    if (token) {
      await cerrarSesionToken(db, token);
    }
    await borrarToken();
    setUsuario(null);
  }, [db]);

  return (
    <SesionContext.Provider
      value={{ usuario, cargando, iniciarSesion, registrar, cerrarSesion }}
    >
      {children}
    </SesionContext.Provider>
  );
}

export function useSesion(): ContextoSesion {
  const contexto = useContext(SesionContext);
  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de <SesionProvider>.');
  }
  return contexto;
}
