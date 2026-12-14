import { formatDistance, timeAgo, type CheckinRecord, type ParkDetail } from "@proot/shared";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { PetAvatar } from "@/components/ProfileDrawer";
import { Button, c, Card, Chip, ErrorState, Loading, Notice, Photo, r, Screen, SectionLabel, ui } from "@/components/ui";
import { errorText, useResource } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useSession } from "@/lib/session";

export default function ParkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pets, pet: activePet } = useSession();
  const { width } = useWindowDimensions();
  const park = useResource<ParkDetail>(() => api.getPark(id), [id]);
  const current = useResource<CheckinRecord | null>(() => api.currentCheckin(), []);
  const [petId, setPetId] = useState(activePet?.id ?? pets[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Counts arrive live; refetch the list of who's there when they change.
  useRealtimeEvent("park:presence", (p) => {
    if (p.parkId !== id) return;
    park.setData((d) => (d ? { ...d, dogsNow: p.dogsNow } : d));
    park.reload();
  });

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await Promise.all([park.reload(), current.reload()]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const p = park.data;
  if (park.loading) return <Loading />;
  if (!p) return <ErrorState message={park.error || "Park not found."} onRetry={park.reload} />;
  const elsewhere = current.data && current.data.parkId !== p.id ? current.data : null;

  return (
    <Screen onRefresh={() => Promise.all([park.reload(), current.reload()])} contentStyle={{ paddingTop: 0, paddingHorizontal: 0 }}>
      <Stack.Screen options={{ title: p.name }} />
      <Photo uri={p.imageUrl} style={{ width, height: width * 0.55 }} label={p.name} />
      <View style={{ padding: 20, gap: 8 }}>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Chip tone={p.dogsNow ? "good" : "neutral"}>● {p.dogsNow} dog{p.dogsNow === 1 ? "" : "s"} now</Chip>
          {p.checkedIn ? <Chip tone="accent">You’re here</Chip> : null}
        </View>
        <Text style={ui.h1}>{p.name}</Text>
        <Text style={ui.meta}>{[p.address, formatDistance(p.distanceKm)].filter(Boolean).join(" · ")}</Text>
        {p.hours ? <Text style={ui.meta}>Hours: {p.hours}</Text> : null}
        {p.description ? <Text style={ui.body}>{p.description}</Text> : null}
        {p.amenities.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{p.amenities.map((a) => <Chip key={a}>{a}</Chip>)}</View> : null}

        {error ? <Notice>{error}</Notice> : null}
        {p.checkedIn ? (
          <View style={[ui.row, { marginTop: 10 }]}><Button variant="secondary" label={busy ? "Checking out…" : "Check out"} disabled={busy} onPress={() => run(() => api.checkOut())} /></View>
        ) : (
          <Card style={{ padding: 14, gap: 10, marginTop: 10 }}>
            <Text style={ui.label}>Check in with</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {pets.map((pt) => (
                <Pressable key={pt.id} onPress={() => setPetId(pt.id)} style={[styles.pet, petId === pt.id && ui.pillOn]} accessibilityRole="radio" accessibilityState={{ selected: petId === pt.id }}>
                  <PetAvatar pet={pt} size={24} />
                  <Text style={[ui.pillText, petId === pt.id && { color: c.brand }]}>{pt.name}</Text>
                </Pressable>
              ))}
            </View>
            {elsewhere ? <Text style={ui.meta}>This checks you out of {elsewhere.parkName}.</Text> : null}
            <View style={ui.row}><Button label={busy ? "Checking in…" : "I’m here"} disabled={busy || !petId} onPress={() => run(() => api.checkIn(p.id, petId))} /></View>
          </Card>
        )}

        <SectionLabel>Here now</SectionLabel>
        {p.present.length === 0 ? <Text style={ui.body}>Nobody’s checked in right now.</Text> : null}
        {p.present.map((d, i) => (
          <View key={`${d.petId ?? "x"}-${i}`} style={ui.listItem}>
            <Photo uri={d.photoUrl} style={{ width: 44, height: 44, borderRadius: 22 }} label={d.petName[0]} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={ui.rowTitle}>{d.petName}</Text>
              <Text style={ui.meta}>with {d.ownerName} · {timeAgo(d.since)}</Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pet: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 3, paddingRight: 12, paddingVertical: 3, borderRadius: r.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface },
});
