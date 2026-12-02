import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

/**
 * One snowflake drawn as a small lit ball, the same light as the icon's hat:
 * bright top-left, cool grey bottom-right, a soft shadow under it and a tiny
 * shine. It reads raised while staying flat (no perspective).
 */
export function SnowFlake({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  const r = size / 2;
  const shadowOffset = Math.max(1, size * 0.12);
  return (
    <View style={[{ width: size, height: size }, style]}>
      {/* Contact shadow: a darker disc nudged down-right, works on both platforms. */}
      <View
        style={[
          styles.shadow,
          { width: size, height: size, borderRadius: r, left: shadowOffset * 0.6, top: shadowOffset },
        ]}
      />
      <LinearGradient
        colors={['#FFFFFF', '#F4F7FA', '#C9D5DE']}
        locations={[0, 0.45, 1]}
        start={{ x: 0.2, y: 0.15 }}
        end={{ x: 0.9, y: 1 }}
        style={{ width: size, height: size, borderRadius: r }}
      />
      {size >= 6 && (
        <View
          style={[
            styles.shine,
            {
              width: size * 0.32,
              height: size * 0.32,
              borderRadius: size * 0.16,
              left: size * 0.2,
              top: size * 0.18,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    backgroundColor: 'rgba(16,34,46,0.22)',
  },
  shine: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
});
