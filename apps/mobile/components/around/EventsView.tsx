import { canManageEvents, formatDistance, type EventRecord, type EventsResponse } from "@proot/shared";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Button, Card, Chip, Empty, ErrorState, Loading, Notice, Photo, Screen, ui } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { errorText, useResource } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useNear, useSession } from "@/lib/session";

export function spotsChip(e: EventRecord) {
  const full = e.capacity > 0 && e.rsvpCount >= e.capacity && !e.rsvped;
  const left = e.capacity ? Math.max(0, e.capacity - e.rsvpCount) : null;
  return {
    full,
    tone: full ? ("bad" as const) : left !== null && left <= 3 ? ("warn" as const) : ("brand" as const),
    text: left === null ? `${e.rsvpCount} going` : full ? "Full" : `${left} of ${e.capacity} left`,
  };
}

/** Toggle an RSVP, returning the updated event. */
export function useRsvp(onUpdated: (e: EventRecord) => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  async function toggle(e: EventRecord) {
    setBusy(e.id);
    setError("");
    try {
      onUpdated(e.rsvped ? await api.cancelRsvp(e.id) : await api.rsvp(e.id));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }
  return { busy, error, toggle };
}

export function EventsView({ header }: { header: ReactNode }) {
  const { user } = useSession();
  const near = useNear();
  const events = useResource<EventsResponse>(() => api.listEvents(near), [near?.lat, near?.lng], { focus: true });
  const replace = (e: EventRecord) => events.setData((d) => d && { ...d, visible: d.visible.map((x) => (x.id === e.id ? { ...e, distanceKm: x.distanceKm } : x)) });
  const rsvp = useRsvp(replace);

  useRealtimeEvent("event:updated", (p) => {
    if (p.deleted) events.setData((d) => d && { ...d, visible: d.visible.filter((x) => x.id !== p.id) });
    else if (events.data?.visible.some((x) => x.id === p.id)) events.setData((d) => d && { ...d, visible: d.visible.map((x) => (x.id === p.id ? { ...x, rsvpCount: p.rsvpCount } : x)) });
    else events.reload(); // a newly published event
  });

  return (
    <Screen onRefresh={events.reload}>
      {header}
      {canManageEvents(user?.role) ? (
        <View style={[ui.row, { marginBottom: 14 }]}><Button variant="secondary" label="Manage your events" onPress={() => router.push("/manage-events")} /></View>
      ) : null}
      {rsvp.error ? <Notice>{rsvp.error}</Notice> : null}
      {events.loading ? <Loading /> : events.error && !events.data ? <ErrorState message={events.error} onRetry={events.reload} /> : null}
      {events.data?.visible.length === 0 ? <Empty title="Nothing on yet." text="New meetups show up here as soon as they’re published." /> : null}
      {events.data?.visible.map((e) => {
        const spots = spotsChip(e);
        return (
          <Pressable key={e.id} onPress={() => router.push({ pathname: "/events/[id]", params: { id: e.id } })} accessibilityRole="button">
            <Card>
              {e.imageUrl ? <Photo uri={e.imageUrl} style={[ui.cardImage, { height: 150 }]} /> : null}
              <View style={[ui.cardBody, { gap: 6 }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                  <Text style={[ui.title, { flex: 1 }]}>{e.title}</Text>
                  <Chip tone={spots.tone}>{spots.text}</Chip>
                </View>
                <Text style={ui.meta}>{formatWhen(e.startsAt)} · {e.location}{e.distanceKm != null ? ` · ${formatDistance(e.distanceKm)}` : ""}</Text>
                <Text style={ui.body} numberOfLines={3}>{e.description}</Text>
                <View style={[ui.row, { marginTop: 6 }]}>
                  <Button
                    variant={e.rsvped ? "secondary" : "primary"}
                    label={e.rsvped ? "Going ✓ · Cancel" : spots.full ? "Full" : "RSVP"}
                    disabled={rsvp.busy === e.id || spots.full}
                    onPress={() => rsvp.toggle(e)}
                  />
                </View>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
