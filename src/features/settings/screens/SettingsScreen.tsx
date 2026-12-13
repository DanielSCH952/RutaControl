import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { FormInput } from '@/components/ui/FormInput';
import { SectionCard } from '@/components/ui/SectionCard';
import {
  settingsFormSchema,
  type SettingsFormValues,
} from '@/features/settings/validators/settings-form.schema';
import { getErrorMessage } from '@/features/trips/utils/trip-formatters';
import { getAppUseCases } from '@/infrastructure/app-use-cases';
import { colors, spacing } from '@/theme/tokens';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready' };

export function SettingsScreen() {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const {
    control,
    handleSubmit,
    reset,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: { defaultCapacity: '', defaultContactPhone1: '', defaultContactPhone2: '' },
    mode: 'onBlur',
  });

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const useCases = await getAppUseCases();
        const settings = await useCases.getSettings.execute();
        if (!mounted) {
          return;
        }
        reset({
          defaultCapacity: String(settings.defaultCapacity),
          defaultContactPhone1: settings.defaultContactPhone1 ?? '',
          defaultContactPhone2: settings.defaultContactPhone2 ?? '',
        });
        setLoadState({ status: 'ready' });
      } catch (loadError) {
        if (mounted) {
          setLoadState({
            status: 'error',
            message: getErrorMessage(loadError, 'No se pudo consultar la configuración.'),
          });
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [reset]);

  const saveSettings = handleSubmit(async (values) => {
    clearErrors('root.server');
    try {
      const useCases = await getAppUseCases();
      await useCases.updateSettings.execute({
        defaultCapacity: Number(values.defaultCapacity),
        defaultContactPhone1: values.defaultContactPhone1 || null,
        defaultContactPhone2: values.defaultContactPhone2 || null,
      });
      Alert.alert(
        'Configuración guardada',
        'Los valores se usarán como base al crear nuevos viajes.',
      );
    } catch (saveError) {
      setError('root.server', {
        message: getErrorMessage(saveError, 'No se pudo guardar la configuración.'),
      });
    }
  });

  if (loadState.status === 'loading') {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Cargando la configuración"
          message="Consultando los valores guardados en este dispositivo…"
        />
      </Screen>
    );
  }

  if (loadState.status === 'error') {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo abrir la configuración"
          message={loadState.message}
          actionLabel="Reintentar"
          onAction={() => setLoadState({ status: 'loading' })}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <SectionCard eyebrow="General" title="Valores predeterminados">
            <Text style={styles.description}>
              Estos valores se usarán como base al crear nuevos viajes. Podrás ajustarlos en cada
              viaje sin cambiar la configuración general.
            </Text>
            <Controller
              control={control}
              name="defaultCapacity"
              render={({ field }) => (
                <FormInput
                  error={errors.defaultCapacity?.message}
                  keyboardType="number-pad"
                  label="Capacidad predeterminada"
                  onChangeText={field.onChange}
                  placeholder="15"
                  testID="settings-capacity-input"
                  value={field.value}
                />
              )}
            />
            <Controller
              control={control}
              name="defaultContactPhone1"
              render={({ field }) => (
                <FormInput
                  error={errors.defaultContactPhone1?.message}
                  keyboardType="phone-pad"
                  label="Teléfono de contacto 1 (opcional)"
                  onChangeText={field.onChange}
                  placeholder="2310000000"
                  testID="settings-phone-1-input"
                  value={field.value}
                />
              )}
            />
            <Controller
              control={control}
              name="defaultContactPhone2"
              render={({ field }) => (
                <FormInput
                  error={errors.defaultContactPhone2?.message}
                  keyboardType="phone-pad"
                  label="Teléfono de contacto 2 (opcional)"
                  onChangeText={field.onChange}
                  placeholder="2310000000"
                  testID="settings-phone-2-input"
                  value={field.value}
                />
              )}
            />
          </SectionCard>

          <AppButton
            disabled={isSubmitting}
            label="Guardar configuración"
            loading={isSubmitting}
            onPress={() => void saveSettings()}
            testID="settings-form-submit"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  description: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
});