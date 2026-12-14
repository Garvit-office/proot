import { localDateKey, verdictTone, type MealAnalyzeResponse, type MealsResponse } from "@proot/shared";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { PetAvatar } from "@/components/ProfileDrawer";
import { Button, c, Card, Chip, Empty, ErrorState, fonts, Loading, Notice, PageHead, r, Screen, SectionLabel, SmallButton, ui } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { formatTime } from "@/lib/format";
import { errorText, useResource } from "@/lib/hooks";
import { pickPhoto } from "@/lib/photo";
import { api, useSession } from "@/lib/session";

export default function BowlScreen() {
  const { pet, pets, selectPet } = useSession();
  const [photo, setPhoto] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [result, setResult] = useState<MealAnalyzeResponse | null>(null);
  const [busy, setBusy] = useState<"analyze" | "save" | string | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const day = localDateKey();
  const meals = useResource<MealsResponse>(
    () => api.listMeals(pet!.id, day, new Date().getTimezoneOffset()),
    [pet?.id, day],
    { focus: true, enabled: Boolean(pet) },
  );

  async function choose(source: "camera" | "library") {
    setError("");
    try {
      const shot = await pickPhoto(source, { maxSize: 1280, compress: 0.75 });
      if (shot) {
        setPhoto(shot);
        setResult(null);
      }
    } catch (err) {
      setError(errorText(err, "Couldn’t read that photo."));
    }
  }

  async function analyze() {
    if (!pet) return;
    if (!photo && !label.trim()) return setError("Add a photo or type what’s in the bowl.");
    setBusy("analyze");
    setError("");
    setSaved("");
    try {
      setResult(await api.analyzeMeal({ petId: pet.id, photo, label: label.trim() || undefined }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!pet || !result) return;
    setBusy("save");
    setError("");
    try {
      const meal = await api.saveMeal({ ...result.analysis, petId: pet.id, source: result.source, imageId: result.imageId });
      setSaved(`Logged ${meal.label} for ${pet.name}.`);
      setResult(null);
      setPhoto(null);
      setLabel("");
      await meals.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string, name: string) {
    if (!(await confirm(`Delete “${name}”?`, "It’s removed from today’s total.", "Delete"))) return;
    setBusy(id);
    try {
      await api.deleteMeal(id);
      await meals.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  if (!pet) return <Loading />;
  const data = meals.data;
  const pct = data && data.targetKcal ? Math.min(1, data.totalKcal / data.targetKcal) : 0;
  const a = result?.analysis;

  return (
    <Screen onRefresh={meals.reload}>
      <PageHead
        eyebrow="Nutrition"
        title="Photograph dinner first."
        lede={`Snap the bowl before ${pet.name} eats, or just type it. Guidance only — not veterinary advice.`}
      />

      {pets.length > 1 ? (
        <View style={styles.pets}>
          {pets.map((p) => (
            <Pressable key={p.id} onPress={() => selectPet(p.id)} style={[styles.pet, p.id === pet.id && ui.pillOn]} accessibilityRole="radio" accessibilityState={{ selected: p.id === pet.id }}>
              <PetAvatar pet={p} size={24} />
              <Text style={[ui.pillText, p.id === pet.id && { color: c.brand }]}>{p.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {photo ? (
        <Card>
          <Image source={{ uri: photo }} style={ui.cardImage} />
          <View style={[ui.cardBody, { flexDirection: "row", gap: 8 }]}>
            <SmallButton label="Retake" onPress={() => choose("camera")} />
            <SmallButton label="Library" onPress={() => choose("library")} />
            <SmallButton label="Remove" tone="bad" onPress={() => { setPhoto(null); setResult(null); }} />
          </View>
        </Card>
      ) : (
        <Pressable style={({ pressed }) => [styles.dropzone, pressed && { backgroundColor: c.brandSoft }]} onPress={() => choose("camera")} accessibilityRole="button">
          <Text style={styles.dropIcon}>📷</Text>
          <Text style={styles.dropTitle}>Open camera</Text>
          <Text style={ui.link} onPress={() => choose("library")}>Or choose a photo from your library</Text>
        </Pressable>
      )}

      <TextInput
        value={label}
        onChangeText={setLabel}
        placeholder="What’s in the bowl? (optional with a photo)"
        placeholderTextColor={c.muted}
        style={[ui.input, { marginTop: 12, marginBottom: 12 }]}
        maxLength={120}
        returnKeyType="done"
      />
      {error ? <Notice>{error}</Notice> : null}
      {saved ? <Notice tone="good">{saved}</Notice> : null}
      {!result ? (
        <View style={ui.row}>
          <Button label={busy === "analyze" ? "Checking…" : "Check this meal"} onPress={analyze} disabled={busy === "analyze" || (!photo && !label.trim())} />
        </View>
      ) : null}

      {a && result ? (
        <Card style={{ marginTop: 16 }}>
          <View style={[ui.cardBody, { gap: 10 }]}>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Chip tone={verdictTone[a.verdict]}>{a.verdict}</Chip>
              <Chip tone={result.source === "ai" ? "brand" : "neutral"}>{result.source === "ai" ? "AI review" : "Estimate"}</Chip>
            </View>
            <Text style={ui.title}>{a.label}</Text>
            <View style={styles.macros}>
              <Macro value={`${a.kcal}`} label="kcal" />
              <Macro value={`${a.proteinG} g`} label="protein" />
              <Macro value={`${a.fatG} g`} label="fat" />
            </View>
            <Text style={ui.body}>{a.notes}</Text>
            {result.source === "rules" ? <Text style={ui.meta}>Rough estimate from the meal name — check the label for exact numbers.</Text> : null}
            <View style={ui.row}>
              <Button variant="secondary" label="Discard" onPress={() => setResult(null)} />
              <Button
                label={busy === "save" ? "Saving…" : a.verdict === "Skip" ? "Log anyway" : `Log for ${pet.name}`}
                variant={a.verdict === "Skip" ? "secondary" : "primary"}
                onPress={save}
                disabled={busy === "save"}
              />
            </View>
          </View>
        </Card>
      ) : null}

      <SectionLabel>Today</SectionLabel>
      {meals.loading ? <Loading /> : meals.error && !data ? <ErrorState message={meals.error} onRetry={meals.reload} /> : null}
      {data ? (
        <>
          <Text style={styles.total}>
            {data.totalKcal} <Text style={ui.meta}>of {data.targetKcal} kcal · {data.items.length} meal{data.items.length === 1 ? "" : "s"}</Text>
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: data.totalKcal > data.targetKcal ? c.bad : c.good }]} />
          </View>
          {data.items.length === 0 ? <Empty title="Nothing logged yet today." /> : null}
          {data.items.map((m) => (
            <View key={m.id} style={ui.listItem}>
              {m.imageUrl ? <Image source={{ uri: m.imageUrl }} style={styles.thumb} /> : null}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={ui.rowTitle}>{m.label}</Text>
                <Text style={ui.meta}>{formatTime(m.eatenAt)} · {m.kcal} kcal · {m.source === "ai" ? "AI review" : "Estimate"}</Text>
              </View>
              <Chip tone={verdictTone[m.verdict]}>{m.verdict}</Chip>
              <Pressable onPress={() => remove(m.id, m.label)} disabled={busy === m.id} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${m.label}`}>
                <Text style={[ui.meta, { color: c.bad, fontSize: 16 }]}>✕</Text>
              </Pressable>
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

function Macro({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.macro}>
      <Text style={styles.macroValue}>{value}</Text>
      <Text style={ui.meta}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pets: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  pet: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 3, paddingRight: 12, paddingVertical: 3, borderRadius: r.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface },
  dropzone: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 28,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: c.lineStrong,
    borderRadius: r.md,
    backgroundColor: c.surface,
  },
  dropIcon: { fontSize: 26, marginBottom: 4 },
  dropTitle: { fontFamily: fonts.sansSemi, fontSize: 16, color: c.ink },
  macros: { flexDirection: "row", gap: 8 },
  macro: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: r.sm, backgroundColor: c.bg },
  macroValue: { fontFamily: fonts.sansBold, fontSize: 16, color: c.ink },
  total: { fontFamily: fonts.headingHeavy, fontSize: 40, letterSpacing: -1, color: c.ink, marginBottom: 8 },
  track: { height: 8, borderRadius: 4, backgroundColor: c.surface2, overflow: "hidden", marginBottom: 14 },
  fill: { height: 8, borderRadius: 4 },
  thumb: { width: 44, height: 44, borderRadius: r.sm },
});
