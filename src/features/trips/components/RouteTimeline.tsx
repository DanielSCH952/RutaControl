import { StyleSheet, Text, View } from 'react-native';

import type { RoutePoint } from '@/domain/entities/route-point';
import { ROUTE_POINT_TYPE } from '@/domain/enums/route-point-type';
import { colors, radii, spacing } from '@/theme/tokens';

const pointLabels = {
  [ROUTE_POINT_TYPE.ORIGIN]: 'Origen',
  [ROUTE_POINT_TYPE.INTERMEDIATE]: 'Punto intermedio',
  [ROUTE_POINT_TYPE.DESTINATION]: 'Destino',
} as const;

export function RouteTimeline({ points }: { points: RoutePoint[] }) {
  return (
    <View style={styles.timeline}>
      {points.map((point, index) => (
        <View key={point.id} style={styles.pointRow}>
          <View style={styles.markerColumn}>
            <View
              style={[
                styles.marker,
                point.pointType !== ROUTE_POINT_TYPE.INTERMEDIATE && styles.endpoint,
              ]}
            />
            {index < points.length - 1 ? <View style={styles.line} /> : null}
          </View>
          <View style={styles.content}>
            <View style={styles.timeRow}>
              <Text style={styles.type}>{pointLabels[point.pointType]}</Text>
              <Text style={styles.time}>{point.estimatedTime} h</Text>
            </View>
            <Text style={styles.name}>{point.name}</Text>
            <Text style={styles.reference}>{point.reference}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  timeline: {
    gap: 0,
  },
  pointRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  markerColumn: {
    width: 16,
    alignItems: 'center',
  },
  marker: {
    width: 10,
    height: 10,
    marginTop: 6,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  endpoint: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  line: {
    width: 2,
    flex: 1,
    minHeight: 58,
    backgroundColor: colors.border,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
    paddingBottom: spacing.xl,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  type: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  time: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  name: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  reference: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
});
