import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  Modal,
  Image,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../../firebase.config';
import useAuthStore from '../../store/useAuthStore';
import useChatStore from '../../store/useChatStore';
import {
  subscribeToMessages,
  sendTextMessage,
  sendImageMessage,
  markMessagesAsRead,
  setTypingStatus,
} from '../../services/chatService';
import { uploadChatImage } from '../../services/storageService';
import MessageBubble from '../../components/chat/MessageBubble';
import TypingIndicator from '../../components/chat/TypingIndicator';
import MessageInput from '../../components/chat/MessageInput';
import Avatar from '../../components/common/Avatar';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { formatDateSeparator, isSameDay } from '../../utils/formatTime';

function DateSeparator({ label }) {
  return (
    <View style={styles.dateSeparator}>
      <View style={styles.dateSeparatorLine} />
      <Text style={styles.dateSeparatorText}>{label}</Text>
      <View style={styles.dateSeparatorLine} />
    </View>
  );
}

export default function ChatScreen({ route, navigation }) {
  const { chatId, otherUserId, displayName, virtualNumber, photoURL } = route.params;

  const { user } = useAuthStore();
  const { activeMessages, setActiveMessages, clearActiveChat } = useChatStore();

  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [otherUserOnline, setOtherUserOnline] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [lightboxImage, setLightboxImage] = useState(null);

  const flatListRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Set custom header
  useEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <TouchableOpacity style={styles.headerTitle} activeOpacity={0.8}>
          <Avatar photoURL={photoURL} virtualNumber={virtualNumber} size={36} />
          <View style={styles.headerInfo}>
            <Text style={styles.headerName} numberOfLines={1}>
              {displayName || virtualNumber}
            </Text>
            <Text style={styles.headerStatus}>
              {otherUserTyping ? 'typing...' : otherUserOnline ? 'online' : virtualNumber}
            </Text>
          </View>
        </TouchableOpacity>
      ),
    });
  }, [otherUserTyping, otherUserOnline, displayName, virtualNumber]);

  // Subscribe to messages
  useEffect(() => {
    const unsub = subscribeToMessages(chatId, (msgs) => {
      setActiveMessages(msgs);
      // Mark as read when messages arrive and we're in this chat
      markMessagesAsRead(chatId, user.uid).catch(() => {});
    });

    return () => {
      unsub();
      clearActiveChat();
    };
  }, [chatId]);

  // Subscribe to other user's presence + typing
  useEffect(() => {
    if (!otherUserId) return;

    const userUnsub = onSnapshot(doc(db, 'users', otherUserId), (snap) => {
      if (snap.exists()) {
        setOtherUserOnline(snap.data().isOnline || false);
      }
    });

    const chatUnsub = onSnapshot(doc(db, 'chats', chatId), (snap) => {
      if (snap.exists()) {
        setOtherUserTyping(snap.data()[`typing_${otherUserId}`] || false);
      }
    });

    return () => {
      userUnsub();
      chatUnsub();
    };
  }, [otherUserId, chatId]);

  // Auto scroll to bottom
  useEffect(() => {
    if (activeMessages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [activeMessages.length, otherUserTyping]);

  const handleSendText = useCallback(
    async (text) => {
      try {
        await sendTextMessage(chatId, user.uid, text);
      } catch {
        Alert.alert('Error', 'Failed to send message.');
      }
    },
    [chatId, user.uid]
  );

  const handleSendImage = useCallback(
    async (uri) => {
      try {
        setUploadProgress(0);
        const url = await uploadChatImage(uri, chatId, user.uid, setUploadProgress);
        await sendImageMessage(chatId, user.uid, url);
      } catch {
        Alert.alert('Error', 'Failed to send image.');
      } finally {
        setUploadProgress(0);
      }
    },
    [chatId, user.uid]
  );

  const handleTypingChange = useCallback(
    (isTyping) => {
      setTypingStatus(chatId, user.uid, isTyping).catch(() => {});
    },
    [chatId, user.uid]
  );

  const renderMessage = useCallback(
    ({ item, index }) => {
      const prevItem = index > 0 ? activeMessages[index - 1] : null;
      const showDateSeparator = !prevItem || !isSameDay(prevItem.timestamp, item.timestamp);

      return (
        <>
          {showDateSeparator && item.timestamp && (
            <DateSeparator label={formatDateSeparator(item.timestamp)} />
          )}
          <MessageBubble
            message={item}
            isMine={item.senderId === user.uid}
            onImagePress={(url) => setLightboxImage(url)}
          />
        </>
      );
    },
    [activeMessages, user.uid]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.headerBackground} />

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={activeMessages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListFooterComponent={otherUserTyping ? <TypingIndicator /> : null}
      />

      {/* Input */}
      <MessageInput
        onSendText={handleSendText}
        onSendImage={handleSendImage}
        onTypingChange={handleTypingChange}
        uploadProgress={uploadProgress}
      />

      {/* Image Lightbox */}
      <Modal visible={!!lightboxImage} transparent animationType="fade">
        <TouchableOpacity
          style={styles.lightboxOverlay}
          onPress={() => setLightboxImage(null)}
          activeOpacity={1}
        >
          {lightboxImage && (
            <Image
              source={{ uri: lightboxImage }}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
          )}
          <Text style={styles.lightboxClose}>✕</Text>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerInfo: {
    justifyContent: 'center',
  },
  headerName: {
    ...Typography.labelLarge,
    color: Colors.textPrimary,
    maxWidth: 180,
  },
  headerStatus: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontSize: 11,
  },
  messageList: {
    paddingVertical: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  dateSeparator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: 8,
  },
  dateSeparatorLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
  },
  dateSeparatorText: {
    ...Typography.labelSmall,
    color: Colors.textMuted,
    fontSize: 11,
  },
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxImage: {
    width: '100%',
    height: '85%',
  },
  lightboxClose: {
    position: 'absolute',
    top: 52,
    right: 20,
    fontSize: 24,
    color: '#fff',
    fontWeight: '600',
  },
});
