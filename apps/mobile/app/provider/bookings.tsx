import type { Booking, BookingStatus } from "@proot/shared";
import { useState } from "react";
import { BookingCard } from "@/components/BookingCard";
import { Empty, ErrorState, Loading, Notice, Pills, Screen, SmallButton } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { errorText, useResource } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useSession } from "@/lib/session";

type Filter = "open" | "all";

export default function ProviderBookingsScreen() {
  const { user } = useSession();
  const list = useResource<Booking[]>(() => api.listProviderBookings(), [], { focus: true });
  const [now] = useState(Date.now);
  const [filter, setFilter] = useState<Filter>("open");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  useRealtimeEvent("booking:updated", (b) => {
    if (b.provider.id !== user?.id && user?.role !== "ADMIN") return;
    list.setData((cur) => (cur?.some((x) => x.id === b.id) ? cur.map((x) => (x.id === b.id ? b : x)) : cur ? [b, ...cur] : cur));
  });

  async function setStatus(b: Booking, status: BookingStatus) {
    if (status === "DECLINED" || status === "CANCELLED") {
      const ok = await confirm(status === "DECLINED" ? "Decline this request?" : "Cancel this visit?", b.isPaid ? "The customer is refunded in full." : "The customer will be notified.", status === "DECLINED" ? "Decline" : "Cancel visit");
      if (!ok) return;
    }
    setBusy(b.id);
    setError("");
    try {
      const updated = await api.setBookingStatus(b.id, status);
      list.setData((cur) => cur?.map((x) => (x.id === updated.id ? updated : x)));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  const shown = list.data?.filter((b) => filter === "all" || b.status === "REQUESTED" || b.status === "CONFIRMED");

  return (
    <Screen onRefresh={list.reload}>
      <Pills options={["open", "all"] as const} value={filter} onChange={setFilter} labels={{ open: "Open", all: "All" }} />
      {error ? <Notice>{error}</Notice> : null}
      {list.loading ? <Loading /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : null}
      {shown?.length === 0 ? <Empty title={filter === "open" ? "No open requests." : "No bookings yet."} /> : null}
      {shown?.map((b) => {
        const started = new Date(b.startsAt).getTime() <= now;
        return (
          <BookingCard key={b.id} booking={b} as="provider">
            {b.status === "REQUESTED" && b.isPaid ? <SmallButton label="Confirm" tone="brand" disabled={busy === b.id} onPress={() => setStatus(b, "CONFIRMED")} /> : null}
            {b.status === "REQUESTED" ? <SmallButton label="Decline" tone="bad" disabled={busy === b.id} onPress={() => setStatus(b, "DECLINED")} /> : null}
            {b.status === "CONFIRMED" ? <SmallButton label="Complete" tone="brand" disabled={busy === b.id || !started} onPress={() => setStatus(b, "COMPLETED")} /> : null}
            {b.status === "CONFIRMED" ? <SmallButton label="Cancel" tone="bad" disabled={busy === b.id} onPress={() => setStatus(b, "CANCELLED")} /> : null}
          </BookingCard>
        );
      })}
    </Screen>
  );
}
