import { router, Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState, type ComponentProps } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HeaderBackdrop from "@/components/HeaderBackdrop";
import { PetAvatar } from "@/components/ProfileDrawer";
import { AnimatedLogo, c, fonts, GlassBlur, ScreenHeaderInsetProvider, TAB_HEADER_HEIGHT, useHeaderBlurTarget, useHeaderScrolled } from "@/components/ui";
import { useRealtime } from "@/lib/realtime";
import { useSession } from "@/lib/session";

function ProfileButton() {
  const { pet, user, setProfileOpen } = useSession();
  return (
    <Pressable
      style={styles.avatar}
      onPress={() => setProfileOpen(true)}
      accessibilityRole="button"
      accessibilityLabel={pet ? `Open ${pet.name}’s profile` : "Open profile"}
    >
      {pet ? <PetAvatar pet={pet} size={40} /> : <Text style={styles.avatarText}>{user?.name[0]?.toUpperCase()}</Text>}
    </Pressable>
  );
}

function NotificationsButton() {
  const { unreadNotifications } = useRealtime();
  return (
    <Pressable
      style={styles.icon}
      onPress={() => router.push("/notifications")}
      accessibilityRole="button"
      accessibilityLabel={unreadNotifications ? `Notifications, ${unreadNotifications} unread` : "Notifications"}
      hitSlop={6}
    >
      <SymbolView name={{ ios: "bell", android: "notifications", web: "notifications" }} tintColor={c.ink} size={20} />
      {unreadNotifications > 0 ? <View style={styles.notificationDot} /> : null}
    </Pressable>
  );
}

function HeaderActions() {
  return (
    <View style={styles.actions}>
      <NotificationsButton />
      <ProfileButton />
    </View>
  );
}

function getHeaderTopInset(topInset: number) {
  return Platform.OS === "ios" && topInset >= 50 ? topInset - 20 : topInset;
}

function ProotHeader() {
  const insets = useSafeAreaInsets();
  const headerTopInset = getHeaderTopInset(insets.top);
  const headerScrolled = useHeaderScrolled();
  const headerBlurTarget = useHeaderBlurTarget();
  const [headerProgress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(headerProgress, {
      toValue: headerScrolled ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [headerProgress, headerScrolled]);

  return (
    <View style={styles.header}>
      <HeaderBackdrop progress={headerProgress} target={headerBlurTarget} topInset={headerTopInset} />
      <View style={[styles.brandRow, { marginTop: headerTopInset }]}>
        <BrandButton />
        <HeaderActions />
      </View>
    </View>
  );
}

function BrandButton() {
  return (
    <Pressable
      onPress={() => router.navigate("/tracker")}
      accessibilityRole="button"
      accessibilityLabel="Proot home"
      hitSlop={8}
    >
      <AnimatedLogo />
    </Pressable>
  );
}

const tabOrder = ["index", "tracker", "camera", "shop", "events"];
type CustomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

function ProotTabBar({ state, descriptors, emitter, navigateToTab }: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const routes = tabOrder
    .map((name) => state.routes.find((route) => route.name === name))
    .filter((route): route is (typeof state.routes)[number] => Boolean(route));

  return (
    <View pointerEvents="box-none" style={[styles.tabBarFrame, { bottom: Math.max(12, insets.bottom) }]}>
      <View style={styles.tabBar} accessibilityRole="tablist" accessibilityLabel="Main navigation">
        <GlassBlur intensity={78} tint="default" style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={styles.tabBarTint} />
        {routes.map((route) => {
          const options = descriptors[route.key].options;
          const focused = state.routes[state.index].key === route.key;
          const icon = options.tabBarIcon?.({ focused, color: c.good, size: 24 });
          const accessibilityLabel = options.tabBarAccessibilityLabel ?? options.title ?? route.name;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={accessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
              style={[styles.tabButton, focused && styles.tabButtonActive]}
            >
              {icon}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const unstable_settings = {
  anchor: "tracker",
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const headerTopInset = getHeaderTopInset(insets.top);

  return (
    <ScreenHeaderInsetProvider inset={TAB_HEADER_HEIGHT + headerTopInset}>
      <Tabs
        tabBar={(props) => <ProotTabBar {...props} />}
        screenOptions={{
          header: () => <ProotHeader />,
          headerTransparent: true,
          sceneStyle: { backgroundColor: "transparent" },
          tabBarShowLabel: false,
          tabBarActiveTintColor: c.good,
          tabBarInactiveTintColor: c.muted,
        }}
      >
      <Tabs.Screen
        name="tracker"
        options={{
          title: "Home",
          tabBarAccessibilityLabel: "Home · Tracker",
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: "waveform.path", android: "monitor_heart", web: "monitor_heart" }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: "Map & Walk",
          tabBarAccessibilityLabel: "Map and walk",
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: "mappin.and.ellipse", android: "location_on", web: "location_on" }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="camera"
        options={{
          title: "Camera",
          tabBarAccessibilityLabel: "Camera",
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: "camera", android: "photo_camera", web: "photo_camera" }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: "Shop",
          tabBarAccessibilityLabel: "Shop and care",
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: "bag", android: "shopping_bag", web: "shopping_bag" }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="events"
        options={{
          title: "Events",
          tabBarAccessibilityLabel: "Events",
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: "calendar", android: "event", web: "event" }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen name="care" options={{ href: null }} />
      <Tabs.Screen name="social" options={{ href: null }} />
      <Tabs.Screen name="bowl" options={{ href: null }} />
      </Tabs>
    </ScreenHeaderInsetProvider>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: "transparent", overflow: "visible" },
  brandRow: { height: TAB_HEADER_HEIGHT, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  notificationDot: { position: "absolute", top: 8, right: 9, width: 6, height: 6, borderRadius: 3, backgroundColor: c.accent },
  tabBarFrame: {
    position: "absolute",
    width: "92%",
    maxWidth: 384,
    alignSelf: "center",
    height: 62,
    borderRadius: 31,
    elevation: 8,
    shadowColor: "#2D4F3E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 15,
  },
  tabBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 6,
    borderRadius: 31,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    backgroundColor: "rgba(255,255,255,0.55)",
    overflow: "hidden",
  },
  tabBarTint: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(255,255,255,0.55)" },
  tabButton: { flex: 1, minWidth: 44, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 24, borderWidth: 1, borderColor: "transparent" },
  tabButtonActive: { backgroundColor: "#D9EADB", borderColor: "#fff", shadowColor: "#264E35", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.16, shadowRadius: 7, elevation: 2 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "#F4E5CD",
  },
  avatarText: { fontFamily: fonts.sansBold, color: c.accentInk, fontSize: 14 },
});
