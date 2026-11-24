import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Empty, PrimaryButton, Screen, SectionTitle, typography } from '../../components/ui';
import { listPlans, makeId, removePlan, savePlan } from '../../db/store';
import { colors, spacing } from '../../theme';
import type { Plan } from '../../types';

const planIdeas = [
  { title: 'Helado improvisado', time: '19:00', place: 'Heladería La Fiorentina', note: 'Elige tú el sabor' },
  { title: 'Cena en casa con velas', time: '21:00', place: 'Casa', note: 'Tú llevas el vino' },
  { title: 'Noche de cine', time: '21:30', place: 'Casa', note: 'La película la elige el otro' },
  { title: 'Paseo sin rumbo', time: '18:00', place: 'Centro', note: 'Sin mapa y sin prisa' },
  { title: 'Escapada de 24 horas', time: '09:00', place: 'Por decidir', note: 'Maleta hecha' },
  { title: 'Masaje en pareja', time: '18:30', place: 'Centro de masajes', note: 'Reserva para los dos' },
  { title: 'Desayuno a deshoras', time: '11:30', place: 'Cafetería de la esquina', note: 'Día libre' },
  { title: 'Noche distinta', time: '23:00', place: 'Motel Aurora', note: 'Solo los dos' },
];

export default function PlanesScreen() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ title: '', date: '', time: '', place: '', note: '', secret: false });

  const load = useCallback(async () => setPlans(await listPlans()), []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  function spin() {
    const idea = planIdeas[Math.floor(Math.random() * planIdeas.length)];
    setDraft({
      title: idea.title,
      date: '',
      time: idea.time,
      place: idea.place,
      note: idea.note,
      secret: false,
    });
    setAdding(true);
  }

  async function create() {
    if (!draft.title.trim() || !draft.date.trim()) return;
    const plan: Plan = {
      id: makeId(),
      title: draft.title.trim(),
      date: draft.date.trim(),
      time: draft.time.trim(),
      place: draft.place.trim(),
      note: draft.note.trim(),
      secret: draft.secret,
      status: 'preparando',
      createdAt: new Date().toISOString(),
    };
    await savePlan(plan);
    setDraft({ title: '', date: '', time: '', place: '', note: '', secret: false });
    setAdding(false);
    await load();
  }

  const upcoming = plans
    .filter((p) => new Date(`${p.date}T${p.time || '00:00'}`).getTime() >= now)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const daysLeft = upcoming
    ? Math.max(0, Math.ceil((new Date(`${upcoming.date}T${upcoming.time || '00:00'}`).getTime() - now) / 86_400_000))
    : null;

  async function howToGetThere(place: string) {
    const q = encodeURIComponent(place);
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
  }

  return (
    <Screen>
      <SectionTitle note="Qué, dónde y a qué hora os veis">Planes</SectionTitle>

      {upcoming && daysLeft !== null ? (
        <View style={styles.countdown}>
          <Text style={styles.countdownKicker}>Tu próximo plan</Text>
          <Text style={styles.countdownTitle}>{upcoming.title}</Text>
          <Text style={styles.countdownWhen}>{upcoming.date} · {upcoming.time || 'hora por decidir'}</Text>
          <View style={styles.days}>
            <Text style={styles.daysNumber}>{daysLeft}</Text>
            <Text style={styles.daysLabel}>días</Text>
          </View>
          {upcoming.place ? (
            <TouchableOpacity onPress={() => howToGetThere(upcoming.place)} style={styles.placeBtn}>
              <Ionicons name="navigate-outline" size={14} color={colors.gold} />
              <Text style={styles.placeText}>{upcoming.place} · cómo llegar</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <PrimaryButton label={adding ? 'Cancelar' : '+ Nuevo plan'} onPress={() => setAdding((v) => !v)} variant={adding ? 'outline' : 'gold'} />

      <TouchableOpacity onPress={spin} style={styles.spinBtn}>
        <Text style={styles.spinText}>Girar ruleta de planes</Text>
        <Text style={styles.spinHint}>Si no sabéis qué hacer, que decida el azar</Text>
      </TouchableOpacity>

      {adding ? (
        <View style={styles.form}>
          <Input label="Plan" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} placeholder="¿Vamos por un helado?" />
          <Input label="Día (AAAA-MM-DD)" value={draft.date} onChange={(v) => setDraft({ ...draft, date: v })} placeholder="2026-11-28" />
          <Input label="Hora" value={draft.time} onChange={(v) => setDraft({ ...draft, time: v })} placeholder="21:00" />
          <Input label="Lugar" value={draft.place} onChange={(v) => setDraft({ ...draft, place: v })} placeholder="Heladería La Fiorentina" />
          <Input label="Nota" value={draft.note} onChange={(v) => setDraft({ ...draft, note: v })} placeholder="Tú llevas el vino" />
          <TouchableOpacity
            onPress={() => setDraft({ ...draft, secret: !draft.secret })}
            style={styles.toggle}
          >
            <Text style={styles.toggleLabel}>Sorpresa: que no vea el detalle hasta el día</Text>
            <View style={[styles.switch, draft.secret && styles.switchOn]}>
              <View style={[styles.knob, draft.secret && styles.knobOn]} />
            </View>
          </TouchableOpacity>
          <PrimaryButton label="Crear plan" onPress={create} />
          <Text style={styles.shareNote}>El plan se guarda en este teléfono. Compártelo como postal-invitación para que la otra persona lo tenga.</Text>
        </View>
      ) : null}

      <SectionTitle note="Todos los que habéis quedado">Historial</SectionTitle>
      {plans.length === 0 ? (
        <Empty text="Todavía no hay planes. Crea el primero: una cena, un helado, una escapada…" />
      ) : (
        plans.map((plan) => (
          <Card key={plan.id}>
            <View style={styles.planRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.planTitle}>{plan.title}</Text>
                <Text style={styles.planMeta}>{plan.date} · {plan.time || 'sin hora'} · {plan.place || 'sin lugar'}</Text>
                {plan.note ? <Text style={styles.planNote}>{plan.note}</Text> : null}
              </View>
              {plan.secret ? <Ionicons name="eye-off-outline" size={16} color={colors.spice} /> : null}
            </View>
            <View style={styles.planActions}>
              {plan.place ? (
                <TouchableOpacity onPress={() => howToGetThere(plan.place)} style={styles.miniBtn}>
                  <Text style={styles.miniText}>Cómo llegar</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity onPress={() => removePlan(plan.id).then(load)} style={styles.miniBtn}>
                <Text style={styles.miniTextDanger}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.creamFaint}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  countdown: {
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    padding: 18,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  countdownKicker: { color: colors.gold, fontSize: 9, letterSpacing: 2, textTransform: 'uppercase' },
  countdownTitle: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 24, marginTop: 8, textAlign: 'center' },
  countdownWhen: { color: colors.creamFaint, fontSize: 11, marginTop: 4 },
  days: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 12 },
  daysNumber: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 42 },
  daysLabel: { color: colors.creamFaint, fontSize: 12, textTransform: 'uppercase', letterSpacing: 2 },
  placeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  placeText: { color: colors.gold, fontSize: 11 },
  spinBtn: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, marginTop: 8 },
  spinText: { color: colors.gold, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  spinHint: { color: colors.creamFaint, fontSize: 9, textAlign: 'center', marginTop: 3 },
  form: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 14, padding: 14, marginTop: 12 },
  field: { marginBottom: 12 },
  fieldLabel: { color: colors.gold, fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 5 },
  input: { borderBottomWidth: 1, borderBottomColor: 'rgba(243,233,220,.2)', color: colors.cream, fontSize: 13, paddingVertical: 7 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 10, marginBottom: 6 },
  toggleLabel: { color: colors.creamDim, fontSize: 11, flex: 1 },
  switch: { width: 30, height: 17, borderRadius: 999, backgroundColor: 'rgba(243,233,220,.15)', padding: 2 },
  switchOn: { backgroundColor: colors.gold },
  knob: { width: 13, height: 13, borderRadius: 7, backgroundColor: colors.cream },
  knobOn: { marginLeft: 13, backgroundColor: '#221506' },
  shareNote: { color: colors.creamFaint, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 10 },
  planRow: { flexDirection: 'row', alignItems: 'flex-start' },
  planTitle: { color: colors.cream, fontFamily: typography.displayFont, fontSize: 19 },
  planMeta: { color: colors.creamFaint, fontSize: 10, marginTop: 3 },
  planNote: { color: colors.creamDim, fontSize: 11, marginTop: 6 },
  planActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  miniBtn: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 },
  miniText: { color: colors.gold, fontSize: 9 },
  miniTextDanger: { color: colors.spice, fontSize: 9 },
});
