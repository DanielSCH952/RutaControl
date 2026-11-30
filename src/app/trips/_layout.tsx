import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function TripsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="index" options={{ title: 'Viajes' }} />
      <Stack.Screen name="create" options={{ title: 'Nuevo viaje' }} />
      <Stack.Screen name="[id]" options={{ title: 'Detalle del viaje' }} />
      <Stack.Screen name="edit/[id]" options={{ title: 'Editar viaje' }} />
    </Stack>
  );
}
