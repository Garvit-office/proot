import { timeAgo, type ChatMessage, type Match, type WalkRequest } from "@proot/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, c, ErrorState, fonts, Loading, Notice, Photo, r, SmallButton, ui } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { errorText } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useSession } from "@/lib/session";

export default function ChatScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { user } = useSession();
  const insets = useSafeAreaInsets();
  const [match, setMatch] = useState<Match | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>();
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [older, setOlder] = useState<"idle" | "loading" | "done">("idle");
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("Harassment or abusive behavior");
  const [reportNote, setReportNote] = useState("");
  const [moderationBusy, setModerationBusy] = useState(false);
  const [moderationMessage, setModerationMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [walkRequest, setWalkRequest] = useState<WalkRequest | null>(null);
  const list = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    let live = true;
    Promise.all([api.listMatches(), api.listMessages(matchId), api.listWalkRequests()])
      .then(([matches, msgs, walkRequests]) => {
        if (!live) return;
        const m = matches.find((x) => x.id === matchId) ?? null;
        if (!m) setLoadError("This chat is no longer available.");
        setMatch(m);
        if (m) setWalkRequest(walkRequests.find((request) => request.status === "PENDING" && request.targetUserId === user?.id && request.requesterUserId === m.otherUser.id) ?? null);
        setMessages(msgs);
        if (msgs.length < 50) setOlder("done");
        api.markMatchRead(matchId).catch(() => {});
      })
      .catch((err) => live && setLoadError(errorText(err)));
    return () => {
      live = false;
    };
  }, [matchId]);

  useRealtimeEvent("message:new", (msg) => {
    if (msg.matchId !== matchId) return;
    setMessages((cur) => (cur?.some((m) => m.id === msg.id) ? cur : [...(cur ?? []), msg]));
    if (msg.senderId !== user?.id) api.markMatchRead(matchId).catch(() => {});
  });
  useRealtimeEvent("match:removed", (p) => {
    if (p.id === matchId) {
      setLoadError("This friendship has ended.");
      setMatch(null);
    }
  });

  async function send() {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    setError("");
    try {
      const msg = await api.sendMessage(matchId, body);
      setText("");
      setMessages((cur) => (cur?.some((m) => m.id === msg.id) ? cur : [...(cur ?? []), msg]));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSending(false);
    }
  }

  async function loadOlder() {
    if (!messages?.length || older !== "idle") return;
    setOlder("loading");
    setError("");
    try {
      const earlier = await api.listMessages(matchId, messages[0].createdAt);
      setMessages((cur) => [...earlier.filter((e) => !cur?.some((m) => m.id === e.id)), ...(cur ?? [])]);
      setOlder(earlier.length < 50 ? "done" : "idle");
      setError("");
    } catch (err) {
      setOlder("idle");
      setError(errorText(err, "Couldn’t load earlier messages."));
    }
  }

  async function unmatch() {
    if (!match) return;
    if (!(await confirm(`Unfriend ${match.theirPet.name}?`, "Your chat history will be removed for both of you.", "Unfriend"))) return;
    try {
      await api.unmatch(matchId);
      router.back();
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function respondToWalk(status: "ACCEPTED" | "REJECTED") {
    if (!walkRequest) return;
    setModerationBusy(true);
    setModerationMessage(null);
    try {
      const updated = await api.respondToWalkRequest(walkRequest.id, status);
      setWalkRequest(null);
      if (status === "ACCEPTED" && updated.matchId) {
        router.replace({ pathname: "/chat/[matchId]", params: { matchId: updated.matchId } });
      } else {
        setModerationMessage({ tone: "good", text: "Walk request rejected." });
      }
    } catch (err) {
      setModerationMessage({ tone: "bad", text: errorText(err) });
    } finally {
      setModerationBusy(false);
    }
  }

  async function reportUser() {
    if (!match) return;
    setModerationBusy(true);
    setModerationMessage(null);
    try {
      await api.reportContent({
        targetType: "USER",
        targetId: match.otherUser.id,
        reason,
        details: reportNote.trim(),
      });
      setReportOpen(false);
      setReportNote("");
      setModerationMessage({ tone: "good", text: "Report submitted for review." });
    } catch (err) {
      setModerationMessage({ tone: "bad", text: errorText(err) });
    } finally {
      setModerationBusy(false);
    }
  }

  async function blockUser() {
    if (!match) return;
    if (!(await confirm(`Block ${match.otherUser.name}?`, "They will be blocked from interacting with you. This can be undone only from account controls.", "Block"))) return;
    setModerationBusy(true);
    setModerationMessage(null);
    try {
      await api.blockUser({ blockedId: match.otherUser.id });
      setModerationMessage({ tone: "good", text: `${match.otherUser.name} was blocked.` });
    } catch (err) {
      setModerationMessage({ tone: "bad", text: errorText(err) });
      setModerationBusy(false);
      return;
    }

    try {
      await api.unmatch(matchId);
      router.back();
    } catch (err) {
      setModerationMessage({
        tone: "good",
        text: `${match.otherUser.name} was blocked, but the friendship could not be removed. The block is still active.`,
      });
      setError(errorText(err));
    }
    setModerationBusy(false);
  }

  if (loadError) return <ErrorState message={loadError} onRetry={() => router.back()} />;
  if (!messages || !match) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "transparent" }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
      <Stack.Screen
        options={{
          title: `${match.theirPet.name} & ${match.myPet.name}`,
          headerRight: () => <Text style={[ui.link, { color: c.bad }]} onPress={unmatch} accessibilityRole="button">Unfriend</Text>,
        }}
      />
      <View style={styles.banner}>
        <Photo uri={match.theirPet.photoUrl} style={{ width: 36, height: 36, borderRadius: 18 }} label={match.theirPet.name[0]} />
        <Text style={[ui.meta, { flex: 1 }]}>{match.theirPet.name} ({match.theirPet.breed}) lives with {match.otherUser.name}.</Text>
        <SmallButton label="Report" onPress={() => setReportOpen((open) => !open)} disabled={moderationBusy} />
        <SmallButton label="Block" tone="bad" onPress={blockUser} disabled={moderationBusy} />
      </View>
      {walkRequest ? (
        <View style={styles.walkRequestBanner}>
          <View style={{ flex: 1 }}>
            <Text style={ui.title}>Walk request</Text>
            <Text style={ui.meta}>{walkRequest.locationLabel} · {new Date(walkRequest.proposedTime).toLocaleString()}</Text>
          </View>
          <SmallButton label="Reject" tone="bad" disabled={moderationBusy} onPress={() => respondToWalk("REJECTED")} />
          <SmallButton label="Accept" tone="brand" disabled={moderationBusy} onPress={() => respondToWalk("ACCEPTED")} />
        </View>
      ) : null}
      {moderationMessage ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <Notice tone={moderationMessage.tone}>{moderationMessage.text}</Notice>
        </View>
      ) : null}
      {reportOpen ? (
        <View style={styles.reportPanel}>
          <Text style={ui.label}>Reason</Text>
          {["Harassment or abusive behavior", "Spam or scam", "Unsafe or illegal content", "Inappropriate pet content", "Other"].map((item) => (
            <Pressable
              key={item}
              onPress={() => setReason(item)}
              style={[styles.reason, reason === item && styles.reasonSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected: reason === item }}
            >
              <Text style={[ui.body, reason === item && { color: c.brand }]}>{item}</Text>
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
            <Button
              variant="secondary"
              label="Cancel"
              onPress={() => setReportOpen(false)}
              disabled={moderationBusy}
            />
            <Button
              label={moderationBusy ? "Submitting…" : "Submit Report"}
              onPress={reportUser}
              disabled={moderationBusy}
            />
          </View>
        </View>
      ) : null}
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={older === "idle" && messages.length ? <SmallButton label="Load earlier" onPress={loadOlder} style={{ alignSelf: "center" }} /> : undefined}
        ListEmptyComponent={<Text style={[ui.body, { textAlign: "center", marginTop: 40 }]}>Say hello — plan a sniff at the park?</Text>}
        renderItem={({ item }) => {
          const mine = item.senderId === user?.id;
          return (
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.text, mine && { color: "#fff" }]}>{item.body}</Text>
              <Text style={[styles.time, mine && { color: "rgba(255,255,255,0.75)" }]}>{timeAgo(item.createdAt)}{mine && item.readAt ? " · read" : ""}</Text>
            </View>
          );
        }}
      />
      {error ? (
        <View style={{ paddingHorizontal: 16, gap: 6 }}>
          <Notice>{error}</Notice>
          {older === "idle" ? (
            <SmallButton label="Retry loading earlier messages" onPress={loadOlder} style={{ alignSelf: "flex-start" }} />
          ) : null}
        </View>
      ) : null}
      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput value={text} onChangeText={setText} placeholder="Message" placeholderTextColor={c.muted} style={[ui.input, { flex: 1 }]} multiline maxLength={2000} />
        <Pressable onPress={send} disabled={sending || !text.trim()} style={[styles.send, (sending || !text.trim()) && { opacity: 0.5 }]} accessibilityRole="button" accessibilityLabel="Send">
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line, backgroundColor: c.surface },
  walkRequestBanner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line, backgroundColor: c.brandSoft },
  reportPanel: { gap: 8, padding: 16, borderBottomWidth: 1, borderBottomColor: c.line, backgroundColor: c.surface },
  reason: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: r.sm, borderWidth: 1, borderColor: c.line },
  reasonSelected: { borderColor: c.brand, backgroundColor: c.brandSoft },
  bubble: { maxWidth: "80%", paddingHorizontal: 14, paddingVertical: 9, borderRadius: r.md },
  mine: { alignSelf: "flex-end", backgroundColor: c.brand, borderBottomRightRadius: 6 },
  theirs: { alignSelf: "flex-start", backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderBottomLeftRadius: 6 },
  text: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 21, color: c.ink },
  time: { fontFamily: fonts.sans, fontSize: 10.5, color: c.muted, marginTop: 3 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.surface },
  send: { height: 46, paddingHorizontal: 18, borderRadius: r.pill, alignItems: "center", justifyContent: "center", backgroundColor: c.brand },
  sendText: { fontFamily: fonts.sansSemi, fontSize: 15, color: "#fff" },
});
