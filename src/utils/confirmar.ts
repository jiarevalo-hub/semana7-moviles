import { Alert, Platform } from 'react-native';

/**
 * Muestra un diálogo de confirmación compatible con móvil (Alert) y web (window.confirm).
 */
export function confirmar(
  titulo: string,
  mensaje: string,
  alConfirmar: () => void,
  textoConfirmar = 'Confirmar'
): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${titulo}\n\n${mensaje}`)) {
      alConfirmar();
    }
    return;
  }

  Alert.alert(titulo, mensaje, [
    { text: 'Cancelar', style: 'cancel' },
    { text: textoConfirmar, style: 'destructive', onPress: alConfirmar },
  ]);
}
