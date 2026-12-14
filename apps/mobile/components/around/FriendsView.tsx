import { formatDistance, timeAgo, type DiscoverPet, type Match, type PendingGreetings, type WalkRequest } from "@proot/shared";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { PetAvatar } from "@/components/ProfileDrawer";
import { Badge, Button, c, Card, Chip, Empty, ErrorState, fonts, Loading, Notice, Photo, r, Screen, SectionLabel, SmallButton, ui } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { errorText, useResource } from "@/lib/hooks";
import { petToInput } from "@/lib/pets";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useSession } from "@/lib/session";

export function FriendsView({ header }: { header: ReactNode }) {
  const { pets, pet: activePet, savePet, user } = useSession();
  const [petId, setPetId] = useState(activePet?.id ?? pets[0]?.id ?? "");
  const browsing = pets.find((p) => p.id === petId) ?? pets[0];
  const discover = useResource<DiscoverPet[]>(() => api.discoverPets(browsing!.id), [browsing?.id], { enabled: Boolean(browsing) });
  const pending = useResource<PendingGreetings>(() => api.pendingGreetings(), [], { focus: true });
  const matches = useResource<Match[]>(() => api.listMatches(), [], { focus: true });
  const walkRequests = useResource<WalkRequest[]>(() => api.listWalkRequests(), [], { focus: true });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string; matchId?: string } | null>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);
  const [reportReason, setReportReason] = useState("Harassment or abusive behavior");
  const [reportNote, setReportNote] = useState("");
  const [moderationBusy, setModerationBusy] = useState(false);

  useRealtimeEvent("match:new", (m) => {
    matches.setData((list) => (list?.some((x) => x.id === m.id) ? list : [m, ...(list ?? [])]));
    pending.reload();
  });
  useRealtimeEvent("match:removed", (p) => matches.setData((list) => list?.filter((m) => m.id !== p.id)));
  useRealtimeEvent("message:new", (msg) => {
    matches.setData((list) =>
      list?.map((m) => (m.id === msg.matchId ? { ...m, lastMessage: msg, unreadCount: m.unreadCount + (msg.senderId === user?.id ? 0 : 1) } : m)),
    );
  });

  const reloadAll = () => Promise.all([discover.reload(), pending.reload(), matches.reload()]);

  async function greet(fromPetId: string, to: { id: string; name: string }, liked: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.greet({ fromPetId, toPetId: to.id, liked });
      discover.setData((list) => list?.filter((p) => p.id !== to.id));
      if (res.matched && res.match) {
        setMessage({ tone: "good", text: `${res.match.myPet.name} and ${res.match.theirPet.name} are friends now!`, matchId: res.match.id });
        matches.setData((list) => (list?.some((m) => m.id === res.match!.id) ? list : [res.match!, ...(list ?? [])]));
      } else if (liked) {
        setMessage({ tone: "good", text: `Said hi to ${to.name}. You’ll match if they say hi back.` });
      }
      pending.reload();
    } catch (err) {
      setMessage({ tone: "bad", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  async function toggleDiscoverable(value: boolean) {
    if (!browsing) return;
    try {
      await savePet({ ...petToInput(browsing), discoverable: value }, browsing.id);
    } catch (err) {
      setMessage({ tone: "bad", text: errorText(err) });
    }
  }

  async function reportUser() {
    if (!reportTarget) return;
    setModerationBusy(true);
    try {
      await api.reportContent({
        targetType: "USER",
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportNote.trim(),
      });
      setMessage({ tone: "good", text: `Report submitted for ${reportTarget.name}.` });
      setReportTarget(null);
      setReportNote("");
    } catch (err) {
      setMessage({ tone: "bad", text: errorText(err) });
    } finally {
      setModerationBusy(false);
    }
  }

  async function blockUser(target: { id: string; name: string }) {
    if (!(await confirm(`Block ${target.name}?`, "They will be blocked from interacting with you.", "Block"))) return;
    setModerationBusy(true);
    try {
      await api.blockUser({ blockedId: target.id });
      setMessage({ tone: "good", text: `${target.name} was blocked.` });
      matches.setData((list) => list?.filter((match) => match.otherUser.id !== target.id));
      discover.setData((list) => list?.filter((pet) => pet.ownerName !== target.name));
      pending.setData((value) => value ? {
        incoming: value.incoming.filter((pet) => pet.ownerName !== target.name),
        outgoing: value.outgoing.filter((pet) => pet.ownerName !== target.name),
      } : value);
    } catch (err) {
      setMessage({ tone: "bad", text: errorText(err) });
    } finally {
      setModerationBusy(false);
    }
  }

  async function askForWalk(match: Match) {
    if (!activePet) return;
    setModerationBusy(true);
    setMessage(null);
    try {
      await api.createWalkRequest({
        targetUserId: match.otherUser.id,
        petId: activePet.id,
        proposedTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        locationLabel: user?.city || "Meet in the neighbourhood",
      });
      setMessage({ tone: "good", text: `Walk request sent to ${match.otherUser.name}.` });
      await walkRequests.reload();
    } catch (err) {
      setMessage({ tone: "bad", text: errorText(err) });
    } finally {
      setModerationBusy(false);
    }
  }

  async function respondToWalk(request: WalkRequest, status: "ACCEPTED" | "REJECTED") {
    setModerationBusy(true);
    setMessage(null);
    try {
      const updated = await api.respondToWalkRequest(request.id, status);
      await walkRequests.reload();
      if (status === "ACCEPTED" && updated.matchId) {
        router.push({ pathname: "/chat/[matchId]", params: { matchId: updated.matchId } });
      } else {
        setMessage({ tone: "good", text: status === "ACCEPTED" ? "Walk request accepted." : "Walk request rejected." });
      }
    } catch (err) {
      setMessage({ tone: "bad", text: errorText(err) });
    } finally {
      setModerationBusy(false);
    }
  }

  const next = discover.data?.[0];

  return (
    <Screen onRefresh={reloadAll}>
      {header}
      {pets.length > 1 ? (
        <View style={styles.petRow}>
          <Text style={ui.meta}>Browsing as</Text>
          {pets.map((p) => (
            <Pressable key={p.id} onPress={() => setPetId(p.id)} style={[styles.pet, p.id === browsing?.id && ui.pillOn]} accessibilityRole="radio" accessibilityState={{ selected: p.id === browsing?.id }}>
              <PetAvatar pet={p} size={24} />
              <Text style={[ui.pillText, p.id === browsing?.id && { color: c.brand }]}>{p.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {browsing ? (
        <View style={styles.switchRow}>
          <Text style={[ui.meta, { flex: 1 }]}>Show {browsing.name} to dogs nearby</Text>
          <Switch value={browsing.discoverable} onValueChange={toggleDiscoverable} trackColor={{ true: c.brand, false: c.lineStrong }} />
        </View>
      ) : null}

      {message ? (
        <Notice tone={message.tone}>
          {message.text}
          {message.matchId ? <Text style={ui.link} onPress={() => router.push({ pathname: "/chat/[matchId]", params: { matchId: message.matchId! } })}>  Say hello →</Text> : null}
        </Notice>
      ) : null}

      {walkRequests.data?.filter((request) => request.status === "PENDING" && request.targetUserId === user?.id).map((request) => (
        <Card key={request.id} style={{ padding: 14, gap: 6, marginBottom: 12 }}>
          <Text style={ui.title}>Walk request</Text>
          <Text style={ui.meta}>{request.requesterName ? `${request.requesterName} wants` : "Someone wants"} to walk at {request.locationLabel}.</Text>
          <View style={ui.row}>
            <SmallButton label="Reject" tone="bad" disabled={moderationBusy} onPress={() => respondToWalk(request, "REJECTED")} />
            <SmallButton label="Accept" tone="brand" disabled={moderationBusy} onPress={() => respondToWalk(request, "ACCEPTED")} />
          </View>
        </Card>
      ))}

      {reportTarget ? (
        <Card style={{ padding: 14, gap: 8, marginBottom: 12 }}>
          <Text style={ui.title}>Report {reportTarget.name}</Text>
          {["Harassment or abusive behavior", "Spam or scam", "Unsafe or illegal content", "Inappropriate pet content", "Other"].map((reason) => (
            <Pressable
              key={reason}
              onPress={() => setReportReason(reason)}
              style={[styles.reportReason, reportReason === reason && styles.reportReasonSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected: reportReason === reason }}
            >
              <Text style={[ui.body, reportReason === reason && { color: c.brand }]}>{reason}</Text>
            </Pressable>
          ))}
          <TextInput
            value={reportNote}
            onChangeText={setReportNote}
            placeholder="Optional note"
            placeholderTextColor={c.muted}
            style={[ui.input, { minHeight: 72, textAlignVertical: "top" }]}
            multiline
            maxLength={2000}
          />
          <View style={ui.row}>
            <Button variant="secondary" label="Cancel" onPress={() => setReportTarget(null)} disabled={moderationBusy} />
            <Button label={moderationBusy ? "Submitting…" : "Submit Report"} onPress={reportUser} disabled={moderationBusy} />
          </View>
        </Card>
      ) : null}

      {discover.loading ? <Loading /> : discover.error && !discover.data ? <ErrorState message={discover.error} onRetry={discover.reload} /> : null}
      {next && browsing ? (
        <Card>
          <View>
            <Photo uri={next.photoUrl} style={styles.tall} label={next.name} />
            {next.distanceKm != null ? <Chip style={ui.overlayChip}>{formatDistance(next.distanceKm)}</Chip> : null}
          </View>
          <View style={[ui.cardBody, { gap: 10 }]}>
            <Text style={[ui.title, { fontSize: 28, lineHeight: 32 }]}>{next.name}</Text>
            <Text style={ui.meta}>{[next.breed, next.age, next.sex].filter(Boolean).join(" · ")} · with {next.ownerName}</Text>
            {next.temperament.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{next.temperament.map((t) => <Chip key={t}>{t}</Chip>)}</View>
            ) : null}
            {next.bio ? <Text style={ui.body}>{next.bio}</Text> : null}
            {next.answer ? (
              <View style={styles.prompt}>
                <Text style={styles.promptQ}>{next.prompt}</Text>
                <Text style={styles.promptA}>“{next.answer}”</Text>
              </View>
            ) : null}
            <View style={[ui.row, { marginTop: 4 }]}>
              <Button variant="secondary" label="Not now" disabled={busy} onPress={() => greet(browsing.id, next, false)} />
              <Button label="Say hi" disabled={busy} onPress={() => greet(browsing.id, next, true)} />
            </View>
          </View>
        </Card>
      ) : discover.data ? (
        <Empty title="That’s the block for today." text="No new dogs nearby. Come back after a walk." action={<SmallButton label="Look again" onPress={discover.reload} />} />
      ) : null}

      {pending.data?.incoming.length ? <SectionLabel>Said hi to you</SectionLabel> : null}
      {pending.data?.incoming.map((p) => (
        <View key={`${p.id}-${p.toPetId}`} style={ui.listItem}>
          <Photo uri={p.photoUrl} style={styles.thumb} label={p.name[0]} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={ui.rowTitle}>{p.name} → {p.toPetName}</Text>
            <Text style={ui.meta}>{p.breed} · {p.ownerName}</Text>
          </View>
          <SmallButton label="Pass" disabled={busy} onPress={() => greet(p.toPetId, p, false)} />
          <SmallButton label="Hi back" tone="brand" disabled={busy} onPress={() => greet(p.toPetId, p, true)} />
        </View>
      ))}

      {pending.data?.outgoing.length ? <SectionLabel>Waiting on</SectionLabel> : null}
      {pending.data?.outgoing.map((p) => (
        <View key={`${p.id}-${p.fromPetId}`} style={ui.listItem}>
          <Photo uri={p.photoUrl} style={styles.thumb} label={p.name[0]} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={ui.rowTitle}>{p.name}</Text>
            <Text style={ui.meta}>{p.fromPetName} said hi · {p.ownerName}</Text>
          </View>
        </View>
      ))}

      <SectionLabel>Friends</SectionLabel>
      {matches.loading ? <Loading /> : matches.error && !matches.data ? <ErrorState message={matches.error} onRetry={matches.reload} /> : null}
      {matches.data?.length === 0 ? <Text style={ui.body}>No friends yet. Say hi to a dog above.</Text> : null}
      {matches.data?.map((m) => (
        <View key={m.id} style={{ marginBottom: 8 }}>
          <Pressable style={ui.listItem} onPress={() => router.push({ pathname: "/chat/[matchId]", params: { matchId: m.id } })} accessibilityRole="button">
            <Photo uri={m.theirPet.photoUrl} style={styles.thumb} label={m.theirPet.name[0]} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={ui.rowTitle}>{m.theirPet.name} & {m.myPet.name}</Text>
              <Text style={[ui.meta, m.unreadCount ? { color: c.ink, fontFamily: fonts.sansSemi } : null]} numberOfLines={1}>
                {m.lastMessage ? `${m.lastMessage.senderId === user?.id ? "You: " : ""}${m.lastMessage.body} · ${timeAgo(m.lastMessage.createdAt)}` : `With ${m.otherUser.name} · say hello`}
              </Text>
            </View>
            <Badge count={m.unreadCount} />
          </Pressable>
          <View style={[ui.row, { marginTop: 6 }]}>
            <SmallButton
              label="Ask for a Walk"
              tone="brand"
              disabled={moderationBusy}
              onPress={() => askForWalk(m)}
            />
            <SmallButton
              label="Report"
              disabled={moderationBusy}
              onPress={() => setReportTarget({ id: m.otherUser.id, name: m.otherUser.name })}
            />
            <SmallButton
              label="Block"
              tone="bad"
              disabled={moderationBusy}
              onPress={() => blockUser({ id: m.otherUser.id, name: m.otherUser.name })}
            />
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  petRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 10 },
  pet: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 3, paddingRight: 12, paddingVertical: 3, borderRadius: r.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  tall: { width: "100%", height: 320 },
  thumb: { width: 48, height: 48, borderRadius: 24 },
  reportReason: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: r.sm, borderWidth: 1, borderColor: c.line },
  reportReasonSelected: { borderColor: c.brand, backgroundColor: c.brandSoft },
  prompt: { padding: 14, borderLeftWidth: 3, borderLeftColor: c.accent, borderRadius: r.sm, backgroundColor: c.accentSoft },
  promptQ: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: c.ink },
  promptA: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: c.inkSoft, marginTop: 4 },
});
