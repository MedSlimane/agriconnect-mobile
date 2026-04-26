import { StyleSheet, View } from 'react-native';

import { AgriColors } from '@/constants/agriconnect';

type Props = {
  values: number[];
  max?: number;
  color?: string;
};

/** Lightweight bar visualization (replaces web Recharts in mock). */
export function MiniBars({ values, max, color = AgriColors.primary }: Props) {
  const cap = max ?? Math.max(...values, 1);
  return (
    <View style={styles.row}>
      {values.map((v, i) => {
        const h = Math.max(8, Math.round((v / cap) * 48));
        return <View key={i} style={[styles.bar, { height: h, backgroundColor: color }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
    height: 56,
  },
  bar: { flex: 1, borderRadius: 3, minWidth: 4 },
});
