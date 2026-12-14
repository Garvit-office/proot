import { formatDistance, LOGGABLE_ACTIVITY_TYPES, localDateKey, rupees, type ActivityInput, type ActivityResponse, type CareService, type HomeResponse, type MealsResponse } from "@proot/shared";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { PetAvatar } from "@/components/ProfileDrawer";
import { Button, c, Card, Empty, ErrorState, Field, fonts, Loading, Notice, Pills, r, Screen, ui } from "@/components/ui";
import { formatTime, formatWhen } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useNear, useSession } from "@/lib/session";

type WeekDay = { key: string; label: string };

function getWeekDays(): WeekDay[] {
  const today = new Date();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index);
    return {
      key: localDateKey(date),
      label: index === 6 ? "Today" : date.toLocaleDateString([], { weekday: "short" }),
    };
  });
}

function arcPath(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const point = (angle: number) => ({
    x: cx + radius * Math.cos((angle * Math.PI) / 180),
    y: cy + radius * Math.sin((angle * Math.PI) / 180),
  });
  const start = point(startAngle);
  const end = point(endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

export default function TrackerScreen() {
  const { pet, pets, selectPet } = useSession();
  const HYDRATION_GOAL_ML = 2000;
  const [hydrationMl, setHydrationMl] = useState(0);
  const [sheet, setSheet] = useState<"meal" | "activity" | "vets" | null>(null);
  const [mealName, setMealName] = useState("");
  const [mealKcal, setMealKcal] = useState("");
  const [mealTime, setMealTime] = useState("");
  const [mealType, setMealType] = useState<"Breakfast" | "Lunch" | "Dinner" | "Snack">("Breakfast");
  const [activityType, setActivityType] = useState<(typeof LOGGABLE_ACTIVITY_TYPES)[number]>("Walk");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityMinutes, setActivityMinutes] = useState("");
  const [activityDistance, setActivityDistance] = useState("");
  const [formError, setFormError] = useState("");
  const [formBusy, setFormBusy] = useState(false);
  const [vets, setVets] = useState<CareService[]>([]);
  const todayKey = localDateKey();
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const home = useResource<HomeResponse>(() => api.home(pet!.id), [pet?.id], { focus: true, enabled: Boolean(pet) });
  const meals = useResource<MealsResponse>(
    () => api.listMeals(pet!.id, todayKey, new Date().getTimezoneOffset()),
    [pet?.id, todayKey],
    { focus: true, enabled: Boolean(pet) },
  );
  const activity = useResource<ActivityResponse>(
    () => api.listActivity(pet!.id, { days: 7, tzOffset: new Date().getTimezoneOffset() }),
    [pet?.id],
    { focus: true, enabled: Boolean(pet) },
  );
  const weekDays = getWeekDays();

  useRealtimeEvent("booking:updated", () => home.reload());

  useEffect(() => {
    if (!pet) return;
    const key = `proot.hydration.${pet.id}.${todayKey}`;
    const load = async () => {
      const stored = Platform.OS === "web"
        ? window.localStorage.getItem(key)
        : await SecureStore.getItemAsync(key);
      const value = Number(stored ?? 0);
      setHydrationMl(Number.isFinite(value) ? Math.max(0, value) : 0);
    };
    void load();
  }, [pet?.id, todayKey]);

  async function setHydration(nextMl: number) {
    if (!pet) return;
    const safe = Math.max(0, nextMl);
    setHydrationMl(safe);
    const key = `proot.hydration.${pet.id}.${todayKey}`;
    if (Platform.OS === "web") {
      window.localStorage.setItem(key, String(safe));
    } else {
      await SecureStore.setItemAsync(key, String(safe));
    }
  }

  async function addWater(amountMl: number) {
    await setHydration(hydrationMl + amountMl);
  }

  async function openSheet(next: "meal" | "activity" | "vets") {
    setFormError("");
    setSheet(next);
    if (next === "vets") {
      try {
        setVets(await api.listServices({ category: "Vet", sort: "rating", ...(nearLocation ?? {}) }));
      } catch (error) {
        setFormError(error instanceof Error ? error.message : "Couldn’t load nearby doctors.");
      }
    }
  }

  const nearLocation = useNear();

  async function saveMeal() {
    if (!pet) return;
    const kcal = Number(mealKcal);
    if (!mealName.trim()) return setFormError("Enter a food name.");
    if (!Number.isFinite(kcal) || kcal < 0) return setFormError("Enter a valid calorie amount.");
    setFormBusy(true);
    setFormError("");
    try {
      const now = new Date();
      const occurredAt = mealTime
        ? new Date(`${localDateKey(now)}T${mealTime}:00`).toISOString()
        : now.toISOString();
      await api.saveMeal({
        petId: pet.id,
        label: `${mealType}: ${mealName.trim()}`,
        kcal,
        proteinG: 0,
        fatG: 0,
        notes: "Logged manually from Tracker.",
        verdict: "Okay",
        source: "rules",
        eatenAt: occurredAt,
      });
      await Promise.all([meals.reload(), home.reload(), activity.reload()]);
      setMealName("");
      setMealKcal("");
      setMealTime("");
      setSheet(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Couldn’t save the meal.");
    } finally {
      setFormBusy(false);
    }
  }

  async function saveActivity() {
    if (!pet) return;
    if (!activityTitle.trim()) return setFormError("Enter an activity title.");
    const durationMin = activityMinutes ? Number(activityMinutes) : null;
    const distanceKm = activityType === "Walk" && activityDistance ? Number(activityDistance) : null;
    if (durationMin !== null && (!Number.isFinite(durationMin) || durationMin <= 0)) return setFormError("Minutes must be greater than zero.");
    if (distanceKm !== null && (!Number.isFinite(distanceKm) || distanceKm <= 0)) return setFormError("Distance must be greater than zero.");
    setFormBusy(true);
    setFormError("");
    try {
      const body: ActivityInput = {
        petId: pet.id,
        type: activityType,
        title: activityTitle.trim(),
        durationMin,
        distanceKm,
      };
      await api.logActivity(body);
      await Promise.all([activity.reload(), home.reload()]);
      setActivityTitle("");
      setActivityMinutes("");
      setActivityDistance("");
      setSheet(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Couldn’t log the activity.");
    } finally {
      setFormBusy(false);
    }
  }

  if (!pet) return <Loading />;

  const today = home.data?.today;
  const mealData = meals.data;
  const kcal = mealData?.totalKcal ?? today?.kcalIn ?? 0;
  const target = mealData?.targetKcal ?? today?.targetKcal ?? null;
  const progress = target && target > 0 ? Math.min(1, kcal / target) : 0;
  const greenProgress = Math.min(progress, 0.72);
  const goldProgress = Math.max(0, progress - 0.72);
  const proteinG = mealData?.items.reduce((sum, meal) => sum + meal.proteinG, 0) ?? 0;
  const fatG = mealData?.items.reduce((sum, meal) => sum + meal.fatG, 0) ?? 0;
  const macrosTotal = proteinG + fatG;
  const proteinShare = macrosTotal > 0 ? proteinG / macrosTotal : 0;
  const weekCounts = weekDays.map(({ key }) =>
    activity.data?.items.filter((item) => localDateKey(new Date(item.occurredAt)) === key).length ?? 0,
  );
  const activeDays = weekCounts.filter((count) => count > 0).length;
  const maxDayCount = Math.max(1, ...weekCounts);

  async function refresh() {
    await Promise.all([home.reload(), meals.reload(), activity.reload()]);
  }

  return (
    <Screen onRefresh={refresh} contentStyle={styles.content}>
      <Card style={styles.greetingCard}>
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingDate}>{dateLabel}</Text>
            <Text style={styles.greetingTitle}>{pet.name}’s daily tracker</Text>
            <Text style={styles.greetingSub}>Activity and nutrition in one place.</Text>
          </View>
          <Pressable
            onPress={() => pets.length > 1 && selectPet(pets[(pets.findIndex((item) => item.id === pet.id) + 1) % pets.length].id)}
            disabled={pets.length < 2}
            accessibilityRole={pets.length > 1 ? "button" : undefined}
            accessibilityLabel={pets.length > 1 ? "Switch pet" : `${pet.name}'s profile photo`}
          >
            <PetAvatar pet={pet} size={60} />
          </Pressable>
        </View>
      </Card>

      {pets.length > 1 ? (
        <View style={styles.petSwitch}>
          {pets.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => selectPet(item.id)}
              style={[styles.petOption, item.id === pet.id && styles.petOptionSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected: item.id === pet.id }}
            >
              <PetAvatar pet={item} size={22} />
              <Text style={styles.petOptionText}>{item.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {(home.error && !home.data) || (meals.error && !mealData) || (activity.error && !activity.data) ? (
        <ErrorState message={home.error || meals.error || activity.error} onRetry={() => { void refresh(); }} />
      ) : null}
      {(home.loading || meals.loading || activity.loading) && !home.data && !mealData ? <Loading /> : null}

      <Card style={styles.calorieCard}>
        <View style={styles.gauge}>
          <Svg width="100%" height="100%" viewBox="0 0 240 160">
            <Path d={arcPath(120, 124, 92, 150, 390)} fill="none" stroke="#E1E3DE" strokeWidth={18} strokeLinecap="round" />
            {greenProgress > 0 ? (
              <Path d={arcPath(120, 124, 92, 150, 150 + 240 * greenProgress)} fill="none" stroke={c.good} strokeWidth={18} strokeLinecap="round" />
            ) : null}
            {goldProgress > 0 ? (
              <Path d={arcPath(120, 124, 92, 150 + 240 * 0.72, 150 + 240 * progress)} fill="none" stroke="#D6AA4A" strokeWidth={18} strokeLinecap="round" />
            ) : null}
          </Svg>
          <View style={styles.gaugeCenter}>
            <PetAvatar pet={pet} size={38} />
            <Text style={styles.calorieCount}>
              {kcal}<Text style={styles.calorieTarget}> / {target ?? "—"}</Text>
            </Text>
            <Text style={styles.calorieUnit}>kcal</Text>
          </View>
        </View>
        <Text style={styles.calorieCaption}>
          {target == null
            ? "Daily calorie guide unavailable"
            : target > kcal
              ? `${target - kcal} kcal left today`
              : kcal > target
                ? `${kcal - target} kcal over today’s guide`
                : "Daily guide reached"}
        </Text>
        {target == null ? <Text style={styles.targetHint}>Complete pet details to get an estimated daily guide.</Text> : null}
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Macro balance</Text>
        <Text style={styles.sectionHint}>Today</Text>
      </View>
      <Card style={styles.macroCard}>
        {macrosTotal > 0 ? (
          <>
            <View style={styles.macroBar}>
              <View style={[styles.proteinFill, { flex: proteinShare }]} />
              <View style={[styles.fatFill, { flex: 1 - proteinShare }]} />
            </View>
            <View style={styles.macroLegend}>
              <View style={styles.macroLegendItem}>
                <View style={[styles.legendDot, { backgroundColor: c.good }]} />
                <Text style={styles.macroText}>Protein <Text style={styles.macroValue}>{proteinG} g</Text></Text>
              </View>
              <View style={styles.macroLegendItem}>
                <View style={[styles.legendDot, { backgroundColor: "#D6AA4A" }]} />
                <Text style={styles.macroText}>Fat <Text style={styles.macroValue}>{fatG} g</Text></Text>
              </View>
            </View>
            <Text style={styles.macroFootnote}>Carbohydrates aren’t included in the meal analysis.</Text>
          </>
        ) : (
          <Pressable onPress={() => router.push("/bowl")} accessibilityRole="button">
            <Text style={styles.emptyMacroTitle}>Log a meal to see macro estimates</Text>
            <Text style={ui.meta}>Protein and fat are calculated from meal entries.</Text>
          </Pressable>
        )}
      </Card>

      <View style={styles.hydrationRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Hydration</Text>
          <Text style={styles.hydrationHint}>{hydrationMl} / {HYDRATION_GOAL_ML} ml · {Math.min(4, Math.floor(hydrationMl / 250))} cups</Text>
        </View>
        <Pressable
          onPress={() => setHydration(0)}
          disabled={hydrationMl === 0}
          accessibilityRole="button"
          accessibilityLabel="Reset today's hydration"
        >
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      </View>
      <Card style={styles.hydrationCard}>
        <View style={styles.hydrationProgressTrack}>
          <View
            style={[
              styles.hydrationProgressFill,
              { width: `${Math.min(100, (hydrationMl / HYDRATION_GOAL_ML) * 100)}%` },
            ]}
          />
        </View>
        <View style={styles.hydrationActions}>
          {[100, 250, 500].map((amount) => (
            <Pressable
              key={amount}
              onPress={() => void addWater(amount)}
              style={({ pressed }) => [styles.hydrationButton, pressed && { opacity: 0.75 }]}
              accessibilityRole="button"
              accessibilityLabel={`Add ${amount} milliliters of water`}
            >
              <Text style={styles.hydrationButtonText}>+{amount} ml</Text>
            </Pressable>
          ))}
        </View>
      </Card>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today’s meals</Text>
        <Pressable onPress={() => openSheet("meal")} accessibilityRole="button">
          <Text style={styles.sectionLink}>＋ Add meal</Text>
        </Pressable>
      </View>
      {mealData?.items.length ? (
        <>
          {mealData.items.slice(0, 1).map((meal) => (
            <Pressable key={meal.id} onPress={() => router.push("/bowl")} accessibilityRole="button">
              <Card style={styles.featuredMeal}>
                {meal.imageUrl ? (
                  <Image source={{ uri: meal.imageUrl }} style={styles.featuredImage} accessibilityIgnoresInvertColors />
                ) : (
                  <View style={[styles.featuredImage, styles.mealImageFallback]}><Text style={styles.mealFallbackGlyph}>♡</Text></View>
                )}
                <View style={styles.mealInfo}>
                  <Text style={styles.mealLabel}>MEAL · {formatTime(meal.eatenAt)}</Text>
                  <Text style={styles.mealTitle} numberOfLines={1}>{meal.label}</Text>
                  <Text style={ui.meta}>{meal.verdict} · {meal.source === "ai" ? "Photo review" : "Estimate"}</Text>
                </View>
                <Text style={styles.mealCalories}>{meal.kcal} kcal</Text>
              </Card>
            </Pressable>
          ))}
          {mealData.items.length > 1 ? (
            <View style={styles.mealGrid}>
              {mealData.items.slice(1, 5).map((meal) => (
                <Pressable key={meal.id} onPress={() => router.push("/bowl")} style={{ flex: 1, minWidth: "46%" }} accessibilityRole="button">
                  <Card style={styles.smallMeal}>
                    <View style={styles.smallMealTop}>
                      {meal.imageUrl ? <Image source={{ uri: meal.imageUrl }} style={styles.smallMealImage} accessibilityIgnoresInvertColors /> : <Text style={styles.mealFallbackGlyph}>♡</Text>}
                      <Text style={styles.smallMealCalories}>{meal.kcal} kcal</Text>
                    </View>
                    <Text style={styles.mealTitle} numberOfLines={1}>{meal.label}</Text>
                    <Text style={ui.meta}>{formatTime(meal.eatenAt)} · {meal.verdict}</Text>
                  </Card>
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
      ) : mealData && !meals.loading ? (
        <Empty
          title="No meals logged yet."
          text="Add a photo of the bowl or enter a meal to start today’s nutrition log."
          action={<Button label="Add a meal" onPress={() => openSheet("meal")} />}
        />
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>7-day consistency</Text>
        <Text style={styles.activeDays}>{activeDays}/7 days</Text>
      </View>
      <Card style={styles.weekCard}>
        <View style={styles.weekBars}>
          {weekDays.map((day, index) => {
            const count = weekCounts[index];
            const height = count ? Math.max(26, (count / maxDayCount) * 90) : 12;
            return (
              <View key={day.key} style={styles.dayColumn}>
                <View style={styles.barArea}>
                  <View style={[styles.dayBar, { height, backgroundColor: count ? c.good : "#E8EEE8" }]} />
                </View>
                <Text style={[styles.dayLabel, index === 6 && styles.dayLabelToday]}>{day.label}</Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.weekFootnote}>Days with at least one logged meal or activity.</Text>
      </Card>

      {today ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today’s activity</Text>
            <Pressable onPress={() => router.push("/activity")} accessibilityRole="button">
              <Text style={styles.sectionLink}>Full journal →</Text>
            </Pressable>
          </View>
          <View style={styles.activityStrip}>
            <ActivityMetric label="Walk" value={`${today.walkKm.toFixed(1)} km`} note={`${today.walkMin} min`} />
            <ActivityMetric label="Play" value={`${today.playMin} min`} />
            <ActivityMetric label="Rest" value={`${today.sleepHours.toFixed(1)} h`} />
          </View>
        </>
      ) : null}

      {home.data?.nextBooking ? (
        <Pressable onPress={() => router.push("/bookings")} accessibilityRole="button">
          <Card style={styles.booking}>
            <Text style={styles.bookingEyebrow}>UP NEXT</Text>
            <Text style={ui.title}>{home.data.nextBooking.service.title}</Text>
            <Text style={ui.meta}>{formatWhen(home.data.nextBooking.startsAt)} · {home.data.nextBooking.provider.name}</Text>
          </Card>
        </Pressable>
      ) : null}

      <View style={styles.quickActions}>
        <Button label="Log activity" variant="secondary" onPress={() => openSheet("activity")} />
        <Button label="Open nutrition" onPress={() => router.push("/bowl")} />
      </View>
      <View style={{ marginTop: 10 }}>
        <Button label="Consult Veterinary Doctor" variant="secondary" onPress={() => openSheet("vets")} />
      </View>
      <Notice tone="info">Nutrition values are estimates for general guidance, not veterinary advice.</Notice>

      <Modal visible={sheet !== null} animationType="slide" transparent onRequestClose={() => setSheet(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {sheet === "meal" ? "Add a meal" : sheet === "activity" ? "Log activity" : "Doctors Near You"}
              </Text>
              <Pressable onPress={() => setSheet(null)} accessibilityRole="button" accessibilityLabel="Close sheet">
                <Text style={styles.sheetClose}>×</Text>
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
              {sheet === "meal" ? (
                <>
                  <Pills
                    options={["Breakfast", "Lunch", "Dinner", "Snack"] as const}
                    value={mealType}
                    onChange={setMealType}
                  />
                  <Field label="Food name" value={mealName} onChangeText={setMealName} placeholder="Chicken and rice" maxLength={120} />
                  <Field label="Calories" value={mealKcal} onChangeText={(value) => setMealKcal(value.replace(/[^0-9]/g, ""))} keyboardType="number-pad" placeholder="350" maxLength={5} />
                  <Field label="Meal time" value={mealTime} onChangeText={setMealTime} placeholder="18:30" maxLength={5} />
                  {formError ? <Notice tone="bad">{formError}</Notice> : null}
                  <Button label={formBusy ? "Saving…" : "Save meal"} onPress={saveMeal} disabled={formBusy} />
                </>
              ) : null}
              {sheet === "activity" ? (
                <>
                  <Pills
                    options={LOGGABLE_ACTIVITY_TYPES}
                    value={activityType}
                    onChange={setActivityType}
                  />
                  <Field label="Title" value={activityTitle} onChangeText={setActivityTitle} placeholder={`${activityType} with ${pet.name}`} maxLength={80} />
                  <Field label="Minutes" value={activityMinutes} onChangeText={(value) => setActivityMinutes(value.replace(/[^0-9]/g, ""))} keyboardType="number-pad" maxLength={4} />
                  {activityType === "Walk" ? (
                    <Field label="Distance (km)" value={activityDistance} onChangeText={setActivityDistance} keyboardType="decimal-pad" maxLength={5} />
                  ) : null}
                  {formError ? <Notice tone="bad">{formError}</Notice> : null}
                  <Button label={formBusy ? "Saving…" : `Log ${activityType.toLowerCase()}`} onPress={saveActivity} disabled={formBusy} />
                </>
              ) : null}
              {sheet === "vets" ? (
                <>
                  {formError ? <Notice tone="bad">{formError}</Notice> : null}
                  {vets.length === 0 && !formError ? <Text style={ui.meta}>No approved veterinary doctors nearby.</Text> : null}
                  {vets.map((vet) => (
                    <Card key={vet.id} style={styles.doctorCard}>
                      <Text style={styles.doctorName}>{vet.title}</Text>
                      <Text style={ui.meta}>{vet.category} · {vet.provider.name}</Text>
                      <Text style={ui.body}>{[vet.city, formatDistance(vet.distanceKm)].filter(Boolean).join(" · ")}</Text>
                      <Text style={ui.price}>{rupees(vet.pricePaise)} · {vet.durationMin} min</Text>
                      <Button label="Book Consultation" onPress={() => {
                        setSheet(null);
                        router.push({ pathname: "/book/[id]", params: { id: vet.id } });
                      }} />
                    </Card>
                  ))}
                </>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function ActivityMetric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={styles.activityMetric}>
      <Text style={styles.activityLabel}>{label}</Text>
      <Text style={styles.activityValue}>{value}</Text>
      {note ? <Text style={ui.meta}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 112 },
  greetingCard: { marginBottom: 14, padding: 18, borderRadius: 26, borderColor: "rgba(255,255,255,0.95)", backgroundColor: "rgba(255,255,255,0.72)" },
  greetingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  greetingDate: { fontFamily: fonts.sansSemi, fontSize: 10, letterSpacing: 1, textTransform: "uppercase", color: "#496653" },
  greetingTitle: { marginTop: 5, fontFamily: fonts.heading, fontSize: 24, letterSpacing: -0.5, color: "#29392F" },
  greetingSub: { marginTop: 4, fontFamily: fonts.sans, fontSize: 12, color: c.muted },
  petSwitch: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  petOption: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 5, paddingHorizontal: 10, borderWidth: 1, borderColor: c.line, borderRadius: r.pill, backgroundColor: "rgba(255,255,255,0.65)" },
  petOptionSelected: { borderColor: c.good, backgroundColor: "#E6EFE5" },
  petOptionText: { fontFamily: fonts.sansSemi, fontSize: 12, color: c.ink },
  calorieCard: { alignItems: "center", paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18, borderRadius: 28, borderColor: "rgba(255,255,255,0.95)", backgroundColor: "rgba(255,255,255,0.72)", shadowColor: "#2D4F3E", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 18 },
  gauge: { width: "100%", height: 164, alignItems: "center", justifyContent: "center" },
  gaugeCenter: { position: "absolute", top: 57, alignItems: "center", gap: 2 },
  calorieCount: { fontFamily: fonts.heading, fontSize: 26, letterSpacing: -0.5, color: "#29392F" },
  calorieTarget: { fontFamily: fonts.sansMedium, fontSize: 17, letterSpacing: 0, color: c.muted },
  calorieUnit: { fontFamily: fonts.sansMedium, fontSize: 14, color: "#29392F" },
  calorieCaption: { marginTop: -4, fontFamily: fonts.sansMedium, fontSize: 14, color: "#3C4B41", textAlign: "center" },
  targetHint: { marginTop: 6, fontFamily: fonts.sans, fontSize: 11, color: c.muted, textAlign: "center" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 20, marginBottom: 9 },
  sectionTitle: { fontFamily: fonts.sansSemi, fontSize: 16, letterSpacing: -0.2, color: "#29392F" },
  sectionHint: { fontFamily: fonts.sansMedium, fontSize: 11, color: c.muted },
  sectionLink: { fontFamily: fonts.sansSemi, fontSize: 12, color: c.good },
  macroCard: { padding: 12, borderRadius: 22, borderColor: "rgba(255,255,255,0.9)", backgroundColor: "rgba(255,255,255,0.62)" },
  macroBar: { height: 34, flexDirection: "row", overflow: "hidden", borderRadius: r.pill, backgroundColor: "#E8EEE8" },
  proteinFill: { backgroundColor: c.good },
  fatFill: { backgroundColor: "#D6AA4A" },
  macroLegend: { flexDirection: "row", justifyContent: "space-between", gap: 10, marginTop: 10 },
  macroLegendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  macroText: { fontFamily: fonts.sansMedium, fontSize: 12, color: "#405247" },
  macroValue: { fontFamily: fonts.sansSemi, color: "#29392F" },
  macroFootnote: { marginTop: 7, fontFamily: fonts.sans, fontSize: 10, color: c.muted },
  emptyMacroTitle: { marginBottom: 4, fontFamily: fonts.sansSemi, fontSize: 13, color: "#29392F" },
  hydrationRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18, padding: 12, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.58)" },
  hydrationHint: { marginTop: 3, fontFamily: fonts.sans, fontSize: 10, color: c.muted },
  resetText: { fontFamily: fonts.sansSemi, fontSize: 12, color: c.bad, paddingHorizontal: 8, paddingVertical: 6 },
  hydrationCard: { padding: 12, marginTop: 8, borderRadius: 22, borderColor: "rgba(255,255,255,0.9)", backgroundColor: "rgba(255,255,255,0.64)" },
  hydrationProgressTrack: { height: 10, overflow: "hidden", borderRadius: r.pill, backgroundColor: "#E5ECE8" },
  hydrationProgressFill: { height: "100%", borderRadius: r.pill, backgroundColor: c.info },
  hydrationActions: { flexDirection: "row", gap: 8, marginTop: 10 },
  hydrationButton: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 40, borderRadius: r.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.infoSoft },
  hydrationButtonText: { fontFamily: fonts.sansSemi, fontSize: 12, color: c.info },
  featuredMeal: { flexDirection: "row", alignItems: "center", gap: 11, padding: 10, borderRadius: 22, borderColor: "rgba(255,255,255,0.95)", backgroundColor: "rgba(255,255,255,0.72)", shadowColor: "#2D4F3E", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 12 },
  featuredImage: { width: 66, height: 66, borderRadius: 16, backgroundColor: "#E8EEE8" },
  mealImageFallback: { alignItems: "center", justifyContent: "center" },
  mealFallbackGlyph: { fontSize: 22, color: c.good },
  mealInfo: { flex: 1, gap: 4 },
  mealLabel: { fontFamily: fonts.sansSemi, fontSize: 8, letterSpacing: 1, color: "#61775F" },
  mealTitle: { fontFamily: fonts.sansSemi, fontSize: 13, color: "#29392F" },
  mealCalories: { fontFamily: fonts.sansMedium, fontSize: 12, color: "#29392F", textAlign: "right" },
  mealGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 9 },
  smallMeal: { padding: 11, borderRadius: 20, borderColor: "rgba(255,255,255,0.95)", backgroundColor: "rgba(255,255,255,0.7)", minHeight: 112 },
  smallMealTop: { minHeight: 32, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  smallMealImage: { width: 31, height: 31, borderRadius: 10, backgroundColor: "#E8EEE8" },
  smallMealCalories: { fontFamily: fonts.sansSemi, fontSize: 11, color: "#29392F" },
  activeDays: { fontFamily: fonts.sansSemi, fontSize: 11, color: c.good },
  weekCard: { padding: 12, borderRadius: 22, borderColor: "rgba(255,255,255,0.9)", backgroundColor: "rgba(255,255,255,0.64)" },
  weekBars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", gap: 8, height: 116 },
  dayColumn: { flex: 1, height: "100%", alignItems: "center", justifyContent: "flex-end", gap: 7 },
  barArea: { width: "100%", height: 92, alignItems: "center", justifyContent: "flex-end", borderBottomWidth: 1, borderBottomColor: "#DCE3D9" },
  dayBar: { width: "68%", maxWidth: 26, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  dayLabel: { fontFamily: fonts.sansMedium, fontSize: 9, color: c.muted },
  dayLabelToday: { fontFamily: fonts.sansBold, color: c.good },
  weekFootnote: { marginTop: 8, fontFamily: fonts.sans, fontSize: 10, color: c.muted, textAlign: "center" },
  activityStrip: { flexDirection: "row", gap: 8 },
  activityMetric: { flex: 1, gap: 4, padding: 11, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.68)", borderWidth: 1, borderColor: "rgba(255,255,255,0.95)" },
  activityLabel: { fontFamily: fonts.sansSemi, fontSize: 9, letterSpacing: 0.6, textTransform: "uppercase", color: c.muted },
  activityValue: { fontFamily: fonts.heading, fontSize: 16, color: "#29392F" },
  booking: { gap: 6, padding: 15, borderRadius: 20, marginTop: 14 },
  bookingEyebrow: { fontFamily: fonts.sansSemi, fontSize: 9, letterSpacing: 1, color: c.good },
  quickActions: { flexDirection: "row", gap: 9, marginTop: 14 },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(21,54,64,0.28)" },
  sheet: { maxHeight: "82%", paddingHorizontal: 18, paddingBottom: 18, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: c.bg, borderWidth: 1, borderColor: "rgba(255,255,255,0.95)" },
  sheetHandle: { alignSelf: "center", width: 44, height: 5, borderRadius: r.pill, marginTop: 10, marginBottom: 8, backgroundColor: c.lineStrong },
  sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sheetTitle: { fontFamily: fonts.heading, fontSize: 22, color: c.ink },
  sheetClose: { width: 38, height: 38, textAlign: "center", textAlignVertical: "center", fontFamily: fonts.sans, fontSize: 28, color: c.muted },
  doctorCard: { gap: 7, padding: 14, borderRadius: r.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  doctorName: { fontFamily: fonts.heading, fontSize: 16, color: c.ink },
});
