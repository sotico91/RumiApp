import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { SnowFlake } from '@/src/components/ui/SnowFlake';
import { isChristmasSeason } from '@/src/utils/season';

/** Fixed flakes (left %, top %, size px) so every header looks the same. */
const FLAKES: [number, number, number][] = [
  [4, 18, 4], [13, 62, 3], [21, 30, 5], [30, 80, 3], [38, 12, 3], [46, 52, 4],
  [55, 24, 3], [63, 70, 5], [71, 14, 4], [79, 46, 3], [87, 22, 5], [94, 64, 3],
  [9, 88, 3], [50, 90, 3], [68, 40, 3], [26, 50, 2], [83, 84, 4], [42, 34, 2],
];

/** How far a touch reaches, and how hard it pushes the flakes it reaches. */
const TOUCH_RADIUS = 90;
const TOUCH_PUSH = 36;

/** Touch point inside the header, and a counter that bumps on every touch. */
export type SnowTouch = {
  x: SharedValue<number>;
  y: SharedValue<number>;
  pulse: SharedValue<number>;
  onTouchStart: (e: GestureResponderEvent) => void;
  onTouchMove: (e: GestureResponderEvent) => void;
  ref: React.RefObject<View | null>;
};

/**
 * Lets a header blow its snow around: spread `onTouchStart` / `onTouchMove`
 * and `ref` on the header view. It only listens, so buttons keep their taps
 * and the screen keeps scrolling.
 */
export function useSnowTouch(): SnowTouch {
  const ref = useRef<View | null>(null);
  const x = useSharedValue(-1000);
  const y = useSharedValue(-1000);
  const pulse = useSharedValue(0);
  const origin = useRef({ x: 0, y: 0 });

  const push = useCallback(
    (pageX: number, pageY: number) => {
      x.value = pageX - origin.current.x;
      y.value = pageY - origin.current.y;
      pulse.value = pulse.value + 1;
    },
    [pulse, x, y]
  );

  const onTouchStart = useCallback(
    (e: GestureResponderEvent) => {
      const { pageX, pageY } = e.nativeEvent;
      // The header scrolls, so find where it sits now before placing the touch.
      ref.current?.measureInWindow((wx, wy) => {
        origin.current = { x: wx, y: wy };
        push(pageX, pageY);
      });
    },
    [push]
  );

  const onTouchMove = useCallback(
    (e: GestureResponderEvent) => push(e.nativeEvent.pageX, e.nativeEvent.pageY),
    [push]
  );

  return { x, y, pulse, onTouchStart, onTouchMove, ref };
}

function Flake({ left, top, size, index, width, height, touch, still }: {
  left: number; top: number; size: number; index: number;
  width: SharedValue<number>; height: SharedValue<number>;
  touch?: SnowTouch; still: boolean;
}) {
  // Start where the flake used to sit still, so the first frame looks the same.
  const fall = useSharedValue(top / 100);
  const pushX = useSharedValue(0);
  const pushY = useSharedValue(0);
  // Bigger flakes fall a bit faster; each one a little different.
  const duration = 9000 + (6 - size) * 1400 + (index % 4) * 700;

  useEffect(() => {
    if (still) return;
    const phase = top / 100;
    fall.value = phase;
    fall.value = withSequence(
      withTiming(1, { duration: (1 - phase) * duration, easing: Easing.linear }),
      withRepeat(
        withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration, easing: Easing.linear })),
        -1,
        false
      )
    );
  }, [duration, fall, still, top]);

  const pulse = touch?.pulse;
  const tx = touch?.x;
  const ty = touch?.y;
  useAnimatedReaction(
    () => pulse?.value ?? 0,
    (now, prev) => {
      if (!tx || !ty || prev === null || now === prev || width.value === 0) return;
      const fx = (left / 100) * width.value + pushX.value + Math.sin(fall.value * Math.PI * 2 + index) * 6;
      const fy = -size + fall.value * (height.value + size * 2) + pushY.value;
      const dx = fx - tx.value;
      const dy = fy - ty.value;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > TOUCH_RADIUS) return;
      const force = ((TOUCH_RADIUS - dist) / TOUCH_RADIUS) * TOUCH_PUSH;
      const nx = dist < 1 ? (index % 2 ? 1 : -1) : dx / dist;
      const ny = dist < 1 ? -1 : dy / dist;
      // Fly off the finger fast, then drift back into the fall.
      pushX.value = withSequence(
        withTiming(pushX.value + nx * force, { duration: 220, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.quad) })
      );
      pushY.value = withSequence(
        withTiming(pushY.value + ny * force, { duration: 220, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.quad) })
      );
    }
  );

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -size + fall.value * (height.value + size * 2) + pushY.value },
      // A slow sway so flakes drift instead of dropping straight.
      { translateX: Math.sin(fall.value * Math.PI * 2 + index) * 6 + pushX.value },
    ],
  }));

  return (
    <Animated.View
      style={[styles.flake, { left: `${left}%`, opacity: size >= 4 ? 0.75 : 0.5 }, style]}>
      <SnowFlake size={size + 3} />
    </Animated.View>
  );
}

/**
 * Soft raised snowflakes drifting down behind a petrol header, only in the
 * Christmas season. Touching the header (see `useSnowTouch`) pushes them away.
 * Never takes touches itself and is hidden from screen readers. With Reduce
 * Motion on, the flakes stay still.
 */
export function HeaderSnow({ touch }: { touch?: SnowTouch }) {
  const reduceMotion = useReducedMotion();
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      width.value = e.nativeEvent.layout.width;
      height.value = e.nativeEvent.layout.height;
    },
    [height, width]
  );

  if (!isChristmasSeason()) return null;
  return (
    <View
      pointerEvents="none"
      onLayout={onLayout}
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {FLAKES.map(([left, top, size], i) => (
        <Flake
          key={i}
          index={i}
          left={left}
          top={top}
          size={size}
          width={width}
          height={height}
          touch={reduceMotion ? undefined : touch}
          still={reduceMotion}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flake: {
    position: 'absolute',
    top: 0,
  },
});
