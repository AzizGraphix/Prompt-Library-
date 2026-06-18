import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { Colors } from '../../constants/colors';

// Minimalist faceless vector avatar — generated from the virtualNumber seed
function FacelessAvatar({ size, colorIndex }) {
  const palette = [
    ['#1E3A5F', '#4A90D9'],
    ['#1A3A2A', '#4CAF82'],
    ['#3A1A2A', '#D94A7A'],
    ['#2A1A3A', '#9B4AE8'],
    ['#3A2A1A', '#E8934A'],
    ['#1A2A3A', '#4AB5E8'],
  ];
  const [bg, accent] = palette[colorIndex % palette.length];

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Background circle */}
      <Circle cx="50" cy="50" r="50" fill={bg} />
      {/* Head */}
      <Circle cx="50" cy="38" r="18" fill={accent} opacity="0.9" />
      {/* Body silhouette */}
      <Ellipse cx="50" cy="82" rx="24" ry="18" fill={accent} opacity="0.7" />
    </Svg>
  );
}

function getColorIndex(virtualNumber) {
  if (!virtualNumber) return 0;
  let hash = 0;
  for (let i = 0; i < virtualNumber.length; i++) {
    hash = virtualNumber.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 6;
}

export default function Avatar({ photoURL, virtualNumber, size = 48, style }) {
  const colorIndex = getColorIndex(virtualNumber);

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }, style]}>
      {photoURL ? (
        <Image
          source={{ uri: photoURL }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : (
        <FacelessAvatar size={size} colorIndex={colorIndex} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
});
