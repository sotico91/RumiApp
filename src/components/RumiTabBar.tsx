import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { type Tabs } from 'expo-router';
import { type ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from '@/src/hooks/useKeyboardVisible';
import { colors, radius, shadow, space, type } from '@/src/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const BAR_HEIGHT = 64;
/** Side margin of the floating bar. */
const BAR_SIDE = space.md;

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

/** Floating translucent tab bar: five even tabs, the active one on a soft petrol pill. */
export function RumiTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  if (keyboardVisible) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { bottom: tabBarBottomGap(insets.bottom) }]}>
      <View style={styles.bar}>
        <BarBackground />
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const color = focused ? colors.action.secondary : colors.text.tertiary;
          const label = typeof options.title === 'string' ? options.title : route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={styles.tab}>
              {/* Keyed by state: Android drops the corners when the background
                changes on an existing view, so the pill is drawn fresh. */}
              <View
                key={focused ? 'on' : 'off'}
                style={[styles.iconPill, focused && styles.iconPillOn]}>
                {options.tabBarIcon?.({ focused, color, size: 22 })}
              </View>
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                style={[styles.label, { color }, focused && styles.labelOn]}>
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
  iconPill: {
    width: 52,
    height: 30,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillOn: {
    backgroundColor: 'rgba(27,58,75,0.08)',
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
