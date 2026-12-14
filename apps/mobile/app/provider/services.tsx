import { formatDuration, rupees, type CareService } from "@proot/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button, Card, Chip, Empty, ErrorState, Loading, Notice, Photo, r, Screen, SmallButton, ui } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { errorText, useResource } from "@/lib/hooks";
import { api } from "@/lib/session";

export default function ProviderServicesScreen() {
  const list = useResource<CareService[]>(() => api.listServices({ mine: true }), [], { focus: true });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function run(id: string, action: () => Promise<unknown>) {
    setBusy(id);
    setError("");
    try {
      await action();
      await list.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  async function remove(s: CareService) {
    if (await confirm(`Delete “${s.title}”?`, "Reviews stay with past bookings. This can’t be undone.", "Delete")) run(s.id, () => api.deleteService(s.id));
  }

  return (
    <Screen onRefresh={list.reload}>
      <View style={ui.row}><Button label="+ New service" onPress={() => router.push("/provider/service-edit")} /></View>
      <View style={{ height: 12 }} />
      <SmallButton label="Booking requests →" onPress={() => router.push("/provider/bookings")} style={{ alignSelf: "flex-start", marginBottom: 12 }} />
      {error ? <Notice>{error}</Notice> : null}
      {list.loading ? <Loading /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : null}
      {list.data?.length === 0 ? <Empty title="No services yet." text="Add a walk, groom, or visit you offer." /> : null}
      {list.data?.map((s) => (
        <Card key={s.id} style={{ padding: 12, gap: 10 }}>
          <Pressable style={{ flexDirection: "row", gap: 12 }} onPress={() => router.push({ pathname: "/service/[id]", params: { id: s.id } })}>
            <Photo uri={s.imageUrl} style={{ width: 64, height: 64, borderRadius: r.sm }} label={s.category} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={ui.rowTitle}>{s.title}</Text>
              <Text style={ui.meta}>{rupees(s.pricePaise)} · {formatDuration(s.durationMin)} · {s.ratingCount ? `★ ${s.ratingAvg.toFixed(1)} (${s.ratingCount})` : "no reviews"}</Text>
              <Chip tone={s.isActive ? "good" : "warn"}>{s.isActive ? "Taking bookings" : "Paused"}</Chip>
            </View>
          </Pressable>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <SmallButton label="Edit" onPress={() => router.push({ pathname: "/provider/service-edit", params: { id: s.id } })} />
            <SmallButton label={s.isActive ? "Pause" : "Resume"} disabled={busy === s.id} onPress={() => run(s.id, () => api.updateService(s.id, { isActive: !s.isActive }))} />
            <SmallButton label="Delete" tone="bad" disabled={busy === s.id} onPress={() => remove(s)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
