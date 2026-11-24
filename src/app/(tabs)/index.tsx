import { router } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { Brand, Card, QuotaBar, Screen, SectionTitle, typography } from '../../components/ui';
import { packs } from '../../data/content';
import { colors, packColors, spacing } from '../../theme';

export default function HomeScreen() {
  const { vip, unlockedPacks, usage } = useApp();

  return (
    <Screen>
      <Brand subtitle="Postales, planes e invitaciones" />
      <QuotaBar count={usage.count} limit={usage.limit} vip={vip} />

      {!vip ? (
        <TouchableOpacity onPress={() => router.push('/ajustes')} style={styles.vipCta}>
          <Ionicons name="sparkles-outline" size={16} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <Text style={styles.vipTitle}>Hazte VIP · $5,99</Text>
            <Text style={styles.vipNote}>Un pago, ilimitadas, para los dos</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.gold} />
        </TouchableOpacity>
      ) : null}

      <SectionTitle note="Elige un pack y crea una postal">Packs</SectionTitle>
      <View style={styles.grid}>
        {packs.map((pack) => {
          const locked = pack.premium && !vip && !unlockedPacks.includes(pack.id);
          return (
            <TouchableOpacity
              key={pack.id}
              onPress={() => router.push({ pathname: '/postales', params: { pack: pack.id } })}
              style={[styles.pack, { borderColor: packColors[pack.id] }]}
              activeOpacity={0.75}
            >
              <Ionicons name="heart-outline" size={20} color={packColors[pack.id]} />
              <Text style={styles.packName}>{pack.name}</Text>
              <Text style={styles.packCount}>{pack.count} postales</Text>
              {locked ? <Text style={styles.packBadge}>$1,99</Text> : null}
            </TouchableOpacity>
          );
        })}
      </View>

      <SectionTitle note="Cosas que se hacen en dos">Atajos</SectionTitle>
      <Card
        onPress={() => router.push('/pareja')}
        accent={colors.goldSoft}
      >
        <Text style={styles.rowTitle}>Conoce a tu pareja</Text>
        <Text style={styles.rowNote}>12 preguntas → regalos a medida y planes que le van a gustar</Text>
      </Card>
      <Card onPress={() => router.push('/planes')} accent={colors.goldSoft}>
        <Text style={styles.rowTitle}>Planificador</Text>
        <Text style={styles.rowNote}>Qué, dónde y a qué hora os veis</Text>
      </Card>
      <Card onPress={() => router.push('/cerca')} accent={colors.goldSoft}>
        <Text style={styles.rowTitle}>Cerca de ti</Text>
        <Text style={styles.rowNote}>Mapa con flores, regalos y moteles</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  vipCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 14,
    padding: 14,
    marginTop: spacing.md,
  },
  vipTitle: { color: colors.gold, fontSize: 13, fontWeight: '700' },
  vipNote: { color: colors.creamFaint, fontSize: 10, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pack: {
    width: '47%',
    minHeight: 96,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: colors.surface,
    padding: 12,
    justifyContent: 'space-between',
  },
  packName: { color: colors.cream, fontSize: 13, fontWeight: '600', marginTop: 8 },
  packCount: { color: colors.creamFaint, fontSize: 9, marginTop: 2 },
  packBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    color: '#221506',
    backgroundColor: colors.gold,
    fontSize: 7,
    fontWeight: '700',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rowTitle: {
    color: colors.cream,
    fontFamily: typography.displayFont,
    fontSize: 18,
    fontWeight: '600',
  },
  rowNote: { color: colors.creamFaint, fontSize: 11, marginTop: 4, lineHeight: 16 },
});
