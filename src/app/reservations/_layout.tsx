import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function ReservationsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="trip/[tripId]" options={{ title: 'Reservaciones' }} />
      <Stack.Screen name="create" options={{ title: 'Nueva reservación' }} />
      <Stack.Screen name="[id]" options={{ title: 'Detalle de reservación' }} />
    </Stack>
  );
}