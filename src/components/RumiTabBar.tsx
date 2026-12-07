import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { type Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { type ComponentProps, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from '@/src/hooks/useKeyboardVisible';
import { colors, radius, shadow, space, type } from '@/src/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const BAR_HEIGHT = 64;
/** Side margin of the floating bar. */
const BAR_SIDE = space.md;
/** The active-tab pill behind the icon. */
const PILL_W = 52;
const PILL_H = 30;
/** Icon (30) + gap (2) + label (16), centered in the bar: the pill's top. */
const PILL_TOP = (BAR_HEIGHT - (PILL_H + 2 + 16)) / 2;
const SPRING = { damping: 18, stiffness: 260, mass: 0.6 };
/** Follows the finger with a little lag, like a drop of water. */
const FOLLOW = { damping: 22, stiffness: 520, mass: 0.4 };

const useLiquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

/** Gap between the bar and the bottom edge: sits inside the home indicator area. */
function tabBarBottomGap(bottomInset: number) {
  return bottomInset > 0 ? Math.max(bottomInset - space.md, space.sm) : space.md;
}

/**
 * Room the floating bar takes from the bottom of the screen, so content and
 * things floating above it (Home's +, toasts) can sit clear.
 */
export function tabBarHeight(bottomInset: number) {
  return BAR_HEIGHT + tabBarBottomGap(bottomInset);
}

/** The bar's translucent fill: Liquid Glass on iOS 26+, blur on older iOS, near-solid on Android. */
function BarBackground() {
  if (useLiquidGlass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor="rgba(255,252,246,0.55)"
        style={StyleSheet.absoluteFill}
      />
    );
  }
  if (Platform.OS === 'ios') {
    return (
      <>
        <BlurView intensity={60} tint="systemChromeMaterialLight" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, styles.blurTint]} />
      </>
    );
  }
  // Android: native blur is slow and patchy, a near-solid surface reads the same.
  return <View style={[StyleSheet.absoluteFill, styles.androidFill]} />;
}

/**
 * Floating translucent tab bar: five even tabs, the active one on a soft petrol pill.
 * Sliding a finger along the bar drags the pill like a drop of water; the tab
 * under the finger opens on release, with a light tick each time it crosses a tab.
 */
export function RumiTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const count = state.routes.length;

  const [barW, setBarW] = useState(0);
  const tabW = barW / count;
  const [hover, setHover] = useState<number | null>(null);
  const hoverRef = useRef<number | null>(null);

  const pillX = useSharedValue(0);
  const drag = useSharedValue(0);
  const placed = useRef(false);

  const restX = (i: number) => i * tabW + (tabW - PILL_W) / 2;

  // Pill rests under the active tab: jumps there on first layout, glides after.
  useEffect(() => {
    if (!tabW || hoverRef.current != null) return;
    if (!placed.current) {
      pillX.value = restX(state.index);
      placed.current = true;
    } else {
      pillX.value = withSpring(restX(state.index), SPRING);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index, tabW]);

  const goTo = (index: number) => {
    const route = state.routes[index];
    const focused = state.index === index;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  // Latest values for the pan handlers, which are created once.
  const live = useRef({ tabW, barW, count, goTo, restX, index: state.index });
  live.current = { tabW, barW, count, goTo, restX, index: state.index };

  const pan = useMemo(() => {
    const track = (screenX: number) => {
      const { tabW: w, barW: bw, count: n } = live.current;
      if (!w) return;
      // The dock spans the screen less BAR_SIDE on each side.
      const x = screenX - BAR_SIDE;
      pillX.value = withSpring(Math.min(Math.max(x - PILL_W / 2, 0), bw - PILL_W), FOLLOW);
      const i = Math.min(Math.max(Math.floor(x / w), 0), n - 1);
      if (i !== hoverRef.current) {
        hoverRef.current = i;
        setHover(i);
        Haptics.selectionAsync().catch(() => {});
      }
    };
    const settle = (open: boolean) => {
      const target = open && hoverRef.current != null ? hoverRef.current : live.current.index;
      hoverRef.current = null;
      setHover(null);
      drag.value = withSpring(0, SPRING);
      pillX.value = withSpring(live.current.restX(target), SPRING);
      if (open) live.current.goTo(target);
    };
    return PanResponder.create({
      // Taps stay with each tab's Pressable; a sideways slide takes over.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: (_, g) => {
        drag.value = withSpring(1, SPRING);
        track(g.moveX);
      },
      onPanResponderMove: (_, g) => track(g.moveX),
      onPanResponderRelease: () => settle(true),
      onPanResponderTerminate: () => settle(false),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: pillX.value },
      { scaleX: interpolate(drag.value, [0, 1], [1, 1.3]) },
      { scaleY: interpolate(drag.value, [0, 1], [1, 1.45]) },
    ],
  }));
  // White lens over the pill while dragging; opacity only (Android keeps the corners).
  const lensStyle = useAnimatedStyle(() => ({ opacity: drag.value }));

  if (keyboardVisible) return null;

  const shown = hover ?? state.index;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { bottom: tabBarBottomGap(insets.bottom) }]}>
      <View
        style={styles.bar}
        onLayout={(e) => setBarW(e.nativeEvent.layout.width)}
        {...pan.panHandlers}>
        <BarBackground />
        {barW > 0 && (
          <Animated.View pointerEvents="none" style={[styles.pill, pillStyle]}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.lens, lensStyle]} />
          </Animated.View>
        )}
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const on = shown === index;
          const color = on ? colors.action.secondary : colors.text.tertiary;
          const label = typeof options.title === 'string' ? options.title : route.name;

          return (
            <Pressable
              key={route.key}
              onPress={() => goTo(index)}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: state.index === index }}
              accessibilityLabel={label}
              style={styles.tab}>
              <View style={styles.iconBox}>
                {options.tabBarIcon?.({ focused: on, color, size: 22 })}
              </View>
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                style={[styles.label, { color }, on && styles.labelOn]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: BAR_SIDE,
    right: BAR_SIDE,
    // Shadow on the outer view: the inner one clips to its corners.
    borderRadius: radius.xl,
    ...shadow.e2,
  },
  bar: {
    flexDirection: 'row',
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.7)',
    ...shadow.e2,
  },
  blurTint: {
    backgroundColor: 'rgba(255,252,246,0.55)',
  },
  androidFill: {
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  tab: {
    flex: 1,
    height: BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconBox: {
    width: PILL_W,
    height: PILL_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    left: 0,
    top: PILL_TOP,
    width: PILL_W,
    height: PILL_H,
    borderRadius: radius.full,
    overflow: 'hidden',
    backgroundColor: 'rgba(27,58,75,0.08)',
  },
  lens: {
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(27,58,75,0.12)',
  },
  label: {
    ...type.caption,
    fontFamily: type.overline.fontFamily,
    fontSize: 12,
    lineHeight: 16,
  },
  labelOn: {
    fontFamily: type.title.fontFamily,
  },
});
