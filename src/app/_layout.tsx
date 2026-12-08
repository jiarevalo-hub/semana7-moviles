import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { SQLiteProvider } from 'expo-sqlite';
import { Pressable, Text } from 'react-native';

import { Colores } from '@/constants/colores';
import { migrarBaseDeDatos } from '@/db/database';

export default function RootLayout() {
  return (
    // Abre (o crea) el archivo ecoreporte.db y ejecuta la migración antes de mostrar las pantallas
    <SQLiteProvider databaseName="ecoreporte.db" onInit={migrarBaseDeDatos}>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: Colores.primario },
          headerTintColor: '#FFFFFF',
          tabBarActiveTintColor: Colores.primario,
          tabBarInactiveTintColor: Colores.textoSuave,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Reportes',
            tabBarIcon: () => <Text style={{ fontSize: 20 }}>📋</Text>,
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{
            title: 'Mi perfil',
            tabBarIcon: () => <Text style={{ fontSize: 20 }}>👤</Text>,
          }}
        />
        <Tabs.Screen
          name="reporte/[id]"
          options={{
            // En Expo Router 58, `href: null` redirige automáticamente a la pestaña inicial.
            // Ocultamos el botón en la barra de pestañas sin marcar la ruta como hidden.
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
            title: 'Detalle del reporte',
            headerLeft: () => (
              <Pressable
                onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
                style={{ paddingHorizontal: 14, paddingVertical: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Volver a reportes"
              >
                <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '600' }}>
                  ← Volver
                </Text>
              </Pressable>
            ),
          }}
        />
      </Tabs>
    </SQLiteProvider>
  );
}