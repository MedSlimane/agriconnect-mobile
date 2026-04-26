import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AgriColors } from '@/constants/agriconnect';

type Props = {
  title?: string;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightPress?: () => void;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  onLeftPress?: () => void;
  showLogo?: boolean;
};

export function AppHeader({
  title,
  rightIcon = 'notifications-outline',
  onRightPress,
  leftIcon,
  onLeftPress,
  showLogo = false,
}: Props) {
  return (
    <View style={styles.row}>
      {leftIcon ? (
        <Pressable onPress={onLeftPress} hitSlop={12} style={styles.side}>
          <Ionicons name={leftIcon} size={24} color={AgriColors.text} />
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}
      {showLogo ? (
        <View style={styles.center}>
          <View style={styles.logoMark}>
            <Ionicons name="leaf" size={20} color={AgriColors.primary} />
          </View>
          <Text style={styles.logoText}>AgriConnect Smart</Text>
        </View>
      ) : title ? (
        <Text style={styles.title}>{title}</Text>
      ) : null}
      <Pressable onPress={onRightPress} hitSlop={12} style={styles.sideRight}>
        <Ionicons name={rightIcon} size={24} color={AgriColors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 8,
    minHeight: 48,
  },
  side: { width: 40 },
  sideRight: { width: 40, alignItems: 'flex-end' },
  center: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: AgriColors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 17, fontWeight: '700', color: AgriColors.text },
  title: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '600', color: AgriColors.text },
});
