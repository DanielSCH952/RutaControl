import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { colors, spacing } from '@/theme/tokens';

type StateViewProps = {
  title: string;
  message: string;
  variant?: 'loading' | 'empty' | 'error';
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
};

export function StateView({
  title,
  message,
  variant = 'empty',
  actionLabel,
  onAction,
  compact = false,
}: StateViewProps) {
  return (
    <View style={[styles.container, compact && styles.compact]} accessibilityLiveRegion="polite">
      {variant === 'loading' ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <AppButton
          label={actionLabel}
          onPress={onAction}
          variant={variant === 'error' ? 'secondary' : 'primary'}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xxxl,
  },
  compact: {
    flex: 0,
    minHeight: 280,
  },
  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    maxWidth: 380,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },
});
