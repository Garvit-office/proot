import { LOGGABLE_ACTIVITY_TYPES, localDateKey, type ActivityInput, type ActivityResponse, type ActivityType } from "@proot/shared";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PetAvatar } from "@/components/ProfileDrawer";
import { Button, c, Card, Empty, ErrorState, Field, fonts, Loading, Notice, Pills, r, Screen, SectionLabel, ui } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { formatTime } from "@/lib/format";
import { errorText, useResource } from "@/lib/hooks";
import { api, useSession } from "@/lib/session";

type Loggable = (typeof LOGGABLE_ACTIVITY_TYPES)[number];

const dotColor: Record<ActivityType, string> = { Walk: c.brand, Meal: c.accent, Play: c.warn, Care: c.info, Sleep: c.calm, Park: c.good, Event: c.accentInk };
const defaultTitle: Record<Loggable, string> = { Walk: "Walk", Play: "Play time", Sleep: "Nap", Care: "Grooming" };

function pastDays(count: number) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    return { key: localDateKey(d), label: i === 0 ? "Today" : i === 1 ? "Yesterday" : d.toLocaleDateString([], { weekday: "short", day: "numeric" }) };
  });
}

export default function ActivityScreen() {
  const { pet, pets, selectPet } = useSession();
  const days = useMemo(() => pastDays(7), []);
  const [day, setDay] = useState(days[0].key);
  const activity = useResource<ActivityResponse>(
    () => api.listActivity(pet!.id, { date: day, tzOffset: new Date().getTimezoneOffset() }),
    [pet?.id, day],
    { enabled: Boolean(pet) },
  );
  const [type, setType] = useState<Loggable>("Walk");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [minutes, setMinutes] = useState("");
  const [km, setKm] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function log() {
    if (!pet) return;
    const durationMin = minutes ? Number(minutes) : null;
    const distanceKm = type === "Walk" && km ? Number(km.replace(",", ".")) : null;
    if (durationMin !== null && (!Number.isFinite(durationMin) || durationMin <= 0)) return setError("Minutes should be a number.");
    if (distanceKm !== null && (!Number.isFinite(distanceKm) || distanceKm <= 0)) return setError("Distance should be a number of km.");
    const body: ActivityInput = { petId: pet.id, type, title: title.trim() || defaultTitle[type], detail: detail.trim() || undefined, durationMin, distanceKm };
    if (day !== days[0].key) body.occurredAt = new Date(`${day}T12:00:00`).toISOString();
    setBusy("log");
    setError("");
    try {
      await api.logActivity(body);
      setTitle("");
      setDetail("");
      setMinutes("");
      setKm("");
      await activity.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string, name: string) {
    if (!(await confirm(`Delete “${name}”?`, "It’s removed from the day’s summary.", "Delete"))) return;
    setBusy(id);
    try {
      await api.deleteActivity(id);
      await activity.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  if (!pet) return <Loading />;
  const s = activity.data?.summary;

  return (
    <Screen onRefresh={activity.reload}>
      {pets.length > 1 ? (
        <View style={styles.pets}>
          {pets.map((p) => (
            <Pressable key={p.id} onPress={() => selectPet(p.id)} style={[styles.pet, p.id === pet.id && ui.pillOn]}>
              <PetAvatar pet={p} size={24} />
              <Text style={[ui.pillText, p.id === pet.id && { color: c.brand }]}>{p.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Pills options={days.map((d) => d.key)} value={day} onChange={setDay} labels={Object.fromEntries(days.map((d) => [d.key, d.label]))} />

      {activity.loading ? <Loading /> : activity.error && !activity.data ? <ErrorState message={activity.error} onRetry={activity.reload} /> : null}
      {s ? (
        <View style={styles.stats}>
          <Stat label="Walk" value={`${s.walkKm.toFixed(1)} km`} meta={`${s.walkMin} min`} />
          <Stat label="Play" value={`${s.playMin} min`} />
          <Stat label="Sleep" value={`${s.sleepHours.toFixed(1)} h`} />
          <Stat label="Food" value={`${s.kcalIn} kcal`} />
        </View>
      ) : null}

      <SectionLabel>Log for {pet.name}</SectionLabel>
      <Card style={{ padding: 16 }}>
        <Pills options={LOGGABLE_ACTIVITY_TYPES} value={type} onChange={setType} />
        <Field label="Title" value={title} onChangeText={setTitle} placeholder={defaultTitle[type]} maxLength={80} />
        <View style={ui.row}>
          <View style={{ flex: 1 }}><Field label="Minutes" value={minutes} onChangeText={(v) => setMinutes(v.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={4} /></View>
          {type === "Walk" ? <View style={{ flex: 1 }}><Field label="Distance (km)" value={km} onChangeText={setKm} keyboardType="decimal-pad" maxLength={5} /></View> : null}
        </View>
        <Field label="Notes (optional)" value={detail} onChangeText={setDetail} maxLength={200} />
        {error ? <Notice>{error}</Notice> : null}
        <View style={ui.row}><Button label={busy === "log" ? "Saving…" : `Log ${type.toLowerCase()}`} onPress={log} disabled={busy === "log"} /></View>
      </Card>

      <SectionLabel>Timeline</SectionLabel>
      {activity.data?.items.length === 0 ? <Empty title="Nothing logged this day." /> : null}
      {activity.data?.items.map((item) => (
        <View key={item.id} style={ui.listItem}>
          <Text style={styles.time}>{formatTime(item.occurredAt)}</Text>
          <View style={[styles.dot, { backgroundColor: dotColor[item.type] ?? c.brand }]} />
          <View style={{ flex: 1 }}>
            <Text style={ui.rowTitle}>{item.title}</Text>
            <Text style={ui.meta}>
              {[item.type, item.distanceKm != null ? `${item.distanceKm} km` : "", item.durationMin != null ? `${item.durationMin} min` : "", item.kcal != null ? `${item.kcal} kcal` : "", item.detail].filter(Boolean).join(" · ")}
            </Text>
          </View>
          {item.source === "activity" && (LOGGABLE_ACTIVITY_TYPES as readonly string[]).includes(item.type) ? (
            <Pressable onPress={() => remove(item.id, item.title)} disabled={busy === item.id} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${item.title}`}>
              <Text style={[ui.meta, { color: c.bad, fontSize: 16 }]}>✕</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </Screen>
  );
}

function Stat({ label, value, meta }: { label: string; value: string; meta?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {meta ? <Text style={ui.meta}>{meta}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pets: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  pet: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 3, paddingRight: 12, paddingVertical: 3, borderRadius: r.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: { flexBasis: "47%", flexGrow: 1, padding: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: r.sm + 4 },
  statLabel: { fontFamily: fonts.sansSemi, fontSize: 10.5, letterSpacing: 1, textTransform: "uppercase", color: c.muted },
  statValue: { fontFamily: fonts.headingHeavy, fontSize: 21, letterSpacing: -0.4, color: c.ink, marginVertical: 2 },
  time: { width: 58, fontFamily: fonts.sansSemi, fontSize: 12.5, color: c.muted },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
