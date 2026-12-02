import { StyleSheet, View } from 'react-native';

import { SnowFlake } from '@/src/components/ui/SnowFlake';
import { isChristmasSeason } from '@/src/utils/season';

/** Fixed flakes (left %, top %, size px) so every header looks the same. */
const FLAKES: [number, number, number][] = [
  [4, 18, 4], [13, 62, 3], [21, 30, 5], [30, 80, 3], [38, 12, 3], [46, 52, 4],
  [55, 24, 3], [63, 70, 5], [71, 14, 4], [79, 46, 3], [87, 22, 5], [94, 64, 3],
  [9, 88, 3], [50, 90, 3], [68, 40, 3], [26, 50, 2], [83, 84, 4], [42, 34, 2],
];

/**
 * Soft raised snowflakes behind a petrol header, only in the Christmas season.
 * Purely decorative: no touches, hidden from screen readers.
 */
export function HeaderSnow() {
  if (!isChristmasSeason()) return null;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {FLAKES.map(([left, top, size], i) => (
        <SnowFlake
          key={i}
          size={size + 3}
          // Lit flakes stand out on petrol; the small ones stay quieter behind.
          style={[styles.flake, { left: `${left}%`, top: `${top}%`, opacity: size >= 4 ? 0.75 : 0.5 }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flake: {
    position: 'absolute',
  },
});
