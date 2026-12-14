import { markSvg, theme, wordmarkAspect, wordmarkSvg } from "@proot/shared";
import { BlurTargetView, BlurView } from "expo-blur";
import { useFocusEffect } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import {
  Animated,
  Easing,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Circle, G, Path, Svg, SvgXml } from "react-native-svg";

const AnimatedSvgGroup = Animated.createAnimatedComponent(G);

export const c = {
  ...theme.colors,
  bg: "#FCF5EB",
  surface: "rgba(255,253,248,0.72)",
  surface2: "#EAF1ED",
  ink: "#153640",
  inkSoft: "#43636B",
  muted: "#63756D",
  line: "#E9DDD0",
  lineStrong: "#C9D7D5",
  brand: "#1B4958",
  brandHover: "#153640",
  brandDeep: "#153640",
  brandSoft: "#E7EFEB",
  accent: "#D1815C",
  accentInk: "#964621",
  accentSoft: "#F3E6DB",
  good: "#315849",
  goodSoft: "#E6EFE5",
  warn: "#8A5C1F",
  warnSoft: "#F5EBDD",
  bad: "#A33C32",
  badSoft: "#F8E8E2",
  info: "#315E7A",
  infoSoft: "#E7EFF2",
} as const;
export const r = theme.radius;

// Inter weights registered in app/_layout.tsx — the one typeface used across Proot.
export const fonts = {
  sans: "Inter_400Regular",
  sansMedium: "Inter_500Medium",
  sansSemi: "Inter_600SemiBold",
  sansBold: "Inter_700Bold",
  heading: "Inter_700Bold",
  headingHeavy: "Inter_800ExtraBold",
};

export const TAB_HEADER_HEIGHT = 86;

type GlassTarget = RefObject<ComponentRef<typeof View> | null>;
type GlassContextValue = {
  target: GlassTarget;
  headerTarget: GlassTarget | null;
  setHeaderTarget: Dispatch<SetStateAction<GlassTarget | null>>;
  headerScrolled: boolean;
  setHeaderScrolled: Dispatch<SetStateAction<boolean>>;
};
const GlassContext = createContext<GlassContextValue | null>(null);
const ScreenHeaderInsetContext = createContext(0);

export function ScreenHeaderInsetProvider({ inset, children }: { inset: number; children: ReactNode }) {
  return <ScreenHeaderInsetContext.Provider value={inset}>{children}</ScreenHeaderInsetContext.Provider>;
}

const glassStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg },
  backdrop: {
    flex: 1,
    backgroundColor: c.bg,
    backgroundImage: "radial-gradient(ellipse at top left, #deece2, transparent 48%), radial-gradient(ellipse at top right, #f3e3d5, transparent 38%)",
  },
});

export function GlassBackground({ children }: { children: ReactNode }) {
  const target = useRef<ComponentRef<typeof View>>(null);
  const [headerTarget, setHeaderTarget] = useState<GlassTarget | null>(null);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  return (
    <View style={glassStyles.root}>
      <BlurTargetView ref={target} style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={[StyleSheet.absoluteFill, glassStyles.backdrop]} />
      </BlurTargetView>
      <GlassContext.Provider value={{ target, headerTarget, setHeaderTarget, headerScrolled, setHeaderScrolled }}>
        {children}
      </GlassContext.Provider>
    </View>
  );
}

export function GlassBlur({ intensity = 60, tint = "light", target, style }: { intensity?: number; tint?: "light" | "dark" | "default"; target?: GlassTarget | null; style?: StyleProp<ViewStyle> }) {
  const glass = useContext(GlassContext);
  return (
    <BlurView
      blurTarget={target ?? glass?.target}
      blurMethod="dimezisBlurViewSdk31Plus"
      intensity={intensity}
      tint={tint}
      style={style}
      pointerEvents="none"
    />
  );
}

const wordmark = { light: wordmarkSvg("light"), dark: wordmarkSvg("dark") };
const mark = markSvg();

export function Logo({ height = 26, variant = "light" }: { height?: number; variant?: "light" | "dark" }) {
  return <SvgXml xml={wordmark[variant]} height={height} width={height * wordmarkAspect} accessibilityLabel="Proot" />;
}

export function Mark({ size = 84 }: { size?: number }) {
  return <SvgXml xml={mark} width={size} height={size} accessibilityLabel="Proot" />;
}

export type Tone = "neutral" | "brand" | "accent" | "good" | "warn" | "bad";

const toneColors: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: c.surface2, fg: c.inkSoft },
  brand: { bg: c.brandSoft, fg: c.brand },
  accent: { bg: c.accentSoft, fg: c.accentInk },
  good: { bg: c.goodSoft, fg: c.good },
  warn: { bg: c.warnSoft, fg: c.warn },
  bad: { bg: c.badSoft, fg: c.bad },
};

/** Scrolling page. Pass `onRefresh` to get pull-to-refresh (it should return a promise). */
export function Screen({
  children,
  onRefresh,
  contentStyle,
}: {
  children: ReactNode;
  onRefresh?: () => Promise<unknown> | void;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const glass = useContext(GlassContext);
  const screenHeaderInset = useContext(ScreenHeaderInsetContext);
  const scrollTarget = useRef<ComponentRef<typeof View>>(null);
  const scrollOffset = useRef(0);
  const setHeaderTarget = glass?.setHeaderTarget;
  const setHeaderScrolled = glass?.setHeaderScrolled;
  useFocusEffect(
    useCallback(() => {
      setHeaderTarget?.(scrollTarget);
      setHeaderScrolled?.(scrollOffset.current > 8);
      return () => {
        setHeaderTarget?.((activeTarget) => activeTarget === scrollTarget ? null : activeTarget);
      };
    }, [setHeaderScrolled, setHeaderTarget]),
  );
  async function refresh() {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }
  return (
    <BlurTargetView ref={scrollTarget} style={{ flex: 1 }}>
      <ScrollView
        style={ui.page}
        contentContainerStyle={[ui.content, screenHeaderInset > 0 && { paddingTop: 20 + screenHeaderInset }, contentStyle]}
        keyboardShouldPersistTaps="handled"
        onScroll={(event) => {
          scrollOffset.current = event.nativeEvent.contentOffset.y;
          setHeaderScrolled?.(scrollOffset.current > 8);
        }}
        scrollEventThrottle={16}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.brand} colors={[c.brand]} /> : undefined}
      >
        {children}
      </ScrollView>
    </BlurTargetView>
  );
}

export function Loading({ label }: { label?: string }) {
  return (
    <View style={ui.state}>
      <ProotLoader />
      {label ? <Text style={ui.meta}>{label}</Text> : null}
    </View>
  );
}

function ProotLoader() {
  const [scale] = useState(() => new Animated.Value(0.94));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.94, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [scale]);

  return (
    <Animated.View
      style={{ transform: [{ scale }] }}
      accessibilityRole="progressbar"
      accessibilityLabel="Proot is loading"
    >
      <SvgXml xml={prootLoaderSvg} width={76} height={60} />
    </Animated.View>
  );
}

const prootLoaderSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="578 106 574 450">
<g fill="#f47c48">
<path d="M620 250c-51-3-4-100 40-111 58-15 45 57-7 100-12 10-23 12-33 11Z"/>
<path d="M1110 250c51-3 4-100-40-111-58-15-45 57 7 100 12 10 23 12 33 11Z"/>
<path d="M848 487q17-7 34 0-1 37-17 37t-17-37Z"/>
</g>
<g fill="#fcf5eb" stroke="#1b4958" stroke-width="45">
<circle cx="730" cy="318" r="105"/><circle cx="1000" cy="318" r="105"/>
</g>
<g fill="#1b4958">
<circle cx="745" cy="306" r="44"/><circle cx="1015" cy="306" r="44"/>
<circle cx="760" cy="289" r="13.5" fill="#fff"/><circle cx="1030" cy="289" r="13.5" fill="#fff"/>
</g>
<path d="M833 412q32-17 64 0-1 30-32 42-31-12-32-42Z" fill="#1b4958"/>
<path d="M865 448v22m-42 12q22 12 42-12 20 24 42 12" fill="none" stroke="#1b4958" stroke-width="12" stroke-linecap="round"/>
</svg>`;

const headerWordmarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="145 98 1310 480">
<path d="M189 424V212h52a65 65 0 0 1 0 130h-52m208 82V212h53a64 64 0 0 1 0 128h-53m55 0 66 84m705-212h188m-94 0v212" fill="none" stroke="#1b4958" stroke-width="45" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export function useHeaderScrolled() {
  return useContext(GlassContext)?.headerScrolled ?? false;
}

export function useHeaderBlurTarget() {
  return useContext(GlassContext)?.headerTarget ?? null;
}

export function AnimatedLogo({ width = 112, height = 41 }: { width?: number; height?: number }) {
  const leftEar = useState(() => new Animated.Value(0))[0];
  const rightEar = useState(() => new Animated.Value(0))[0];
  const blink = useState(() => new Animated.Value(1))[0];
  const glance = useState(() => new Animated.Value(0))[0];
  const tongue = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    const ears = Animated.loop(
      Animated.sequence([
        Animated.delay(266),
        Animated.parallel([
          Animated.timing(leftEar, { toValue: 10, duration: 266, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
          Animated.timing(rightEar, { toValue: -10, duration: 266, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        ]),
        Animated.parallel([
          Animated.timing(leftEar, { toValue: -6, duration: 266, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
          Animated.timing(rightEar, { toValue: 6, duration: 266, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        ]),
        Animated.parallel([
          Animated.timing(leftEar, { toValue: 0, duration: 266, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
          Animated.timing(rightEar, { toValue: 0, duration: 266, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        ]),
        Animated.delay(836),
      ]),
    );
    const blinking = Animated.loop(
      Animated.sequence([
        Animated.delay(969),
        Animated.timing(blink, { toValue: 0.08, duration: 114, useNativeDriver: false }),
        Animated.delay(114),
        Animated.timing(blink, { toValue: 1, duration: 114, useNativeDriver: false }),
        Animated.delay(589),
      ]),
    );
    const glancing = Animated.loop(
      Animated.sequence([
        Animated.timing(glance, { toValue: -18, duration: 608, useNativeDriver: false }),
        Animated.delay(304),
        Animated.timing(glance, { toValue: 7, duration: 418, useNativeDriver: false }),
        Animated.delay(247),
        Animated.timing(glance, { toValue: 0, duration: 323, useNativeDriver: false }),
      ]),
    );
    const panting = Animated.loop(
      Animated.sequence([
        Animated.timing(tongue, { toValue: 0.82, duration: 456, useNativeDriver: false }),
        Animated.delay(779),
        Animated.timing(tongue, { toValue: 1, duration: 665, useNativeDriver: false }),
      ]),
    );
    const animations = [ears, blinking, glancing, panting];
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [blink, glance, leftEar, rightEar, tongue]);

  const markWidth = (width * 574) / 1310;
  const markHeight = (height * 450) / 480;
  return (
    <View style={{ width, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SvgXml xml={headerWordmarkSvg} width="100%" height="100%" />
      <View
        style={{
          position: "absolute",
          left: (width * (578 - 145)) / 1310,
          top: (height * (106 - 98)) / 480,
          width: markWidth,
          height: markHeight,
        }}
      >
        <Svg width="100%" height="100%" viewBox="578 106 574 450">
          <AnimatedSvgGroup rotation={leftEar} originX={655} originY={211}>
            <Path d="M620 250c-51-3-4-100 40-111 58-15 45 57-7 100-12 10-23 12-33 11Z" fill="#f47c48" />
          </AnimatedSvgGroup>
          <AnimatedSvgGroup rotation={rightEar} originX={1075} originY={211}>
            <Path d="M1110 250c51-3 4-100-40-111-58-15-45 57 7 100 12 10 23 12 33 11Z" fill="#f47c48" />
          </AnimatedSvgGroup>
          <AnimatedSvgGroup scaleY={tongue} originX={865} originY={482}>
            <Path d="M848 487q17-7 34 0-1 37-17 37t-17-37Z" fill="#f47c48" />
          </AnimatedSvgGroup>
          <G fill="#fcf5eb" stroke="#1b4958" strokeWidth={45}>
            <Circle cx={730} cy={318} r={105} />
            <Circle cx={1000} cy={318} r={105} />
          </G>
          <AnimatedSvgGroup translateX={glance}>
            <AnimatedSvgGroup scaleY={blink} originX={865} originY={306}>
              <G fill="#1b4958">
                <Circle cx={745} cy={306} r={44} />
                <Circle cx={1015} cy={306} r={44} />
                <Circle cx={760} cy={289} r={13.5} fill="#ffffff" />
                <Circle cx={1030} cy={289} r={13.5} fill="#ffffff" />
              </G>
            </AnimatedSvgGroup>
          </AnimatedSvgGroup>
          <Path d="M833 412q32-17 64 0-1 30-32 42-31-12-32-42Z" fill="#1b4958" />
          <Path d="M865 448v22m-42 12q22 12 42-12 20 24 42 12" fill="none" stroke="#1b4958" strokeWidth={12} strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={ui.state}>
      <Text style={[ui.body, { textAlign: "center", color: c.bad }]} accessibilityRole="alert">{message}</Text>
      {onRetry ? <SmallButton label="Try again" onPress={onRetry} /> : null}
    </View>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <Card style={{ padding: 24, alignItems: "center", gap: 6 }}>
      <Text style={[ui.title, { textAlign: "center" }]}>{title}</Text>
      {text ? <Text style={[ui.body, { textAlign: "center" }]}>{text}</Text> : null}
      {action}
    </Card>
  );
}

/** Inline error/notice banner. */
export function Notice({ children, tone = "bad" }: { children: ReactNode; tone?: "bad" | "good" | "warn" | "info" }) {
  const map = { bad: [c.badSoft, c.bad], good: [c.goodSoft, c.good], warn: [c.warnSoft, c.warn], info: [c.infoSoft, c.info] } as const;
  const [bg, fg] = map[tone];
  return (
    <Text style={[ui.notice, { backgroundColor: bg, color: fg }]} accessibilityRole={tone === "bad" ? "alert" : undefined}>
      {children}
    </Text>
  );
}

export function SmallButton({
  label,
  onPress,
  disabled,
  tone = "neutral",
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "neutral" | "brand" | "bad";
  style?: StyleProp<ViewStyle>;
}) {
  const color = tone === "brand" ? c.brand : tone === "bad" ? c.bad : c.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      hitSlop={4}
      style={({ pressed }) => [ui.small, tone === "brand" && { borderColor: c.brand }, pressed && { opacity: 0.7 }, disabled && { opacity: 0.4 }, style]}
    >
      <Text style={[ui.smallText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, error, hint, style, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={ui.field}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        placeholderTextColor={c.muted}
        {...props}
        onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
        style={[ui.input, focused && { borderColor: c.brand }, error ? { borderColor: c.bad } : null, props.multiline && { minHeight: 84, textAlignVertical: "top", paddingTop: 12 }, style]}
      />
      {error ? <Text style={ui.error}>{error}</Text> : hint ? <Text style={ui.meta}>{hint}</Text> : null}
    </View>
  );
}

/** Horizontal, scrollable single-choice pills (categories, sorts, dates…). */
export function Pills<T extends string>({
  options,
  value,
  onChange,
  labels,
  style,
}: {
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  labels?: Partial<Record<T, string>>;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ flexGrow: 0, marginBottom: 12 }, style]} contentContainerStyle={{ gap: 8 }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable key={o} onPress={() => onChange(o)} style={[ui.pill, on && ui.pillOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
            <Text style={[ui.pillText, on && { color: c.brand }]}>{labels?.[o] ?? o}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Segmented<T extends string>({ options, value, onChange, labels }: { options: readonly T[]; value: T; onChange: (v: T) => void; labels?: Partial<Record<T, string>> }) {
  return (
    <View style={ui.segmented}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={[ui.segment, value === o && ui.segmentOn]} accessibilityRole="tab" accessibilityState={{ selected: value === o }}>
          <Text style={[ui.pillText, value === o && { color: c.ink }]}>{labels?.[o] ?? o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A tappable list row with a chevron and optional badge count. */
export function NavRow({ title, meta, onPress, badge }: { title: string; meta?: string; onPress: () => void; badge?: number }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [ui.listItem, pressed && { opacity: 0.8 }]} accessibilityRole="button">
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={ui.rowTitle}>{title}</Text>
        {meta ? <Text style={ui.meta}>{meta}</Text> : null}
      </View>
      {badge ? <Badge count={badge} /> : null}
      <Text style={[ui.meta, { fontSize: 18 }]}>›</Text>
    </Pressable>
  );
}

export function Badge({ count, style }: { count: number; style?: StyleProp<ViewStyle> }) {
  if (!count) return null;
  return (
    <View style={[ui.badge, style]}>
      <Text style={ui.badgeText}>{count > 99 ? "99+" : count}</Text>
    </View>
  );
}

/** Remote image with a soft placeholder when there is none. */
export function Photo({ uri, style, label }: { uri: string | null | undefined; style?: StyleProp<ViewStyle>; label?: string }) {
  if (!uri) {
    return (
      <View style={[{ backgroundColor: c.surface2, alignItems: "center", justifyContent: "center" }, style]}>
        {label ? <Text style={[ui.meta, { fontFamily: fonts.sansBold }]}>{label}</Text> : null}
      </View>
    );
  }
  return <Image source={{ uri }} style={[{ backgroundColor: c.surface2 }, style as object]} accessibilityIgnoresInvertColors />;
}

export function PageHead({ eyebrow, title, lede }: { eyebrow?: string; title: string; lede?: string }) {
  return (
    <View style={ui.head}>
      {eyebrow ? <Text style={ui.eyebrow}>{eyebrow}</Text> : null}
      <Text style={ui.h1}>{title}</Text>
      {lede ? <Text style={ui.lede}>{lede}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[ui.eyebrow, ui.section, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[ui.card, style]}>
      <GlassBlur style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

export function Chip({ children, tone = "neutral", style }: { children: ReactNode; tone?: Tone; style?: StyleProp<ViewStyle> }) {
  const t = toneColors[tone];
  return (
    <View style={[ui.chip, { backgroundColor: t.bg }, style]}>
      <Text style={[ui.chipText, { color: t.fg }]}>{children}</Text>
    </View>
  );
}

export function Button({
  label,
  variant = "primary",
  style,
  ...props
}: PressableProps & { label: string; variant?: "primary" | "secondary"; style?: StyleProp<ViewStyle> }) {
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        ui.button,
        primary ? ui.buttonPrimary : ui.buttonSecondary,
        pressed && { opacity: 0.85 },
        props.disabled && { opacity: 0.5 },
        style,
      ]}
      {...props}
    >
      <Text style={[ui.buttonText, { color: primary ? "#FFFFFF" : c.ink }]}>{label}</Text>
    </Pressable>
  );
}

/** Label / value summary row (totals, details). */
export function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <Text style={strong ? ui.rowTitle : ui.body}>{label}</Text>
      <Text style={[strong ? ui.price : [ui.body, { color: c.ink }], { flexShrink: 1, textAlign: "right" }]}>{value}</Text>
    </View>
  );
}

export const ui = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: c.bg,
    backgroundImage: "radial-gradient(ellipse at top left, #deece2, transparent 48%), radial-gradient(ellipse at top right, #f3e3d5, transparent 38%)",
  },
  content: { padding: 20, paddingBottom: 56 },
  head: { marginBottom: 20 },
  eyebrow: { fontFamily: fonts.sansSemi, fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", color: c.brand },
  section: { marginTop: 28, marginBottom: 12 },
  h1: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 37, letterSpacing: -0.8, color: c.ink, marginTop: 8 },
  lede: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, color: c.muted, marginTop: 10 },
  title: { fontFamily: fonts.heading, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: c.ink },
  body: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, color: c.muted },
  meta: { fontFamily: fonts.sansMedium, fontSize: 12.5, color: c.muted },
  price: { fontFamily: fonts.sansBold, fontSize: 16, color: c.ink },
  card: {
    backgroundColor: "rgba(255,253,248,0.58)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    borderRadius: r.md,
    overflow: "hidden",
    marginBottom: 16,
    elevation: 3,
  },
  cardImage: { width: "100%", height: 200, backgroundColor: c.surface2 },
  cardBody: { padding: 16, gap: 6 },
  cardFoot: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  overlayChip: { position: "absolute", top: 12, left: 12, backgroundColor: "rgba(255,255,255,0.94)" },
  chip: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: r.pill },
  chipText: { fontFamily: fonts.sansSemi, fontSize: 11.5 },
  button: { flex: 1, minHeight: 48, borderRadius: r.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  buttonPrimary: { backgroundColor: c.brand },
  buttonSecondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.lineStrong },
  buttonText: { fontFamily: fonts.sansSemi, fontSize: 15 },
  row: { flexDirection: "row", gap: 10 },
  rowTitle: { fontFamily: fonts.sansSemi, fontSize: 15, color: c.ink },
  state: { alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 40 },
  notice: { padding: 12, marginBottom: 14, borderRadius: r.sm, overflow: "hidden", fontFamily: fonts.sansMedium, fontSize: 13.5 },
  small: { minWidth: 40, alignItems: "center", paddingHorizontal: 12, paddingVertical: 7, borderRadius: r.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface },
  smallText: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: c.ink },
  field: { gap: 6, marginBottom: 14 },
  label: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: c.inkSoft },
  input: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: c.lineStrong,
    borderRadius: r.sm,
    backgroundColor: c.surface,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: c.ink,
  },
  error: { fontFamily: fonts.sansMedium, fontSize: 12.5, color: c.bad },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: r.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface },
  pillOn: { borderColor: c.brand, backgroundColor: c.brandSoft },
  pillText: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: c.inkSoft },
  segmented: { flexDirection: "row", padding: 4, marginBottom: 18, borderRadius: r.pill, backgroundColor: c.surface2 },
  segment: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: r.pill },
  segmentOn: { backgroundColor: c.surface },
  badge: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: c.accent },
  badgeText: { fontFamily: fonts.sansBold, fontSize: 11, color: "#FFFFFF" },
  link: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: c.brand },
  headRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: r.sm + 4,
    marginBottom: 8,
  },
});
