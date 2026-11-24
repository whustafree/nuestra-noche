import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { changeIcon, getIcon, resetIcon } from 'react-native-change-icon';
import { Card, Empty, Screen, SectionTitle, typography } from '../../components/ui';
import { packs } from '../../data/content';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme';
import { maybePromptUpdate } from '../../updates';
import type { PackId } from '../../types';

export default function AjustesScreen() {
  const params = useLocalSearchParams<{ pack?: string }>();
  const {
    vip,
    licenses,
    unlockedPacks,
    licenseId,
    licenseEmail,
    usage,
    secretMode,
    saveLicense,
    removeLicense,
    removeAllLicenses,
    setSecretMode,
  } = useApp();

  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [selectedPack, setSelectedPack] = useState<PackId | null>(
    (params.pack as PackId) ?? null,
  );
  const [busy, setBusy] = useState(false);
  const [disguised, setDisguised] = useState(false);

  useEffect(() => {
    getIcon()
      .then((name) => setDisguised(String(name).toLowerCase().includes('disguise')))
      .catch(() => undefined);
  }, []);

  async function toggleDisguise(value: boolean) {
    try {
      if (value) await changeIcon('Disguise');
      else await resetIcon();
      setDisguised(value);
    } catch {
      Alert.alert('No se pudo cambiar el icono', 'Tu lanzador no permite cambiar iconos.');
    }
  }

  async function activate() {
    setBusy(true);
    const result = await saveLicense(code.trim(), email.trim() || undefined);
    setBusy(false);
    if (!result) {
      Alert.alert('Código no válido', 'Revisa el correo y que el código esté completo, incluidos los puntos.');
      return;
    }
    setCode('');
    setSelectedPack(null);
    Alert.alert(
      'Código activado',
      result === 'vip'
        ? 'VIP activado: postales ilimitadas en este teléfono y en el de tu pareja.'
        : `Pack ${result} desbloqueado en este teléfono.`,
    );
  }

  function packName(id: PackId): string {
    return packs.find((pack) => pack.id === id)?.name ?? id;
  }

  return (
    <Screen>
      <SectionTitle note="Licencias, packs y privacidad">Ajustes</SectionTitle>

      <View style={[styles.hero, vip && styles.heroVip]}>
        <Text style={styles.heroTag}>{vip ? 'VIP ACTIVO' : 'PLAN GRATIS'}</Text>
        <Text style={styles.heroName}>{vip ? 'VIP · para los dos' : '3 postales al mes'}</Text>
        <Text style={styles.heroNote}>
          {vip
            ? `${licenseEmail ? `Cuenta activada: ${licenseEmail}` : 'Cuenta activada'} · ${licenseId ?? ''}`
            : `Llevas ${usage.count} de ${usage.limit} postales este mes`}
        </Text>
      </View>

      {!vip ? (
        <Card accent={colors.gold}>
          <Text style={styles.cardTitle}>Hazte VIP</Text>
          <Text style={styles.price}>$5,99</Text>
          <Text style={styles.priceNote}>Un pago · para los dos teléfonos · para siempre</Text>
          <View style={styles.perks}>
            <Text style={styles.perk}>✓ Postales ilimitadas todos los meses</Text>
            <Text style={styles.perk}>✓ Los 6 packs completos</Text>
            <Text style={styles.perk}>✓ PDF limpio, sin marca de agua</Text>
            <Text style={styles.perk}>✓ Modo discreto con PIN</Text>
            <Text style={styles.perk}>✓ Packs futuros incluidos</Text>
          </View>
        </Card>
      ) : (
        <Card>
          <Text style={styles.cardTitle}>Tu código de pareja</Text>
          <Text style={styles.codeNote}>El mismo código sirve en los dos teléfonos.</Text>
          <TouchableOpacity
            onPress={async () => licenseId && Clipboard.setStringAsync(licenseId)}
            style={styles.codeBox}
          >
            <Text style={styles.codeText}>{licenseId}</Text>
            <Ionicons name="copy-outline" size={16} color={colors.gold} />
          </TouchableOpacity>
        </Card>
      )}

      <SectionTitle
        note={
          selectedPack
            ? `Vas a activar el pack ${packName(selectedPack)}`
            : 'Pega aquí el código que recibiste al comprar'
        }
      >
        Activar un código
      </SectionTitle>
      <Card>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="tu@correo.com (solo VIP)"
          placeholderTextColor={colors.creamFaint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          value={code}
          onChangeText={setCode}
          placeholder="NN1.…"
          placeholderTextColor={colors.creamFaint}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          onPress={activate}
          disabled={busy || code.trim().length < 20}
          style={[styles.btn, (busy || code.trim().length < 20) && styles.btnDisabled]}
        >
          <Text style={styles.btnText}>
            {selectedPack ? `Activar ${packName(selectedPack)}` : 'Activar código'}
          </Text>
        </TouchableOpacity>
        {selectedPack ? (
          <TouchableOpacity onPress={() => setSelectedPack(null)} style={styles.clearSelection}>
            <Text style={styles.clearText}>Cancelar selección</Text>
          </TouchableOpacity>
        ) : null}
        <Text style={styles.hintBuy}>
          Todo se guarda solo en este teléfono; no se envía nada a la nube.
        </Text>
      </Card>

      <SectionTitle note="Cómpralos sueltos si no quieres el VIP">Packs · $1,99</SectionTitle>
      <Card>
        {packs
          .filter((pack) => pack.premium)
          .map((pack) => {
            const active = vip || unlockedPacks.includes(pack.id);
            return (
              <View key={pack.id} style={styles.packRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.packName}>{pack.name}</Text>
                  <Text style={styles.packCount}>{pack.count} postales</Text>
                </View>
                {active ? (
                  <Text style={styles.packActive}>ACTIVO</Text>
                ) : (
                  <TouchableOpacity
                    onPress={() => setSelectedPack(pack.id)}
                    style={styles.packBuy}
                  >
                    <Text style={styles.packBuyText}>$1,99</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
      </Card>

      <SectionTitle note="Código VIP y packs activados en este teléfono">Licencias</SectionTitle>
      {licenses.length === 0 ? (
        <Card><Empty text="Todavía no has activado ninguna licencia." /></Card>
      ) : (
        <Card>
          {licenses.map((license) => (
            <View key={license.id} style={styles.licenseRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.licenseTitle}>
                  {license.plan === 'vip' ? 'VIP' : `Pack ${packName(license.packId!)}`}
                </Text>
                <Text style={styles.licenseMeta}>
                  {license.id} {license.email ? `· ${license.email}` : ''}
                </Text>
              </View>
              <TouchableOpacity onPress={() => removeLicense(license.id)}>
                <Text style={styles.removeSmall}>Quitar</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity onPress={() =>
            Alert.alert('Quitar licencias', '¿Seguro que quieres quitar todas las licencias de este teléfono?', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Quitar', style: 'destructive', onPress: () => void removeAllLicenses() },
            ])
          } style={styles.removeBtn}>
            <Text style={styles.removeText}>Quitar todas las licencias</Text>
          </TouchableOpacity>
        </Card>
      )}

      <SectionTitle note="Para que nadie vea lo que no debe">Privacidad</SectionTitle>
      <Card>
        <TouchableOpacity onPress={() => setSecretMode(!secretMode)} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Modo discreto</Text>
            <Text style={styles.rowNote}>Bloqueo biométrico y avisos neutros</Text>
          </View>
          <View style={[styles.switch, secretMode && styles.switchOn]}>
            <View style={[styles.knob, secretMode && styles.knobOn]} />
          </View>
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity onPress={() => toggleDisguise(!disguised)} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Icono camuflado</Text>
            <Text style={styles.rowNote}>Parece una app de notas en el lanzador</Text>
          </View>
          <View style={[styles.switch, disguised && styles.switchOn]}>
            <View style={[styles.knob, disguised && styles.knobOn]} />
          </View>
        </TouchableOpacity>
        <View style={styles.divider} />
        <Text style={styles.rowNote}>
          Todo se guarda solo en este teléfono. No hay cuenta, no hay nube y no se envía nada a ningún servidor.
        </Text>
      </Card>

      <TouchableOpacity
        onPress={async () => {
          const found = await maybePromptUpdate(true);
          if (!found) Alert.alert('Estás al día', 'No hay una versión nueva disponible.');
        }}
        style={styles.updateBtn}
      >
        <Text style={styles.updateText}>Buscar actualizaciones</Text>
      </TouchableOpacity>

      <SectionTitle note="Qué incluye cada plan">Detalles</SectionTitle>
      <Card>
        <Text style={styles.detail}>Gratis · 3 postales al mes, pack Romance y encuesta completa</Text>
        <Text style={styles.detail}>Pack suelto · $1,99, desbloquea ese pack en un teléfono</Text>
        <Text style={styles.detail}>VIP · $5,99, ilimitadas y todos los packs en dos teléfonos</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 16, backgroundColor: colors.surfaceAlt, padding: 18 },
  heroVip: { borderColor: colors.gold },
  heroTag: { color: colors.gold, fontSize: 9, letterSpacing: 2 },
  heroName: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 27, fontWeight: '600', marginTop: 7 },
  heroNote: { color: colors.creamFaint, fontSize: 11, marginTop: 5 },
  cardTitle: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 21, fontWeight: '600' },
  price: { color: colors.gold, fontFamily: typography.displayFont, fontSize: 34, marginTop: 8 },
  priceNote: { color: colors.creamFaint, fontSize: 10, marginTop: 2 },
  perks: { marginTop: 14, gap: 6 },
  perk: { color: colors.creamDim, fontSize: 11 },
  hintBuy: { color: colors.creamFaint, fontSize: 10, lineHeight: 15, marginTop: 14 },
  codeNote: { color: colors.creamFaint, fontSize: 11, lineHeight: 16, marginTop: 6 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, color: colors.cream, fontSize: 11, padding: 12, marginBottom: 10, fontFamily: 'monospace' },
  btn: { backgroundColor: colors.gold, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 4 },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#221506', fontWeight: '700', fontSize: 12 },
  clearSelection: { alignItems: 'center', marginTop: 10 },
  clearText: { color: colors.spice, fontSize: 10 },
  codeBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12, marginTop: 12 },
  codeText: { color: colors.creamDim, fontFamily: 'monospace', fontSize: 9, flex: 1 },
  packRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 10 },
  packName: { color: colors.cream, fontSize: 12, fontWeight: '600' },
  packCount: { color: colors.creamFaint, fontSize: 9, marginTop: 2 },
  packActive: { color: colors.gold, fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  packBuy: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  packBuyText: { color: colors.gold, fontSize: 10, fontWeight: '700' },
  licenseRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 10 },
  licenseTitle: { color: colors.cream, fontSize: 12, fontWeight: '600' },
  licenseMeta: { color: colors.creamFaint, fontSize: 9, marginTop: 3 },
  removeSmall: { color: colors.spice, fontSize: 10 },
  removeBtn: { alignItems: 'center', marginTop: 14 },
  removeText: { color: colors.spice, fontSize: 10, textDecorationLine: 'underline' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowTitle: { color: colors.cream, fontSize: 13, fontWeight: '600' },
  rowNote: { color: colors.creamFaint, fontSize: 10, lineHeight: 15, marginTop: 3 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 12 },
  switch: { width: 30, height: 17, borderRadius: 999, backgroundColor: 'rgba(243,233,220,.15)', padding: 2 },
  switchOn: { backgroundColor: colors.gold },
  knob: { width: 13, height: 13, borderRadius: 7, backgroundColor: colors.cream },
  knobOn: { marginLeft: 13, backgroundColor: '#221506' },
  updateBtn: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 18 },
  updateText: { color: colors.gold, fontSize: 12, fontWeight: '600' },
  detail: { color: colors.creamDim, fontSize: 11, lineHeight: 18 },
});
