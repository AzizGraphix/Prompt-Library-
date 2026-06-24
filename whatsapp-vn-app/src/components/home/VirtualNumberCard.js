import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { Colors, Typography, Spacing, BorderRadius, Shadow } from '../../constants/theme';

export default function VirtualNumberCard({ virtualNumber }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(virtualNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <LinearGradient
      colors={[Colors.vnCardGradientStart, Colors.vnCardGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.border}>
        <View style={styles.content}>
          <Text style={styles.label}>YOUR VIRTUAL NUMBER</Text>
          <Text style={styles.number}>{virtualNumber}</Text>
          <Text style={styles.subtitle}>Share this number to receive messages</Text>

          <TouchableOpacity
            onPress={handleCopy}
            style={[styles.copyButton, copied && styles.copyButtonActive]}
            activeOpacity={0.8}
          >
            <Text style={styles.copyText}>{copied ? '✓  Copied!' : '⧉  Copy Number'}</Text>
          </TouchableOpacity>
        </View>

        {/* Decorative corner accent */}
        <View style={styles.accentDot} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    margin: Spacing.md,
    borderRadius: BorderRadius.lg,
    ...Shadow.medium,
  },
  border: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.vnCardBorder,
    padding: Spacing.lg,
    overflow: 'hidden',
  },
  content: {
    alignItems: 'center',
  },
  label: {
    ...Typography.labelSmall,
    color: Colors.accentLight,
    marginBottom: Spacing.sm,
    letterSpacing: 1.5,
  },
  number: {
    ...Typography.mono,
    color: Colors.textPrimary,
    fontSize: 26,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  copyButton: {
    backgroundColor: 'rgba(124, 58, 237, 0.25)',
    borderWidth: 1,
    borderColor: Colors.accentLight,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  copyButtonActive: {
    backgroundColor: 'rgba(0, 168, 132, 0.25)',
    borderColor: Colors.primary,
  },
  copyText: {
    ...Typography.label,
    color: Colors.accentLight,
    fontSize: 13,
  },
  accentDot: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(124, 58, 237, 0.12)',
  },
});
