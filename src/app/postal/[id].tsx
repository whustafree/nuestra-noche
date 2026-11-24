import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { postcards } from '../../data/content';
import { recordPostcard } from '../../db/store';
import { useApp } from '../../context/AppContext';
import { colors, spacing } from '../../theme';
import { postcardHtml } from '../../utils/postcardHtml';
import { buildCartaLink } from '../../utils/cartaLink';
import SignaturePad from '../../components/SignaturePad';
import type { PostcardFields } from '../../utils/postcardHtml';

export default function PostEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vip, usage, refresh } = useApp();
  const card = postcards.find((p) => p.id === id);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [fields, setFields] = useState<PostcardFields>(() => ({
    to: '',
    message: card?.text ?? '',
    place: '',
    time: '',
    signature: '',
    photoBase64: null,
    signaturePath: null,
  }));

  if (!card) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.muted}>No encontramos esa postal.</Text>
      </View>
    );
  }

  const blocked = !vip && usage.count >= usage.limit;
  const set = (key: keyof PostcardFields) => (value: string) =>
    setFields((f) => ({ ...f, [key]: value }));

  const buildHtml = () => postcardHtml(card, fields, vip);

  async function register() {
    await recordPostcard({
      postcardId: card!.id,
      recipient: fields.to,
      message: fields.message,
    });
    await refresh();
    setDone(true);
  }

  async function makePdf() {
    if (blocked) {
      router.push('/ajustes');
      return;
    }
    setBusy(true);
    try {
      const { uri } = await Print.printToFileAsync({ html: buildHtml() });
      await register();
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: '.pdf' });
    } catch {
      // el usuario canceló el diálogo de compartir
    } finally {
      setBusy(false);
    }
  }

  async function printIt() {
    if (blocked) {
      router.push('/ajustes');
      return;
    }
    setBusy(true);
    try {
      await Print.printAsync({ html: buildHtml() });
      await register();
    } finally {
      setBusy(false);
    }
  }

  async function shareAnimated() {
    const link = buildCartaLink({
      tone: card!.tone === 'spicy' ? 'spicy' : card!.tone === 'invite' ? 'invite' : 'romantic',
      to: fields.to.trim(),
      quote: fields.message.trim() || card!.text,
      meta: [fields.place, fields.time].filter(Boolean).join(' · '),
      sign: fields.signature.trim(),
    });
    await Clipboard.setStringAsync(link);
    await Sharing.shareAsync(link, { dialogTitle: 'Carta animada de Nuestra Noche' });
  }

  async function copyText() {
    await Clipboard.setStringAsync(`${fields.message || card!.text}\n\n${fields.place} ${fields.time}`);
  }

  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0]?.base64) {
      setFields((f) => ({ ...f, photoBase64: result.assets[0].base64 ?? null }));
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.gold} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Nueva postal</Text>
          <Text style={styles.subtitle}>{card.pack} · {card.id}</Text>
        </View>
      </View>

      {blocked ? (
        <View style={styles.blocked}>
          <Ionicons name="lock-closed-outline" size={26} color={colors.gold} />
          <Text style={styles.blockedTitle}>Has usado tus {usage.limit} postales del mes</Text>
          <Text style={styles.blockedNote}>
            Se renuevan el día 1. O hazte VIP y sigue creando las que quieras, para los dos.
          </Text>
          <TouchableOpacity onPress={() => router.push('/ajustes')} style={styles.blockedBtn}>
            <Text style={styles.blockedBtnText}>Ver VIP · $5,99</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.preview}>
        <View style={styles.previewInner}>
          <Ionicons name="moon-outline" size={30} color={colors.gold} />
          <Text style={styles.previewBrand}>NUESTRA NOCHE</Text>
          <Text style={styles.previewText}>{fields.message || card.text}</Text>
          {fields.place || fields.time ? (
            <Text style={styles.previewMeta}>{[fields.place, fields.time].filter(Boolean).join(' · ')}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.photoRow}>
        <TouchableOpacity onPress={pickPhoto} style={styles.photoBtn}>
          <Text style={styles.photoBtnText}>{fields.photoBase64 ? 'Cambiar foto' : '+ Añadir foto'}</Text>
        </TouchableOpacity>
        {fields.photoBase64 ? (
          <TouchableOpacity onPress={() => setFields((f) => ({ ...f, photoBase64: null }))}>
            <Image
              source={{ uri: `data:image/jpeg;base64,${fields.photoBase64}` }}
              style={styles.thumb}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <Field label="Para" value={fields.to} onChange={set('to')} placeholder="Mi amor" />
      <Field label="Mensaje" value={fields.message} onChange={set('message')} multiline />
      <Field label="Lugar" value={fields.place} onChange={set('place')} placeholder="Heladería La Fiorentina" />
      <Field label="Hora" value={fields.time} onChange={set('time')} placeholder="21:00" />
      <Field label="Firma" value={fields.signature} onChange={set('signature')} placeholder="Siempre tuya" />

      <View style={styles.signHead}>
        <Text style={styles.fieldLabel}>O firma con el dedo</Text>
        {fields.signaturePath ? (
          <TouchableOpacity onPress={() => setFields((f) => ({ ...f, signaturePath: null }))}>
            <Text style={styles.clearSign}>Borrar</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <SignaturePad onChange={(path) => setFields((f) => ({ ...f, signaturePath: path }))} />

      <TouchableOpacity
        onPress={makePdf}
        disabled={busy || blocked}
        style={[styles.primary, (busy || blocked) && styles.disabled]}
      >
        {busy ? (
          <ActivityIndicator color="#221506" />
        ) : (
          <Text style={styles.primaryText}>Generar PDF · A6 · compartir</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={shareAnimated} disabled={blocked} style={styles.animatedBtn}>
        <Text style={styles.animatedTitle}>Enviar carta animada</Text>
        <Text style={styles.animatedHint}>El receptor la abre en el navegador, sin instalar la app</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={printIt} disabled={busy || blocked} style={styles.secondary}>
        <Text style={styles.secondaryText}>Imprimir</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={copyText} style={styles.secondary}>
        <Text style={styles.secondaryText}>Copiar el texto</Text>
      </TouchableOpacity>

      {done ? <Text style={styles.done}>Postal guardada en tu historial ✓</Text> : null}

      <Text style={styles.foot}>
        El PDF se crea en tu teléfono. Se imprime en casa, en copistería o se envía por correo.
      </Text>
    </ScrollView>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.creamFaint}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: spacing.lg, paddingTop: spacing.xl },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.creamFaint },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: spacing.lg },
  back: { padding: 6 },
  title: { color: colors.gold, fontSize: 26, fontWeight: '600' },
  subtitle: { color: colors.creamFaint, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginTop: 3 },
  blocked: {
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
    padding: 16,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  blockedTitle: { color: colors.cream, fontSize: 14, fontWeight: '600', marginTop: 8, textAlign: 'center' },
  blockedNote: { color: colors.creamFaint, fontSize: 11, textAlign: 'center', lineHeight: 16, marginTop: 6 },
  blockedBtn: { backgroundColor: colors.gold, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18, marginTop: 12 },
  blockedBtnText: { color: '#221506', fontWeight: '700', fontSize: 12 },
  preview: { alignItems: 'center', marginBottom: spacing.lg },
  previewInner: {
    width: 210,
    minHeight: 240,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(201,162,39,.55)',
    backgroundImage: undefined,
    backgroundColor: '#5a1822',
    padding: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBrand: { color: colors.gold, fontSize: 7, letterSpacing: 3, marginTop: 10, marginBottom: 14 },
  previewText: { color: colors.cream, fontFamily: 'serif', fontStyle: 'italic', fontSize: 18, lineHeight: 25, textAlign: 'center' },
  previewMeta: { color: colors.gold, fontSize: 9, letterSpacing: 1, marginTop: 14, textAlign: 'center' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  photoBtn: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14 },
  photoBtnText: { color: colors.gold, fontSize: 11 },
  thumb: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.gold },
  signHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  clearSign: { color: colors.spice, fontSize: 10 },
  field: { marginBottom: 14 },
  fieldLabel: { color: colors.gold, fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(243,233,220,.2)',
    color: colors.cream,
    fontSize: 13,
    paddingVertical: 8,
  },
  inputMultiline: { minHeight: 70, textAlignVertical: 'top' },
  primary: { backgroundColor: colors.gold, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 10 },
  primaryText: { color: '#221506', fontWeight: '700', fontSize: 13, letterSpacing: 1 },
  animatedBtn: { borderWidth: 1, borderColor: colors.gold, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 10, backgroundColor: 'rgba(201,162,39,.07)' },
  animatedTitle: { color: colors.gold, fontSize: 12, fontWeight: '700' },
  animatedHint: { color: colors.creamFaint, fontSize: 9, marginTop: 3 },
  secondary: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  secondaryText: { color: colors.creamDim, fontSize: 12 },
  disabled: { opacity: 0.4 },
  done: { color: colors.gold, fontSize: 11, textAlign: 'center', marginTop: 14 },
  foot: { color: colors.creamFaint, fontSize: 10, textAlign: 'center', lineHeight: 15, marginTop: 22 },
});
