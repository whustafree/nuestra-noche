import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { Card, Screen, SectionTitle, typography } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme';
import { maybePromptUpdate } from '../../updates';

export default function AjustesScreen() {
  const { vip, licenseId, licenseEmail, usage, secretMode, saveLicense, removeLicense, setSecretMode } = useApp();
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  async function activate() {
    setBusy(true);
    const ok = await saveLicense(code.trim(), email.trim() || undefined);
    setBusy(false);
    if (ok) {
      setCode('');
      Alert.alert('VIP activado', 'Las postales ya son ilimitadas en este teléfono.');
    } else {
      Alert.alert('Código no válido', 'Revisa el correo y que el código esté completo, incluidos los puntos.');
    }
  }

  return (
    <Screen>
      <SectionTitle note="Tu licencia y tu privacidad">Ajustes</SectionTitle>

      <View style={[styles.hero, vip && styles.heroVip]}>
        <Text style={styles.heroTag}>{vip ? 'LICENCIA ACTIVA' : 'PLAN GRATIS'}</Text>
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
          <Text style={styles.hintBuy}>
            Solo para VIP: escribe el correo de la compra y el código. Así se comprueba que la cuenta está activa. Todo se guarda en este teléfono; no se envía nada a la nube.
          </Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="tu@correo.com"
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
          <TouchableOpacity onPress={activate} disabled={busy || code.trim().length < 20} style={[styles.btn, (busy || code.trim().length < 20) && styles.btnDisabled]}>
            <Text style={styles.btnText}>Activar VIP</Text>
          </TouchableOpacity>
        </Card>
      ) : (
        <Card>
          <Text style={styles.cardTitle}>Tu código de pareja</Text>
          <Text style={styles.codeNote}>Compártelo y pégalo en el otro teléfono: la licencia vale para los dos.</Text>
          <TouchableOpacity
            onPress={async () => licenseId && Clipboard.setStringAsync(licenseId)}
            style={styles.codeBox}
          >
            <Text style={styles.codeText}>{licenseId}</Text>
            <Ionicons name="copy-outline" size={16} color={colors.gold} />
          </TouchableOpacity>
          <TouchableOpacity onPress={removeLicense} style={styles.removeBtn}>
            <Text style={styles.removeText}>Quitar licencia de este teléfono</Text>
          </TouchableOpacity>
        </Card>
      )}

      <SectionTitle note="Para que nadie vea lo que no debe">Privacidad</SectionTitle>
      <Card>
        <TouchableOpacity onPress={() => setSecretMode(!secretMode)} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Modo discreto</Text>
            <Text style={styles.rowNote}>Avisos neutros y contenido sensible oculto</Text>
          </View>
          <View style={[styles.switch, secretMode && styles.switchOn]}>
            <View style={[styles.knob, secretMode && styles.knobOn]} />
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
        <Text style={styles.detail}>VIP · ilimitadas, 6 packs, PDF sin marca y packs futuros</Text>
        <Text style={styles.detail}>Packs sueltos · próximamente a $1,99</Text>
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
  hintBuy: { color: colors.creamFaint, fontSize: 10, lineHeight: 15, marginTop: 16 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, color: colors.cream, fontSize: 11, padding: 12, marginTop: 10, fontFamily: 'monospace' },
  btn: { backgroundColor: colors.gold, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#221506', fontWeight: '700', fontSize: 12 },
  codeNote: { color: colors.creamFaint, fontSize: 11, lineHeight: 16, marginTop: 6 },
  codeBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12, marginTop: 12 },
  codeText: { color: colors.creamDim, fontFamily: 'monospace', fontSize: 9, flex: 1 },
  removeBtn: { alignItems: 'center', marginTop: 16 },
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
