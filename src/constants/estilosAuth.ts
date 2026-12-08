import { StyleSheet } from 'react-native';

import { Colores } from '@/constants/colores';

export const estilosAuth = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: Colores.fondo,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 16,
  },
  encabezado: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  logo: {
    fontSize: 42,
  },
  titulo: {
    fontSize: 24,
    fontWeight: '700',
    color: Colores.primario,
    textAlign: 'center',
  },
  subtitulo: {
    fontSize: 14,
    color: Colores.textoSuave,
    textAlign: 'center',
  },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 18,
    gap: 14,
  },
  error: {
    fontSize: 13,
    color: Colores.error,
    fontWeight: '600',
  },
  avisoBloqueo: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: Colores.error,
    borderRadius: 10,
    padding: 12,
  },
  avisoBloqueoTexto: {
    fontSize: 13,
    color: Colores.error,
    fontWeight: '600',
    textAlign: 'center',
  },
  boton: {
    backgroundColor: Colores.primario,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  botonTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pie: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  pieTexto: {
    fontSize: 14,
    color: Colores.textoSuave,
  },
  enlace: {
    fontSize: 14,
    fontWeight: '700',
    color: Colores.primario,
  },
});
