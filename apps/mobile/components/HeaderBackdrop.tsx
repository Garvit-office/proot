import type { ComponentProps } from "react";
import { Animated, StyleSheet } from "react-native";
import { Defs, LinearGradient, Rect, Stop, Svg } from "react-native-svg";
import { GlassBlur, TAB_HEADER_HEIGHT } from "@/components/ui";

export type HeaderBackdropProps = {
  progress: Animated.Value;
  target?: ComponentProps<typeof GlassBlur>["target"];
  topInset: number;
};

const BACKDROP_HEIGHT = TAB_HEADER_HEIGHT + 8;

export default function HeaderBackdrop({ progress, target, topInset }: HeaderBackdropProps) {
  const opacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const fadeStart = `${((topInset + BACKDROP_HEIGHT * 0.68) / (topInset + BACKDROP_HEIGHT)) * 100}%`;

  return (
    <Animated.View pointerEvents="none" style={[styles.backdrop, { height: topInset + BACKDROP_HEIGHT, opacity }]}>
      <GlassBlur intensity={45} tint="default" target={target} style={StyleSheet.absoluteFill} />
      <Svg style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="headerTint" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#fffdf8" stopOpacity={0.65} />
            <Stop offset={fadeStart} stopColor="#fffdf8" stopOpacity={0.65} />
            <Stop offset="100%" stopColor="#fffdf8" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#headerTint)" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: BACKDROP_HEIGHT,
  },
});
