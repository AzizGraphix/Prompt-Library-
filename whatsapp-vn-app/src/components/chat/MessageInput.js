import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Text,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';

export default function MessageInput({
  onSendText,
  onSendImage,
  onTypingChange,
  disabled = false,
  uploadProgress,
}) {
  const [text, setText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const typingTimeout = useRef(null);

  const handleTextChange = useCallback(
    (value) => {
      setText(value);

      // Debounced typing indicator
      if (onTypingChange) {
        onTypingChange(true);
        clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => onTypingChange(false), 2000);
      }
    },
    [onTypingChange]
  );

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendText(trimmed);
    setText('');
    if (onTypingChange) {
      clearTimeout(typingTimeout.current);
      onTypingChange(false);
    }
  }, [text, onSendText, onTypingChange]);

  const handleImagePick = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setIsUploading(true);
      try {
        await onSendImage(result.assets[0].uri);
      } finally {
        setIsUploading(false);
      }
    }
  }, [onSendImage]);

  const canSend = text.trim().length > 0 && !disabled;

  return (
    <View style={styles.container}>
      {isUploading && (
        <View style={styles.uploadBar}>
          <View style={[styles.uploadProgress, { width: `${uploadProgress || 0}%` }]} />
          <Text style={styles.uploadText}>Uploading image... {uploadProgress || 0}%</Text>
        </View>
      )}

      <View style={styles.inputRow}>
        {/* Attach button */}
        <TouchableOpacity
          onPress={handleImagePick}
          disabled={disabled || isUploading}
          style={styles.iconButton}
          activeOpacity={0.7}
        >
          <Text style={styles.iconText}>📎</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          value={text}
          onChangeText={handleTextChange}
          placeholder="Message"
          placeholderTextColor={Colors.inputPlaceholder}
          multiline
          maxLength={2000}
          editable={!disabled}
          selectionColor={Colors.primary}
          returnKeyType="default"
        />

        {/* Send / Mic toggle */}
        <TouchableOpacity
          onPress={canSend ? handleSend : undefined}
          style={[styles.sendButton, canSend && styles.sendButtonActive]}
          activeOpacity={0.8}
        >
          {canSend ? (
            <Text style={styles.sendIcon}>➤</Text>
          ) : (
            <Text style={styles.micIcon}>🎙</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.headerBackground,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  uploadBar: {
    height: 28,
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  uploadProgress: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.primary,
    opacity: 0.25,
  },
  uploadText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  iconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  iconText: {
    fontSize: 22,
  },
  input: {
    flex: 1,
    ...Typography.bodyLarge,
    color: Colors.textPrimary,
    backgroundColor: Colors.inputBackground,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : 8,
    paddingBottom: Platform.OS === 'ios' ? 10 : 8,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  sendButtonActive: {
    backgroundColor: Colors.primary,
  },
  sendIcon: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 2,
  },
  micIcon: {
    fontSize: 20,
  },
});
