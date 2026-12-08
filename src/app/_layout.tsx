import { Stack } from 'expo-router/stack';
import { SQLiteProvider } from 'expo-sqlite';
import { ActivityIndicator, View } from 'react-native';

import { Colores } from '@/constants/colores';
import { SesionProvider, useSesion } from '@/context/SesionContext';
import { migrarBaseDeDatos } from '@/db/database';

function NavegacionRaiz() {
  const { usuario, cargando } = useSesion();

  // Mientras revisamos el token guardado, no mostramos ninguna pantalla
  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colores.primario }}>
        <ActivityIndicator size="large" color={Colores.acento} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Rutas protegidas: solo con sesión iniciada */}
      <Stack.Protected guard={usuario !== null}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="reporte/[id]"
          options={{
            headerShown: true,
            title: 'Detalle del reporte',
            headerStyle: { backgroundColor: Colores.primario },
            headerTintColor: '#FFFFFF',
          }}
        />
      </Stack.Protected>

      {/* Rutas públicas: solo SIN sesión */}
      <Stack.Protected guard={usuario === null}>
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="ecoreporte.db" onInit={migrarBaseDeDatos}>
      <SesionProvider>
        <NavegacionRaiz />
      </SesionProvider>
    </SQLiteProvider>
  );
}