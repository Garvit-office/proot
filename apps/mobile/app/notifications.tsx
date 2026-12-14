import { timeAgo, type NotificationsResponse } from "@proot/shared";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { c, Empty, ErrorState, fonts, Loading, Screen, SmallButton, ui } from "@/components/ui";
import { useResource } from "@/lib/hooks";
import { routeForLink } from "@/lib/links";
import { useRealtime, useRealtimeEvent } from "@/lib/realtime";
import { api } from "@/lib/session";

export default function NotificationsScreen() {
  const { setUnreadNotifications } = useRealtime();
  const list = useResource<NotificationsResponse>(async () => {
    const res = await api.listNotifications();
    setUnreadNotifications(res.unread);
    return res;
  }, [], { focus: true });

  useRealtimeEvent("notification", (n) => {
    const { unread, ...record } = n;
    list.setData((d) => (d ? { items: [record, ...d.items.filter((x) => x.id !== record.id)], unread } : d));
  });

  async function markAll() {
    const { unread } = await api.markNotificationsRead();
    setUnreadNotifications(unread);
    list.setData((d) => d && { unread, items: d.items.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) });
  }

  async function open(id: string, link: string, read: boolean) {
    if (!read) {
      api.markNotificationsRead([id]).then(({ unread }) => setUnreadNotifications(unread)).catch(() => {});
      list.setData((d) => d && { unread: Math.max(0, d.unread - 1), items: d.items.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)) });
    }
    const href = routeForLink(link);
    if (href) router.push(href);
  }

  const data = list.data;
  return (
    <Screen onRefresh={list.reload}>
      {data && data.unread > 0 ? (
        <View style={[ui.headRow, { marginBottom: 12 }]}>
          <Text style={ui.meta}>{data.unread} unread</Text>
          <SmallButton label="Mark all read" onPress={markAll} />
        </View>
      ) : null}
      {list.loading ? <Loading /> : list.error && !data ? <ErrorState message={list.error} onRetry={list.reload} /> : null}
      {data?.items.length === 0 ? <Empty title="You’re all caught up." text="Orders, bookings, friends, and events will show up here." /> : null}
      {data?.items.map((n) => (
        <Pressable key={n.id} onPress={() => open(n.id, n.link, Boolean(n.readAt))} style={({ pressed }) => [ui.listItem, !n.readAt && styles.unread, pressed && { opacity: 0.8 }]} accessibilityRole="button">
          {!n.readAt ? <View style={styles.dot} /> : null}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[ui.rowTitle, !n.readAt && { fontFamily: fonts.sansBold }]}>{n.title}</Text>
            {n.body ? <Text style={ui.body}>{n.body}</Text> : null}
            <Text style={ui.meta}>{timeAgo(n.createdAt)}</Text>
          </View>
          {routeForLink(n.link) ? <Text style={[ui.meta, { fontSize: 18 }]}>›</Text> : null}
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  unread: { borderColor: c.accent, backgroundColor: c.accentSoft },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent },
});
