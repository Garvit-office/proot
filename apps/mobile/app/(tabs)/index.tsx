import { formatDistance, rupees, type CareService, type EventsResponse, type Match, type Page, type Park, type Product, type WalkRequest } from "@proot/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { Badge, c, Card, Chip, Empty, ErrorState, fonts, Loading, Notice, PageHead, Pills, r, Screen, SectionLabel, SmallButton, ui } from "@/components/ui";
import { errorText, useResource } from "@/lib/hooks";
import { useRealtimeEvent } from "@/lib/realtime";
import { api, useNear, useSession } from "@/lib/session";

const FILTERS = ["All", "Parks", "Walkers", "Vets", "Shops"] as const;
type Filter = (typeof FILTERS)[number];
const RADII = ["2", "5", "10"] as const;

type MapPin =
  | { kind: "park"; id: string; name: string; detail: string; distanceKm: number | null; count: number }
  | { kind: "service"; id: string; name: string; detail: string; distanceKm: number | null; category: string }
  | { kind: "product"; id: string; name: string; detail: string; distanceKm: number | null };

export default function MapHomeScreen() {
  const { pet, user, shareLocation } = useSession();
  const [walkBusy, setWalkBusy] = useState<string | null>(null);
  const [walkError, setWalkError] = useState("");
  const matches = useResource<Match[]>(() => api.listMatches(), [], { focus: true });
  const walkRequests = useResource<WalkRequest[]>(() => api.listWalkRequests(), [], { focus: true });
  const near = useNear();
  const [filter, setFilter] = useState<Filter>("All");
  const [radius, setRadius] = useState<(typeof RADII)[number]>("5");
  const [search, setSearch] = useState("");
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState("");

  const deps = [near?.lat, near?.lng, radius];
  const parks = useResource<Park[]>(
    () => api.listParks({ ...(near ?? {}), radiusKm: Number(radius) }),
    deps,
    { focus: true },
  );
  const services = useResource<CareService[]>(
    () => api.listServices({ ...(near ?? {}), radiusKm: Number(radius), sort: near ? "distance" : "rating" }),
    deps,
    { focus: true },
  );
  const products = useResource<Page<Product>>(
    () => api.listProducts({ ...(near ?? {}), radiusKm: Number(radius), sort: near ? "distance" : "new", limit: 8 }),
    deps,
    { focus: true },
  );
  const events = useResource<EventsResponse>(() => api.listEvents(near ?? undefined), [near?.lat, near?.lng], { focus: true });

  useRealtimeEvent("park:presence", (presence) => {
    parks.setData((list) => list?.map((park) => park.id === presence.parkId ? { ...park, dogsNow: presence.dogsNow } : park));
  });

  const pins: MapPin[] = [
    ...(filter === "All" || filter === "Parks"
      ? (parks.data ?? []).map((park) => ({
          kind: "park" as const,
          id: park.id,
          name: park.name,
          detail: [formatDistance(park.distanceKm), `${park.dogsNow} here now`].filter(Boolean).join(" · "),
          distanceKm: park.distanceKm,
          count: park.dogsNow,
        }))
      : []),
    ...(filter === "All" || filter === "Walkers" || filter === "Vets"
      ? (services.data ?? [])
          .filter((service) => filter === "All" || (filter === "Walkers" ? service.category === "Walk" : service.category === "Vet"))
          .map((service) => ({
            kind: "service" as const,
            id: service.id,
            name: service.title,
            detail: [service.category, formatDistance(service.distanceKm)].filter(Boolean).join(" · "),
            distanceKm: service.distanceKm,
            category: service.category,
          }))
      : []),
    ...(filter === "All" || filter === "Shops"
      ? (products.data?.items ?? []).map((product) => ({
          kind: "product" as const,
          id: product.id,
          name: product.title,
          detail: [rupees(product.pricePaise), formatDistance(product.distanceKm) || product.city].filter(Boolean).join(" · "),
          distanceKm: product.distanceKm,
        }))
      : []),
  ]
    .filter((pin) => `${pin.name} ${pin.detail}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY));

  async function updateLocation() {
    setLocationBusy(true);
    setLocationError("");
    try {
      await shareLocation();
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : "Couldn’t update your location.");
    } finally {
      setLocationBusy(false);
    }
  }

  async function askForWalk(match: Match) {
    if (!pet) return;
    setWalkBusy(match.id);
    setWalkError("");
    try {
      await api.createWalkRequest({
        targetUserId: match.otherUser.id,
        petId: pet.id,
        proposedTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        locationLabel: user?.city || "Meet in the neighbourhood",
      });
      await walkRequests.reload();
    } catch (error) {
      setWalkError(errorText(error, "Couldn’t send the walk request."));
    } finally {
      setWalkBusy(null);
    }
  }

  async function respondToWalk(request: WalkRequest, status: "ACCEPTED" | "REJECTED") {
    setWalkBusy(request.id);
    setWalkError("");
    try {
      const updated = await api.respondToWalkRequest(request.id, status);
      await walkRequests.reload();
      if (status === "ACCEPTED" && updated.matchId) {
        router.push({ pathname: "/chat/[matchId]", params: { matchId: updated.matchId } });
      }
    } catch (error) {
      setWalkError(errorText(error, "Couldn’t update the walk request."));
    } finally {
      setWalkBusy(null);
    }
  }

  function openPin(pin: MapPin) {
    if (pin.kind === "park") router.push({ pathname: "/parks/[id]", params: { id: pin.id } });
    else if (pin.kind === "service") router.push({ pathname: "/service/[id]", params: { id: pin.id } });
    else router.push({ pathname: "/product/[id]", params: { id: pin.id } });
  }

  const loading = parks.loading || services.loading || products.loading;
  const firstError = parks.error || services.error || products.error;

  return (
    <Screen
      onRefresh={() => Promise.all([parks.reload(), services.reload(), products.reload(), events.reload()])}
      contentStyle={styles.screenContent}
    >
      <View style={styles.locationRow}>
        <View style={styles.locationCopy}>
          <Text style={styles.locationEyebrow}>YOUR NEIGHBOURHOOD</Text>
          <Text style={styles.locationName}>⌖  {user?.city || "Find places nearby"}</Text>
        </View>
        <Pressable
          onPress={updateLocation}
          disabled={locationBusy}
          style={({ pressed }) => [styles.locationButton, pressed && { opacity: 0.75 }]}
          accessibilityRole="button"
          accessibilityLabel="Update location from this device"
        >
          <Text style={styles.locationButtonText}>{locationBusy ? "Locating…" : "Update"}</Text>
        </Pressable>
      </View>

      <PageHead
        eyebrow={pet ? `Out with ${pet.name}` : "Map & Walk"}
        title="A good day to get outside."
        lede="Find a green patch, a trusted walker, or a new friend around the block."
      />

      {walkError ? <Notice>{walkError}</Notice> : null}
      {walkRequests.data?.filter((request) => request.status === "PENDING" && request.targetUserId === user?.id).map((request) => (
        <Card key={request.id} style={styles.walkRequestCard}>
          <Text style={styles.actionTitle}>Walk request</Text>
          <Text style={ui.meta}>{request.requesterName ? `${request.requesterName} wants` : "Someone wants"} to walk at {request.locationLabel}.</Text>
          <View style={[ui.row, { marginTop: 8 }]}>
            <SmallButton
              label={walkBusy === request.id ? "Updating…" : "Reject"}
              tone="bad"
              disabled={walkBusy === request.id}
              onPress={() => respondToWalk(request, "REJECTED")}
            />
            <SmallButton
              label={walkBusy === request.id ? "Accepting…" : "Accept"}
              tone="brand"
              disabled={walkBusy === request.id}
              onPress={() => respondToWalk(request, "ACCEPTED")}
            />
          </View>
        </Card>
      ))}


      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search nearby places and services"
          placeholderTextColor={c.muted}
          returnKeyType="search"
          style={styles.search}
          accessibilityLabel="Search nearby places and services"
        />
      </View>

      <Pills options={FILTERS} value={filter} onChange={setFilter} />

      <View style={styles.mapCard}>
        <View style={styles.map}>
          <Svg width="100%" height="100%" viewBox="0 0 360 224" preserveAspectRatio="xMidYMid slice">
            <Rect width="360" height="224" fill="#E8EFE4" />
            <Path d="M-20 42 380 155M38-20l100 270m110-270-35 270M-20 202l400-105" stroke="#D8E0D3" strokeWidth="28" />
            <Path d="M-20 42 380 155M38-20l100 270m110-270-35 270M-20 202l400-105" stroke="#FFFDF8" strokeWidth="20" />
            <Path d="m202 29 92-8 26 48-93 13Zm-188 116 73-16 30 49-93 17Z" fill="#C9DDBF" />
            <Path d="m202 29 92-8 26 48-93 13Zm-188 116 73-16 30 49-93 17Z" fill="none" stroke="#B8CCAE" strokeWidth="2" />
          </Svg>

          <View pointerEvents="none" style={styles.mapCaption}>
            <Text style={styles.mapCaptionText}>ILLUSTRATIVE · NOT TO SCALE</Text>
          </View>
          <View pointerEvents="none" style={styles.youMarker}>
            <View style={styles.youDot} />
            <Text style={styles.youLabel}>Your area</Text>
          </View>
          {pins.slice(0, 4).map((pin, index) => (
            <Pressable
              key={`${pin.kind}-${pin.id}`}
              onPress={() => openPin(pin)}
              style={({ pressed }) => [
                styles.pin,
                {
                  left: `${18 + ((index * 23) % 66)}%`,
                  top: `${28 + ((index * 29) % 46)}%`,
                },
                pressed && { transform: [{ scale: 0.95 }] },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Open ${pin.kind}: ${pin.name}`}
            >
              <Text style={styles.pinIcon}>{pin.kind === "park" ? "⌂" : pin.kind === "service" ? "♥" : "•"}</Text>
              <Text style={styles.pinText} numberOfLines={1}>{pin.name}</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={updateLocation}
            style={styles.recenter}
            accessibilityRole="button"
            accessibilityLabel="Recenter map on my location"
          >
            <Text style={styles.recenterText}>◎</Text>
          </Pressable>
        </View>
        <View style={styles.radiusRow}>
          <Text style={ui.meta}>Search radius</Text>
          <Pills
            options={RADII}
            value={radius}
            onChange={setRadius}
            labels={{ "2": "2 km", "5": "5 km", "10": "10 km" }}
            style={styles.radiusPills}
          />
        </View>
      </View>

      {!near ? (
        <Notice tone="info">Share your location to sort nearby results by distance. Map artwork and pin positions are illustrative, not live navigation.</Notice>
      ) : null}
      {near ? (
        <Notice tone="info">Nearby results are sorted by distance. Map artwork and pin positions are illustrative, not live navigation.</Notice>
      ) : null}
      {locationError ? <Notice>{locationError}</Notice> : null}

      <View style={ui.headRow}>
        <SectionLabel style={{ marginTop: 16 }}>Explore nearby</SectionLabel>
        <Text style={styles.resultCount}>{pins.length} places</Text>
      </View>
      {loading ? <Loading /> : null}
      {firstError && !pins.length ? <ErrorState message={firstError} onRetry={() => Promise.all([parks.reload(), services.reload(), products.reload()])} /> : null}
      {!loading && !firstError && pins.length === 0 ? (
        <Empty title="Nothing nearby yet." text="Try a wider radius or another category." />
      ) : null}
      {pins.slice(0, 5).map((pin) => (
        <Pressable
          key={`${pin.kind}-${pin.id}`}
          onPress={() => openPin(pin)}
          style={({ pressed }) => [styles.result, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
        >
          <View style={[styles.resultIcon, { backgroundColor: pin.kind === "park" ? c.goodSoft : pin.kind === "service" ? c.brandSoft : c.accentSoft }]}>
            <Text style={styles.resultGlyph}>{pin.kind === "park" ? "⌂" : pin.kind === "service" ? "♥" : "•"}</Text>
          </View>
          <View style={styles.resultBody}>
            <Text style={styles.resultTitle} numberOfLines={1}>{pin.name}</Text>
            <Text style={ui.meta} numberOfLines={1}>{pin.detail}</Text>
          </View>
          {pin.kind === "park" ? <Badge count={pin.count} /> : null}
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}

      {matches.data?.length ? (
        <>
          <SectionLabel>Nearby pack</SectionLabel>
          {matches.data.slice(0, 4).map((match) => (
            <View key={match.id} style={styles.result}>
              <View style={[styles.resultIcon, { backgroundColor: c.brandSoft }]}>
                <Text style={styles.resultGlyph}>♡</Text>
              </View>
              <View style={styles.resultBody}>
                <Text style={styles.resultTitle}>{match.theirPet.name}</Text>
                <Text style={ui.meta}>with {match.otherUser.name}</Text>
              </View>
              <SmallButton
                label={walkBusy === match.id ? "Sending…" : "Ask for a Walk"}
                tone="brand"
                disabled={walkBusy === match.id}
                onPress={() => askForWalk(match)}
              />
            </View>
          ))}
        </>
      ) : null}

      <SectionLabel>Make a little plan</SectionLabel>
      <View style={styles.actions}>
        <Pressable onPress={() => router.push("/care")} style={styles.actionCard} accessibilityRole="button">
          <Text style={styles.actionGlyph}>↗</Text>
          <Text style={styles.actionTitle}>Book a walk</Text>
          <Text style={ui.meta}>Local care providers</Text>
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: "/social", params: { view: "friends" } })} style={[styles.actionCard, styles.actionCardWarm]} accessibilityRole="button">
          <Text style={[styles.actionGlyph, { color: c.accentInk }]}>♡</Text>
          <Text style={styles.actionTitle}>Meet the pack</Text>
          <Text style={ui.meta}>Say hello nearby</Text>
        </Pressable>
      </View>

      {events.data?.visible[0] ? (
        <Pressable
          onPress={() => router.push({ pathname: "/events/[id]", params: { id: events.data!.visible[0].id } })}
          accessibilityRole="button"
        >
          <Card style={styles.eventCard}>
            <View style={ui.headRow}>
              <Chip tone="brand">Coming up</Chip>
              <Text style={ui.link}>See event →</Text>
            </View>
            <Text style={ui.title}>{events.data.visible[0].title}</Text>
            <Text style={ui.meta}>{events.data.visible[0].location}</Text>
          </Card>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: { paddingBottom: 112 },
  locationRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  locationCopy: { flex: 1, gap: 4 },
  locationEyebrow: { fontFamily: fonts.sansSemi, fontSize: 10, letterSpacing: 1.4, color: c.good },
  locationName: { fontFamily: fonts.sansSemi, fontSize: 15, color: c.ink },
  locationButton: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: r.pill, backgroundColor: c.goodSoft },
  locationButtonText: { fontFamily: fonts.sansSemi, fontSize: 12, color: c.good },
  searchWrap: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14, paddingHorizontal: 14, borderRadius: r.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  searchIcon: { fontSize: 24, color: c.muted },
  search: { flex: 1, paddingVertical: 10, fontFamily: fonts.sans, fontSize: 14, color: c.ink },
  mapCard: { marginBottom: 8, padding: 8, borderRadius: r.lg, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface },
  map: { height: 224, overflow: "hidden", borderRadius: r.md, backgroundColor: "#E8EFE4" },
  mapCaption: { position: "absolute", left: 12, top: 12, paddingHorizontal: 10, paddingVertical: 6, borderRadius: r.pill, backgroundColor: "rgba(255,253,248,0.94)" },
  mapCaptionText: { fontFamily: fonts.sansSemi, fontSize: 9, letterSpacing: 0.8, color: c.inkSoft },
  youMarker: { position: "absolute", left: "48%", top: "48%", alignItems: "center", gap: 2 },
  youDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: c.brand, borderWidth: 3, borderColor: c.surface },
  youLabel: { fontFamily: fonts.sansSemi, fontSize: 10, color: c.ink, backgroundColor: "rgba(255,253,248,0.92)", paddingHorizontal: 6, borderRadius: r.pill },
  pin: { position: "absolute", maxWidth: "46%", flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 8, paddingRight: 10, paddingVertical: 6, borderRadius: r.pill, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, elevation: 2 },
  pinIcon: { fontFamily: fonts.sansBold, fontSize: 13, color: c.good },
  pinText: { flexShrink: 1, fontFamily: fonts.sansSemi, fontSize: 10, color: c.ink },
  recenter: { position: "absolute", right: 12, bottom: 12, width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  recenterText: { fontSize: 21, color: c.brand },
  radiusRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 8, paddingTop: 12 },
  radiusPills: { marginBottom: 0 },
  resultCount: { marginTop: 16, fontFamily: fonts.sansMedium, fontSize: 12, color: c.muted },
  result: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8, padding: 11, borderRadius: r.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  resultIcon: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 14 },
  resultGlyph: { fontSize: 21, color: c.good },
  resultBody: { flex: 1, gap: 3 },
  resultTitle: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: c.ink },
  chevron: { fontSize: 22, color: c.muted },
  actions: { flexDirection: "row", gap: 10 },
  actionCard: { flex: 1, gap: 6, padding: 14, borderRadius: r.md, backgroundColor: c.goodSoft },
  actionCardWarm: { backgroundColor: c.accentSoft },
  walkRequestCard: { padding: 14, gap: 6, marginBottom: 10, borderRadius: r.lg },
  actionGlyph: { fontSize: 22, color: c.good },
  actionTitle: { fontFamily: fonts.sansSemi, fontSize: 14, color: c.ink },
  eventCard: { padding: 16, gap: 8, marginTop: 10, borderRadius: r.lg },
});
