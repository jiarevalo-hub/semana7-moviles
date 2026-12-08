import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { Colores } from '@/constants/colores';

type Props = TextInputProps & {
  etiqueta: string;
  esContrasena?: boolean;
};

export function Campo({ etiqueta, esContrasena = false, style, ...rest }: Props) {
  const [mostrar, setMostrar] = useState(false);

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.filaInput}>
        <TextInput
          placeholderTextColor={Colores.textoSuave}
          secureTextEntry={esContrasena && !mostrar}
          style={[styles.input, esContrasena && styles.inputConBoton, style]}
          {...rest}
        />
        {esContrasena && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setMostrar((anterior) => !anterior)}
            style={({ pressed }) => [styles.botonToggle, pressed && styles.presionado]}
          >
            <Text style={styles.textoToggle}>{mostrar ? 'Ocultar' : 'Mostrar'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: 6,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: Colores.texto,
  },
  filaInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colores.fondo,
    borderWidth: 1,
    borderColor: Colores.borde,
    borderRadius: 10,
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: Colores.texto,
  },
  inputConBoton: {
    paddingRight: 8,
  },
  botonToggle: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  presionado: {
    opacity: 0.6,
  },
  textoToggle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colores.primario,
  },
});
