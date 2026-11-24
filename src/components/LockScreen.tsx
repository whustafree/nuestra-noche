import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { colors } from '../theme';

export default function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [busy, setBusy] = useState(false);

  async function unlock() {
    setBusy(true);
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !enrolled) {
        onUnlock();
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Abre Nuestra Noche',
        cancelLabel: 'Cancelar',
      });
      if (result.success) onUnlock();
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>Nuestra Noche</Text>
      <Text style={styles.message}>Esta app está protegida. Solo tú puedes abrirla.</Text>
      <TouchableOpacity onPress={unlock} disabled={busy} style={styles.button}>
        <Text style={styles.buttonText}>Desbloquear</Text>
      </TouchableOpacity>
      <Text style={styles.hint}>Huella, Face ID o código del teléfono</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', padding: 32 },
  brand: { color: colors.gold, fontSize: 32, fontFamily: 'serif' },
  message: { color: colors.creamDim, fontSize: 12, textAlign: 'center', marginTop: 14, lineHeight: 18 },
  button: { backgroundColor: colors.gold, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 40, marginTop: 28 },
  buttonText: { color: '#221506', fontWeight: '700', fontSize: 13 },
  hint: { color: colors.creamFaint, fontSize: 10, marginTop: 14 },
});
