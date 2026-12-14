import { formatDistance, timeAgo, type CheckinRecord, type Park } from "@proot/shared";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Card, Chip, Empty, ErrorState, Loading, Notice, Photo, r, Screen, SmallButton, ui } from "@/components/ui";
import { errorText, useResource } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useNear } from "@/lib/session";

export function ParksView({ header }: { header: ReactNode }) {
  const near = useNear();
  const parks = useResource<Park[]>(() => api.listParks(near), [near?.lat, near?.lng], { focus: true });
  const current = useResource<CheckinRecord | null>(() => api.currentCheckin(), [], { focus: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useRealtimeEvent("park:presence", (p) => {
    parks.setData((list) => list?.map((k) => (k.id === p.parkId ? { ...k, dogsNow: p.dogsNow } : k)));
  });

  async function checkOut() {
    setBusy(true);
    setError("");
    try {
      await api.checkOut();
      await Promise.all([current.reload(), parks.reload()]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const sorted = parks.data ? [...parks.data].sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)) : undefined;

  return (
    <Screen onRefresh={() => Promise.all([parks.reload(), current.reload()])}>
      {header}
      {!near ? <Notice tone="info">Turn on location in Account to sort parks by distance.</Notice> : null}
      {current.data ? (
        <Card style={{ padding: 14, gap: 6 }}>
          <Text style={ui.eyebrow}>Checked in</Text>
          <Text style={ui.title}>{current.data.parkName}</Text>
          <Text style={ui.meta}>Since {timeAgo(current.data.checkedInAt)}</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <SmallButton label="Who’s there" onPress={() => router.push({ pathname: "/parks/[id]", params: { id: current.data!.parkId } })} />
            <SmallButton label={busy ? "Checking out…" : "Check out"} tone="bad" disabled={busy} onPress={checkOut} />
          </View>
        </Card>
      ) : null}
      {error ? <Notice>{error}</Notice> : null}
      {parks.loading ? <Loading /> : parks.error && !parks.data ? <ErrorState message={parks.error} onRetry={parks.reload} /> : null}
      {sorted?.length === 0 ? <Empty title="No parks listed nearby yet." /> : null}
      {sorted?.map((p) => (
        <Pressable key={p.id} onPress={() => router.push({ pathname: "/parks/[id]", params: { id: p.id } })} style={ui.listItem} accessibilityRole="button">
          <Photo uri={p.imageUrl} style={{ width: 52, height: 52, borderRadius: r.sm }} label={p.name[0]} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={ui.rowTitle}>{p.name}</Text>
            <Text style={ui.meta}>{[formatDistance(p.distanceKm), p.hours].filter(Boolean).join(" · ")}</Text>
          </View>
          <Chip tone={p.checkedIn ? "accent" : p.dogsNow ? "good" : "neutral"}>{p.checkedIn ? "You’re here" : `● ${p.dogsNow} now`}</Chip>
        </Pressable>
      ))}
    </Screen>
  );
}
