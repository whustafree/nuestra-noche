import { useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Screen, SectionTitle, typography } from '../../components/ui';
import { packs, postcards } from '../../data/content';
import { useApp } from '../../context/AppContext';
import { colors, packColors } from '../../theme';
import type { PackId } from '../../types';

export default function PostalesScreen() {
  const params = useLocalSearchParams<{ pack?: string }>();
  const [selected, setSelected] = useState<PackId>((params.pack as PackId) ?? 'romance');
  const { vip, unlockedPacks } = useApp();

  const visible = postcards.filter((p) => p.pack === selected);
  const pack = packs.find((p) => p.id === selected);

  return (
    <Screen>
      <SectionTitle note="Elige un pack, luego una postal">Tus postales</SectionTitle>

      <View style={styles.chips}>
        {packs.map((p) => (
          <TouchableOpacity
            key={p.id}
            onPress={() => setSelected(p.id)}
            style={[styles.chip, selected === p.id && styles.chipOn]}
          >
            <Text style={[styles.chipText, selected === p.id && styles.chipTextOn]}>{p.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.banner}>
        <Text style={[styles.bannerTitle, { color: packColors[selected] }]}>{pack?.name}</Text>
        <Text style={styles.bannerNote}>
          {visible.length} postales ·{' '}
          {!pack?.premium || vip || unlockedPacks.includes(selected)
            ? 'Desbloqueado'
            : 'VIP o $1,99'}
        </Text>
      </View>

      {visible.map((card) => {
        const unlocked = !card.premium || vip || unlockedPacks.includes(card.pack);
        const locked = !unlocked;
        return (
          <TouchableOpacity
            key={card.id}
            activeOpacity={0.75}
            onPress={() =>
              locked
                ? router.push({ pathname: '/ajustes', params: { pack: card.pack } })
                : router.push(`/postal/${card.id}`)
            }
            style={[styles.card, { borderColor: packColors[selected] }]}
          >
            <Text style={styles.quote}>{card.text}</Text>
            <View style={styles.cardFoot}>
              <Text style={styles.cardId}>{card.id}</Text>
              <Text style={[styles.cardTag, locked && styles.cardTagLocked]}>
                {locked ? '$1,99' : 'USAR'}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(243,233,220,0.16)',
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.creamDim, fontSize: 10 },
  chipTextOn: { color: '#221506', fontWeight: '700' },
  banner: { marginTop: 18, marginBottom: 8 },
  bannerTitle: { fontFamily: typography.displayFont, fontSize: 26, fontWeight: '600' },
  bannerNote: { color: colors.creamFaint, fontSize: 10, marginTop: 3 },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: 16,
    marginBottom: 10,
  },
  quote: {
    color: colors.cream,
    fontFamily: typography.displayFont,
    fontStyle: 'italic',
    fontSize: 19,
    lineHeight: 26,
  },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  cardId: { color: colors.creamFaint, fontSize: 9, letterSpacing: 1 },
  cardTag: { color: colors.gold, fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  cardTagLocked: { color: colors.spice },
});
