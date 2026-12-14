import { canManageEvents, formatDistance, timeAgo, type EventDetail } from "@proot/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { spotsChip, useRsvp } from "@/components/around/EventsView";
import { Button, Card, Chip, ErrorState, Loading, Notice, Photo, Screen, SectionLabel, ui } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useSession } from "@/lib/session";

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const { width } = useWindowDimensions();
  const [now] = useState(Date.now);
  const event = useResource<EventDetail>(() => api.getEvent(id), [id]);
  const rsvp = useRsvp((e) => event.setData((d) => (d ? { ...d, ...e, attendees: d.attendees } : d)));

  useRealtimeEvent("event:updated", (p) => {
    if (p.id !== id) return;
    if (p.deleted || canManageEvents(user?.role)) event.reload();
    else event.setData((d) => (d ? { ...d, rsvpCount: p.rsvpCount } : d));
  });

  const e = event.data;
  if (event.loading) return <Loading />;
  if (!e) return <ErrorState message={event.error || "This event is no longer available."} onRetry={event.reload} />;
  const spots = spotsChip(e);
  const past = new Date(e.startsAt).getTime() < now;

  return (
    <Screen onRefresh={event.reload} contentStyle={e.imageUrl ? { paddingTop: 0, paddingHorizontal: 0 } : undefined}>
      <Stack.Screen options={{ title: e.title }} />
      {e.imageUrl ? <Photo uri={e.imageUrl} style={{ width, height: width * 0.55 }} /> : null}
      <View style={e.imageUrl ? { padding: 20, gap: 8 } : { gap: 8 }}>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Chip tone={spots.tone}>{spots.text}</Chip>
          {e.rsvped ? <Chip tone="good">You’re going</Chip> : null}
          {!e.published ? <Chip tone="warn">Draft</Chip> : null}
        </View>
        <Text style={ui.h1}>{e.title}</Text>
        <Text style={ui.meta}>{formatWhen(e.startsAt)}</Text>
        <Text style={ui.meta}>{e.location}{e.distanceKm != null ? ` · ${formatDistance(e.distanceKm)}` : ""}</Text>
        {e.managerName ? <Text style={ui.meta}>Hosted by {e.managerName}</Text> : null}
        <Text style={[ui.body, { marginTop: 6 }]}>{e.description}</Text>

        {rsvp.error ? <Notice>{rsvp.error}</Notice> : null}
        {past ? (
          <Notice tone="info">This event has already started.</Notice>
        ) : (
          <View style={[ui.row, { marginTop: 10 }]}>
            <Button
              variant={e.rsvped ? "secondary" : "primary"}
              label={e.rsvped ? "Cancel my RSVP" : spots.full ? "Full" : "RSVP"}
              disabled={rsvp.busy === e.id || spots.full}
              onPress={() => rsvp.toggle(e)}
            />
          </View>
        )}
        {canManageEvents(user?.role) && (user?.role === "ADMIN" || e.managerId === user?.id) ? (
          <View style={[ui.row, { marginTop: 8 }]}><Button variant="secondary" label="Manage events" onPress={() => router.push("/manage-events")} /></View>
        ) : null}

        {e.attendees.length ? (
          <>
            <SectionLabel>Attendees · {e.attendees.length}</SectionLabel>
            <Card style={{ padding: 4 }}>
              {e.attendees.map((a) => (
                <View key={a.userId} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10 }}>
                  <Photo uri={a.avatarUrl} style={{ width: 32, height: 32, borderRadius: 16 }} label={a.name[0]} />
                  <Text style={[ui.rowTitle, { flex: 1 }]}>{a.name}</Text>
                  <Text style={ui.meta}>{timeAgo(a.createdAt)}</Text>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
