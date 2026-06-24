import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase.config';
import useAuthStore from '../../store/useAuthStore';
import useChatStore from '../../store/useChatStore';
import { subscribeToChatList, findUserByVirtualNumber, getOrCreateChat } from '../../services/chatService';
import { logoutUser } from '../../services/authService';
import VirtualNumberCard from '../../components/home/VirtualNumberCard';
import ChatListItem from '../../components/home/ChatListItem';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Avatar from '../../components/common/Avatar';
import { Colors, Typography, Spacing, BorderRadius, Shadow } from '../../constants/theme';

export default function HomeScreen({ navigation }) {
  const { user, userProfile } = useAuthStore();
  const { chats, isLoadingChats, setChats, setLoadingChats } = useChatStore();

  const [otherUsers, setOtherUsers] = useState({});
  const [newChatModal, setNewChatModal] = useState(false);
  const [vnInput, setVnInput] = useState('');
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [vnError, setVnError] = useState('');

  // Subscribe to chat list
  useEffect(() => {
    if (!user) return;
    setLoadingChats(true);
    const unsub = subscribeToChatList(user.uid, (data) => {
      setChats(data);
      setLoadingChats(false);
    });
    return unsub;
  }, [user?.uid]);

  // Resolve other-participant profiles for each chat
  useEffect(() => {
    chats.forEach(async (chat) => {
      const otherId = chat.participants.find((p) => p !== user?.uid);
      if (!otherId || otherUsers[otherId]) return;
      const snap = await getDoc(doc(db, 'users', otherId));
      if (snap.exists()) {
        setOtherUsers((prev) => ({ ...prev, [otherId]: { id: snap.id, ...snap.data() } }));
      }
    });
  }, [chats]);

  const handleOpenChat = useCallback(
    (chat) => {
      const otherId = chat.participants.find((p) => p !== user?.uid);
      const other = otherUsers[otherId];
      navigation.navigate('Chat', {
        chatId: chat.id,
        otherUserId: otherId,
        displayName: other?.displayName,
        virtualNumber: other?.virtualNumber,
        photoURL: other?.photoURL,
      });
    },
    [user?.uid, otherUsers, navigation]
  );

  const handleStartNewChat = useCallback(async () => {
    const vn = vnInput.trim().toUpperCase();
    setVnError('');

    if (!vn) {
      setVnError('Please enter a Virtual Number.');
      return;
    }
    if (vn === userProfile?.virtualNumber) {
      setVnError("You can't chat with yourself.");
      return;
    }

    setIsStartingChat(true);
    try {
      const other = await findUserByVirtualNumber(vn);
      if (!other) {
        setVnError('No user found with this Virtual Number.');
        return;
      }

      const chatId = await getOrCreateChat(user.uid, other.id);
      setNewChatModal(false);
      setVnInput('');

      navigation.navigate('Chat', {
        chatId,
        otherUserId: other.id,
        displayName: other.displayName,
        virtualNumber: other.virtualNumber,
        photoURL: other.photoURL,
      });
    } catch (err) {
      Alert.alert('Error', 'Could not start chat. Please try again.');
    } finally {
      setIsStartingChat(false);
    }
  }, [vnInput, user?.uid, userProfile?.virtualNumber, navigation]);

  const handleLogout = useCallback(async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logoutUser(user?.uid);
        },
      },
    ]);
  }, [user?.uid]);

  const renderChat = useCallback(
    ({ item }) => {
      const otherId = item.participants.find((p) => p !== user?.uid);
      const other = otherUsers[otherId];
      return (
        <ChatListItem
          chat={item}
          myUid={user?.uid}
          otherUser={other}
          onPress={() => handleOpenChat(item)}
        />
      );
    },
    [user?.uid, otherUsers, handleOpenChat]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>VN Chat</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.avatarButton}>
          <Avatar
            photoURL={userProfile?.photoURL}
            virtualNumber={userProfile?.virtualNumber}
            size={36}
          />
        </TouchableOpacity>
      </View>

      {/* Virtual Number Card */}
      {userProfile?.virtualNumber && (
        <VirtualNumberCard virtualNumber={userProfile.virtualNumber} />
      )}

      {/* Chat List */}
      {isLoadingChats ? (
        <LoadingSpinner message="Loading chats..." />
      ) : chats.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>💬</Text>
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the + button to start a chat using someone's Virtual Number
          </Text>
        </View>
      ) : (
        <FlatList
          data={chats}
          renderItem={renderChat}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setNewChatModal(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* New Chat Modal */}
      <Modal visible={newChatModal} transparent animationType="slide" statusBarTranslucent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            onPress={() => {
              setNewChatModal(false);
              setVnInput('');
              setVnError('');
            }}
            activeOpacity={1}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>New Chat</Text>
            <Text style={styles.modalSubtitle}>
              Enter the recipient's Virtual Number (e.g. VN-A3X9MQ)
            </Text>

            <TextInput
              style={[styles.vnInput, vnError && styles.vnInputError]}
              value={vnInput}
              onChangeText={(t) => {
                setVnInput(t.toUpperCase());
                setVnError('');
              }}
              placeholder="VN-XXXXXX"
              placeholderTextColor={Colors.inputPlaceholder}
              autoCapitalize="characters"
              maxLength={9}
              selectionColor={Colors.primary}
              autoFocus
            />
            {vnError ? <Text style={styles.vnErrorText}>{vnError}</Text> : null}

            <TouchableOpacity
              style={[styles.startButton, isStartingChat && styles.startButtonLoading]}
              onPress={handleStartNewChat}
              disabled={isStartingChat}
              activeOpacity={0.85}
            >
              <Text style={styles.startButtonText}>
                {isStartingChat ? 'Finding user...' : 'Start Chat'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.headerBackground,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
  },
  avatarButton: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  listContent: {
    paddingBottom: 90,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.fab,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.large,
  },
  fabText: {
    fontSize: 30,
    color: '#fff',
    fontWeight: '300',
    marginTop: -2,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  modalSheet: {
    backgroundColor: Colors.surfaceElevated,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: Spacing.lg,
    paddingBottom: 40,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomWidth: 0,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textMuted,
    alignSelf: 'center',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  modalSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  vnInput: {
    backgroundColor: Colors.inputBackground,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    ...Typography.mono,
    fontSize: 18,
    color: Colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 3,
    marginBottom: Spacing.xs,
  },
  vnInputError: {
    borderColor: Colors.error,
  },
  vnErrorText: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  startButton: {
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  startButtonLoading: {
    opacity: 0.6,
  },
  startButtonText: {
    ...Typography.labelLarge,
    color: '#fff',
  },
});
