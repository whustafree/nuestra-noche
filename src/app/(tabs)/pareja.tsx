import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { Ionicons } from '@expo/vector-icons';
import { Empty, SectionTitle, typography } from '../../components/ui';
import { quizQuestions } from '../../data/content';
import {
  clearQuizAnswers,
  dayKey,
  getDaily,
  getQuizAnswers,
  registerDailyActivity,
  saveQuizAnswer,
  setDailyAnswer,
} from '../../db/store';
import { quizScore, recommendGifts } from '../../gifts';
import { useApp } from '../../context/AppContext';
import { colors, spacing } from '../../theme';
import type { Budget, Member } from '../../types';

type Tab = 'encuesta' | 'regalos' | 'momento';

export default function ParejaScreen() {
  const [tab, setTab] = useState<Tab>('encuesta');
  const [member, setMember] = useState<Member>('yo');
  const [answers, setAnswers] = useState<Record<Member, Record<string, string>>>({ yo: {}, pareja: {} });
  const [qIndex, setQIndex] = useState(0);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [dailyYo, setDailyYo] = useState('');
  const [dailyPartner, setDailyPartner] = useState('');
  const [revealed, setRevealed] = useState(false);
  const { secretMode } = useApp();
  const shareCard = useRef<ComponentRef<typeof View> | null>(null);

  const load = useCallback(async () => {
    const [yo, pareja] = await Promise.all([getQuizAnswers('yo'), getQuizAnswers('pareja')]);
    setAnswers({ yo, pareja });
    const today = dayKey();
    const daily = await getDaily(today);
    setDailyYo(daily?.yo ?? '');
    setDailyPartner(daily?.pareja ?? '');
    setRevealed(Boolean(daily?.yo && daily?.pareja));
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const question = quizQuestions[qIndex];
  const answered = Object.keys(answers[member]).length;
  const score = useMemo(() => quizScore(answers), [answers]);
  const matches = useMemo(() => recommendGifts(answers, budget, 8), [answers, budget]);

  const dailyQuestion = useMemo(() => {
    const day = new Date().getDate();
    return quizQuestions[day % quizQuestions.length];
  }, []);

  async function answer(optionId: string) {
    await saveQuizAnswer(question.id, member, optionId);
    setAnswers((prev) => ({
      ...prev,
      [member]: { ...prev[member], [question.id]: optionId },
    }));
    const unanswered = quizQuestions.findIndex((q) => !answers[member][q.id] && q.id !== question.id);
    if (unanswered >= 0) setQIndex(unanswered);
    else if (qIndex < quizQuestions.length - 1) setQIndex(qIndex + 1);
  }

  async function saveDaily(which: Member) {
    const value = which === 'yo' ? dailyYo.trim() : dailyPartner.trim();
    if (!value) return;
    await setDailyAnswer(dayKey(), dailyQuestion.id, which, value);
    const daily = await getDaily(dayKey());
    if (daily?.yo && daily?.pareja) {
      setRevealed(true);
      await registerDailyActivity(dayKey());
    }
    await load();
  }

  async function shareImage() {
    if (!shareCard.current) return;
    try {
      const uri = await captureRef(shareCard, { format: 'png', width: 750 });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Nuestra Noche' });
    } catch {
      // compartir cancelado
    }
  }

  async function shareResults() {
    const lines = [
      'Nuestra Noche · Conoce a tu pareja',
      `Aciertos: ${score.hits} de ${score.total}`,
      ...matches.slice(0, 3).map((m) => `• ${m.gift.title}: ${m.reason}`),
    ];
    await Clipboard.setStringAsync(lines.join('\n'));
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle note="Para regalar mejor y quererse más">Conoce a tu pareja</SectionTitle>

      <View style={styles.tabs}>
        <TabButton active={tab === 'encuesta'} label="Encuesta" onPress={() => setTab('encuesta')} />
        <TabButton active={tab === 'regalos'} label="Regalos" onPress={() => setTab('regalos')} />
        <TabButton active={tab === 'momento'} label="Momento" onPress={() => setTab('momento')} />
      </View>

      {tab === 'encuesta' ? (
        <>
          <View style={styles.quotaRow}>
            <Text style={styles.quotaText}>{answered} de {quizQuestions.length} respondidas · {member === 'yo' ? 'Tú' : 'Tu pareja'}</Text>
            <View style={styles.quotaTrack}>
              <View style={[styles.quotaFill, { width: `${(answered / quizQuestions.length) * 100}%` }]} />
            </View>
          </View>

          <View style={styles.segment}>
            <TouchableOpacity onPress={() => setMember('yo')} style={[styles.segmentBtn, member === 'yo' && styles.segmentOn]}>
              <Text style={[styles.segmentText, member === 'yo' && styles.segmentTextOn]}>Yo respondo</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMember('pareja')} style={[styles.segmentBtn, member === 'pareja' && styles.segmentOn]}>
              <Text style={[styles.segmentText, member === 'pareja' && styles.segmentTextOn]}>Mi pareja</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.step}>PREGUNTA {qIndex + 1} DE {quizQuestions.length}</Text>
            <Text style={styles.question}>{question.text}</Text>
            {question.options.map((option) => {
              const chosen = answers[member][question.id] === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => answer(option.id)}
                  style={[styles.option, chosen && styles.optionOn]}
                >
                  <Text style={[styles.optionText, chosen && styles.optionTextOn]}>{option.label}</Text>
                  {chosen ? <Ionicons name="checkmark" size={16} color={colors.gold} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.navQuestions}>
            <TouchableOpacity disabled={qIndex === 0} onPress={() => setQIndex((i) => i - 1)}>
              <Text style={[styles.navText, qIndex === 0 && styles.navDisabled]}>← Anterior</Text>
            </TouchableOpacity>
            <TouchableOpacity disabled={qIndex === quizQuestions.length - 1} onPress={() => setQIndex((i) => i + 1)}>
              <Text style={[styles.navText, qIndex === quizQuestions.length - 1 && styles.navDisabled]}>Siguiente →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.result}>
            <Text style={styles.resultTitle}>Aciertos de momento</Text>
            <Text style={styles.resultNumber}>{score.hits} / {score.total}</Text>
            <Text style={styles.resultNote}>Solo se cuentan las preguntas respondidas por los dos.</Text>
          </View>

          {secretMode ? (
            <Text style={styles.secretNote}>🔒 Modo discreto activo: las respuestas no aparecen en las notificaciones.</Text>
          ) : null}

          <TouchableOpacity onPress={() => clearQuizAnswers().then(load)} style={styles.clearBtn}>
            <Text style={styles.clearText}>Borrar todas las respuestas</Text>
          </TouchableOpacity>
        </>
      ) : null}

      {tab === 'regalos' ? (
        <>
          <Text style={styles.intro}>
            El motor cruza lo que habéis contestado los dos y devuelve ideas concretas. Funciona sin internet y sin IA de pago.
          </Text>
          <View style={styles.tabs}>
            <BudgetChip label="Todos" active={budget === null} onPress={() => setBudget(null)} />
            <BudgetChip label="Menos de $20" active={budget === 'bajo'} onPress={() => setBudget('bajo')} />
            <BudgetChip label="$20–60" active={budget === 'medio'} onPress={() => setBudget('medio')} />
            <BudgetChip label="Más de $60" active={budget === 'alto'} onPress={() => setBudget('alto')} />
          </View>

          {matches.length === 0 ? (
            <Empty text="Responde algunas preguntas en la encuesta para recibir ideas de regalo a medida." />
          ) : (
            matches.map((m, i) => (
              <View key={m.gift.id} style={styles.gift}>
                <View style={styles.giftHead}>
                  <Text style={styles.giftRank}>{String(i + 1).padStart(2, '0')}</Text>
                  <Text style={styles.giftTitle}>{m.gift.title}</Text>
                  <Text style={styles.giftBudget}>{m.gift.budget === 'bajo' ? '$' : m.gift.budget === 'medio' ? '$$' : '$$$'}</Text>
                </View>
                <Text style={styles.giftDesc}>{m.gift.description}</Text>
                <Text style={styles.giftReason}>{m.reason}</Text>
              </View>
            ))
          )}

          <TouchableOpacity onPress={shareResults} style={styles.shareBtn}>
            <Text style={styles.shareText}>Compartir resultado (texto)</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={shareImage} style={styles.shareBtn}>
            <Text style={styles.shareText}>Compartir imagen bonita</Text>
          </TouchableOpacity>
        </>
      ) : null}

      {tab === 'momento' ? (
        <>
          <View style={styles.card}>
            <Text style={styles.step}>PREGUNTA DE HOY</Text>
            <Text style={styles.question}>{dailyQuestion.text}</Text>
            <Text style={styles.dailyHint}>Nadie ve la respuesta del otro hasta que ambos contestéis.</Text>

            <Text style={styles.fieldLabel}>Tu respuesta</Text>
            <TextInput
              style={styles.input}
              value={dailyYo}
              onChangeText={setDailyYo}
              placeholder="Escribe la tuya…"
              placeholderTextColor={colors.creamFaint}
            />
            <TouchableOpacity onPress={() => saveDaily('yo')} style={styles.smallBtn}>
              <Text style={styles.smallBtnText}>Guardar mi respuesta</Text>
            </TouchableOpacity>

            <Text style={[styles.fieldLabel, { marginTop: 18 }]}>Respuesta de tu pareja</Text>
            {revealed ? (
              <Text style={styles.partnerAnswer}>{dailyPartner || '—'}</Text>
            ) : (
              <TextInput
                style={styles.input}
                value={dailyPartner}
                onChangeText={setDailyPartner}
                placeholder="Que la escriba ella/él aquí…"
                placeholderTextColor={colors.creamFaint}
              />
            )}
            {!revealed ? (
              <TouchableOpacity onPress={() => saveDaily('pareja')} style={styles.smallBtn}>
                <Text style={styles.smallBtnText}>Guardar y desbloquear</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.revealed}>Ambas respuestas desbloqueadas ✓</Text>
            )}
          </View>
        </>
      ) : null}

      <View ref={shareCard} style={styles.shareCard} collapsable={false}>
        <Text style={styles.shareCardBrand}>NUESTRA NOCHE</Text>
        <Text style={styles.shareCardTitle}>Conoce a tu pareja</Text>
        <Text style={styles.shareCardScore}>{score.hits} / {score.total}</Text>
        <Text style={styles.shareCardSub}>preguntas en las que coincidís</Text>
        {matches.slice(0, 3).map((m, i) => (
          <Text key={m.gift.id} style={styles.shareCardGift}>
            {i + 1}. {m.gift.title}
          </Text>
        ))}
        <Text style={styles.shareCardFoot}>Hecho para los dos</Text>
      </View>
    </ScrollView>
  );
}

function TabButton({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.tabBtn, active && styles.tabOn]}>
      <Text style={[styles.tabText, active && styles.tabTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

function BudgetChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: spacing.lg, paddingTop: spacing.xl },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  tabBtn: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14 },
  tabOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  tabText: { color: colors.creamDim, fontSize: 11 },
  tabTextOn: { color: '#221506', fontWeight: '700' },
  quotaRow: { marginBottom: 12 },
  quotaText: { color: colors.creamDim, fontSize: 11 },
  quotaTrack: { height: 3, backgroundColor: 'rgba(243,233,220,.15)', borderRadius: 2, marginTop: 8, overflow: 'hidden' },
  quotaFill: { height: 3, backgroundColor: colors.gold },
  segment: { flexDirection: 'row', borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 3, marginBottom: 14 },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  segmentOn: { backgroundColor: colors.goldSoft },
  segmentText: { color: colors.creamDim, fontSize: 11 },
  segmentTextOn: { color: colors.gold, fontWeight: '700' },
  card: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 14, backgroundColor: colors.surface, padding: 16 },
  step: { color: colors.gold, fontSize: 9, letterSpacing: 2 },
  question: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 22, lineHeight: 28, marginTop: 8, marginBottom: 14 },
  option: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 },
  optionOn: { borderColor: colors.gold, backgroundColor: 'rgba(201,162,39,.08)' },
  optionText: { color: colors.creamDim, fontSize: 12 },
  optionTextOn: { color: colors.cream, fontWeight: '600' },
  navQuestions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  navText: { color: colors.gold, fontSize: 11 },
  navDisabled: { color: colors.creamFaint, opacity: 0.4 },
  result: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 14, padding: 16, marginTop: 16, alignItems: 'center' },
  resultTitle: { color: colors.creamDim, fontSize: 11 },
  resultNumber: { color: colors.gold, fontFamily: typography.displayFont, fontSize: 36, marginTop: 4 },
  resultNote: { color: colors.creamFaint, fontSize: 10, textAlign: 'center', marginTop: 4 },
  secretNote: { color: colors.creamFaint, fontSize: 10, textAlign: 'center', marginTop: 12 },
  clearBtn: { alignItems: 'center', marginTop: 18 },
  clearText: { color: colors.spice, fontSize: 10, textDecorationLine: 'underline' },
  intro: { color: colors.creamDim, fontSize: 11, lineHeight: 17, marginBottom: 12 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 11 },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.creamDim, fontSize: 10 },
  chipTextOn: { color: '#221506', fontWeight: '700' },
  gift: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 14, backgroundColor: colors.surface, padding: 14, marginBottom: 9 },
  giftHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  giftRank: { color: colors.gold, fontSize: 10, letterSpacing: 1 },
  giftTitle: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 19, flex: 1 },
  giftBudget: { color: colors.gold, fontSize: 10 },
  giftDesc: { color: colors.creamDim, fontSize: 11, lineHeight: 16, marginTop: 7 },
  giftReason: { color: colors.gold, fontSize: 10, marginTop: 8, fontStyle: 'italic' },
  shareBtn: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  shareText: { color: colors.gold, fontSize: 12, fontWeight: '600' },
  dailyHint: { color: colors.creamFaint, fontSize: 10, lineHeight: 15, marginBottom: 18 },
  fieldLabel: { color: colors.gold, fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 },
  input: { borderBottomWidth: 1, borderBottomColor: 'rgba(243,233,220,.2)', color: colors.cream, fontSize: 13, paddingVertical: 8 },
  smallBtn: { backgroundColor: colors.gold, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 12 },
  smallBtnText: { color: '#221506', fontWeight: '700', fontSize: 11 },
  partnerAnswer: { color: colors.cream, fontFamily: typography.displayFont, fontStyle: 'italic', fontSize: 17, marginTop: 4 },
  shareCard: {
    position: 'absolute',
    left: -2000,
    top: 0,
    width: 360,
    padding: 34,
    backgroundColor: '#3d1017',
    alignItems: 'center',
  },
  shareCardBrand: { color: colors.gold, fontSize: 10, letterSpacing: 4 },
  shareCardTitle: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 28, marginTop: 14 },
  shareCardScore: { color: colors.gold, fontFamily: typography.displayFont, fontSize: 48, marginTop: 10 },
  shareCardSub: { color: colors.creamDim, fontSize: 11, marginTop: 2 },
  shareCardGift: { color: colors.cream, fontSize: 13, marginTop: 12 },
  shareCardFoot: { color: colors.creamFaint, fontSize: 9, letterSpacing: 2, marginTop: 26 },
  revealed: { color: colors.gold, fontSize: 11, textAlign: 'center', marginTop: 12 },
});
