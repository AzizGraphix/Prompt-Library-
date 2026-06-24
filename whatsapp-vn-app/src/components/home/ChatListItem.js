import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Avatar from '../common/Avatar';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { formatChatTime } from '../../utils/formatTime';

export default function ChatListItem({ chat, myUid, otherUser, onPress }) {
  const unreadCount = chat[`unreadCount_${myUid}`] || 0;
  const lastMsg = chat.lastMessageText || '';
  const time = formatChatTime(chat.lastMessageTime);

  return (
    <TouchableOpacity onPress={onPress} style={styles.container} activeOpacity={0.7}>
      <View style={styles.avatarWrapper}>
        <Avatar
          photoURL={otherUser?.photoURL}
          virtualNumber={otherUser?.virtualNumber}
          size={52}
        />
        {otherUser?.isOnline && <View style={styles.onlineDot} />}
      </View>

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={1}>
            {otherUser?.displayName || otherUser?.virtualNumber || '...'}
          </Text>
          <Text style={[styles.time, unreadCount > 0 && styles.timeUnread]}>{time}</Text>
        </View>

        <View style={styles.previewRow}>
          <Text style={[styles.preview, unreadCount > 0 && styles.previewUnread]} numberOfLines={1}>
            {lastMsg || 'Tap to start chatting'}
          </Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.divider} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Colors.background,
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 14,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: Colors.online,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    ...Typography.labelLarge,
    color: Colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  time: {
    ...Typography.timestamp,
    color: Colors.textMuted,
    fontSize: 12,
  },
  timeUnread: {
    color: Colors.primary,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  preview: {
    ...Typography.body,
    color: Colors.textSecondary,
    flex: 1,
    marginRight: 8,
  },
  previewUnread: {
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  badgeText: {
    ...Typography.labelSmall,
    color: '#fff',
    fontSize: 10,
  },
  divider: {
    position: 'absolute',
    bottom: 0,
    left: 70,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.divider,
  },
});
