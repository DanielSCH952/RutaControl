import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

type MessageBannerProps = {
  message: string;
  variant?: 'info' | 'error' | 'success';
};

export function MessageBanner({ message, variant = 'info' }: MessageBannerProps) {
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        variant === 'error' && styles.error,
        variant === 'success' && styles.success,
      ]}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    borderRadius: radii.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    backgroundColor: colors.surfaceMuted,
  },
  error: {
    borderLeftColor: colors.danger,
    backgroundColor: colors.dangerBackground,
  },
  success: {
    borderLeftColor: colors.success,
    backgroundColor: colors.successBackground,
  },
  text: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
});
