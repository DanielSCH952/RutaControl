import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { initializeDatabase } from '@/infrastructure/database/initialize';
import { colors } from '@/theme/tokens';

type InitializationState =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; message: string };

export default function RootLayout() {
  const [initialization, setInitialization] = useState<InitializationState>({
    status: 'loading',
  });

  useEffect(() => {
    let isMounted = true;

    initializeDatabase()
      .then(() => {
        if (isMounted) {
          setInitialization({ status: 'ready' });
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setInitialization({
            status: 'error',
            message: error instanceof Error ? error.message : 'Error desconocido.',
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (initialization.status === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>No se pudo iniciar RutaControl</Text>
        <Text style={styles.message}>{initialization.message}</Text>
      </View>
    );
  }

  if (initialization.status === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.message}>Preparando la base de datos…</Text>
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="trips" />
      <Stack.Screen name="reservations" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    color: colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
  },
});
