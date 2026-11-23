import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';
import type { Pack } from '../types';

const displayFont = Platform.OS === 'android' ? 'serif' : 'Georgia';

export function Screen({ children, padded = true }: { children: ReactNode; padded?: boolean }) {
  return (
    <ScrollView style={styles.bg} contentContainerStyle={[styles.screen, padded && styles.padded]}>
      {children}
    </ScrollView>
  );
}

export function Brand({ subtitle }: { subtitle?: string }) {
  return (
    <View style={styles.brand}>
      <Text style={styles.brandTitle}>Nuestra Noche</Text>
      <Text style={styles.brandSub}>{subtitle ?? 'Postales para los dos'}</Text>
    </View>
  );
}

export function SectionTitle({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {note ? <Text style={styles.sectionNote}>{note}</Text> : null}
    </View>
  );
}

export function Card({
  children,
  onPress,
  accent,
}: {
  children: ReactNode;
  onPress?: () => void;
  accent?: string;
}) {
  const inner = <View style={styles.cardBody}>{children}</View>;
  if (!onPress) {
    return <View style={[styles.card, accent ? { borderColor: accent } : null]}>{inner}</View>;
  }
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={[styles.card, accent ? { borderColor: accent } : null]}
    >
      {inner}
    </TouchableOpacity>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  variant = 'gold',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'gold' | 'outline';
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[
        styles.button,
        variant === 'outline' ? styles.buttonOutline : styles.buttonGold,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text style={[styles.buttonText, variant === 'outline' && styles.buttonTextOutline]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  if (!onPress) return <View style={[styles.chip, active && styles.chipOn]}><Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text></View>;
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function QuotaBar({ count, limit, vip }: { count: number; limit: number; vip: boolean }) {
  const left = Math.max(0, limit - count);
  return (
    <View style={styles.quota}>
      <View style={{ flex: 1 }}>
        <Text style={styles.quotaTitle}>
          {vip ? 'Postales ilimitadas' : `Te quedan ${left} de ${limit} postales este mes`}
        </Text>
        <View style={styles.quotaTrack}>
          <View style={[styles.quotaFill, { width: vip ? '100%' : `${Math.min(100, (count / limit) * 100)}%` }]} />
        </View>
        <Text style={styles.quotaNote}>
          {vip ? 'VIP activo · para los dos teléfonos' : 'Se renuevan el día 1 de cada mes'}
        </Text>
      </View>
      <View style={styles.quotaBadge}>
        <Text style={styles.quotaBadgeText}>{vip ? 'VIP' : 'GRATIS'}</Text>
      </View>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const iconMap: Record<Pack['icon'], string> = {
  heart: 'heart-outline',
  flame: 'flame-outline',
  mail: 'mail-outline',
  dice: 'dice-outline',
  gift: 'gift-outline',
  olive: 'leaf-outline',
};

export function PackIcon({ name, color }: { name: Pack['icon']; color: string }) {
  return <Ionicons name={iconMap[name] as never} size={22} color={color} />;
}

export const typography = { displayFont };

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: colors.ink },
  screen: { flexGrow: 1 },
  padded: { padding: spacing.lg, paddingTop: spacing.xl },
  brand: { marginBottom: spacing.lg },
  brandTitle: {
    color: colors.gold,
    fontFamily: displayFont,
    fontSize: 34,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  brandSub: {
    color: colors.creamDim,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginTop: 4,
  },
  section: { marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: {
    color: colors.cream,
    fontFamily: displayFont,
    fontSize: 23,
    fontWeight: '600',
  },
  sectionNote: { color: colors.creamFaint, fontSize: 11, marginTop: 4, lineHeight: 16 },
  card: {
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 14,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  cardBody: { padding: 14 },
  button: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  buttonGold: { backgroundColor: colors.gold },
  buttonOutline: { borderWidth: 1, borderColor: colors.goldSoft },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: '#221506', fontWeight: '700', fontSize: 13, letterSpacing: 1 },
  buttonTextOutline: { color: colors.gold },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(243,233,220,0.18)',
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 13,
    marginRight: 7,
  },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.creamDim, fontSize: 11 },
  chipTextOn: { color: '#221506', fontWeight: '700' },
  quota: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
    padding: 14,
  },
  quotaTitle: { color: colors.cream, fontSize: 12, fontWeight: '600' },
  quotaTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(243,233,220,0.15)',
    marginTop: 9,
    overflow: 'hidden',
  },
  quotaFill: { height: 3, backgroundColor: colors.gold },
  quotaNote: { color: colors.creamFaint, fontSize: 9, marginTop: 6 },
  quotaBadge: { backgroundColor: colors.gold, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 9 },
  quotaBadgeText: { color: '#221506', fontSize: 8, fontWeight: '700', letterSpacing: 1 },
  empty: { padding: 30, alignItems: 'center' },
  emptyText: { color: colors.creamFaint, fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
