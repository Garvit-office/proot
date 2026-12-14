import MaskedViewLibrary from "@react-native-masked-view/masked-view";
import type { ComponentType, ComponentProps, ReactElement } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Defs, LinearGradient, Rect, Stop, Svg } from "react-native-svg";
import { GlassBlur, TAB_HEADER_HEIGHT } from "@/components/ui";
import type { HeaderBackdropProps } from "./HeaderBackdrop";

const BACKDROP_HEIGHT = TAB_HEADER_HEIGHT + 8;

type MaskedViewProps = ComponentProps<typeof View> & {
  maskElement: ReactElement;
  androidRenderingMode?: "software" | "hardware";
};
const MaskedView = MaskedViewLibrary as ComponentType<MaskedViewProps>;

export default function HeaderBackdrop({ progress, target, topInset }: HeaderBackdropProps) {
  const opacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const fadeStart = `${((topInset + BACKDROP_HEIGHT * 0.68) / (topInset + BACKDROP_HEIGHT)) * 100}%`;

  return (
    <Animated.View pointerEvents="none" style={[styles.backdrop, { height: topInset + BACKDROP_HEIGHT, opacity }]}>
      <MaskedView
        style={StyleSheet.absoluteFill}
        androidRenderingMode="software"
        maskElement={
          <View style={StyleSheet.absoluteFill}>
            <Svg style={StyleSheet.absoluteFill}>
              <Defs>
                <LinearGradient id="headerFadeMask" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#fff" stopOpacity={1} />
                  <Stop offset={fadeStart} stopColor="#fff" stopOpacity={1} />
                  <Stop offset="100%" stopColor="#fff" stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#headerFadeMask)" />
            </Svg>
          </View>
        }
      >
        <View style={StyleSheet.absoluteFill}>
          <GlassBlur intensity={45} tint="default" target={target} style={StyleSheet.absoluteFill} />
          <Svg style={StyleSheet.absoluteFill}>
            <Rect width="100%" height="100%" fill="#fffdf8" fillOpacity={0.65} />
          </Svg>
        </View>
      </MaskedView>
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
