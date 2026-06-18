import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { formatMessageTime } from '../../utils/formatTime';

function TickIcon({ status }) {
  if (status === 'read') {
    return <Text style={[styles.tick, styles.tickRead]}>✓✓</Text>;
  }
  if (status === 'delivered') {
    return <Text style={[styles.tick, styles.tickDelivered]}>✓✓</Text>;
  }
  return <Text style={[styles.tick, styles.tickSent]}>✓</Text>;
}

export default function MessageBubble({ message, isMine, onImagePress }) {
  const isSentByMe = isMine;
  const time = formatMessageTime(message.timestamp);

  return (
    <View style={[styles.wrapper, isSentByMe ? styles.wrapperRight : styles.wrapperLeft]}>
      <View
        style={[
          styles.bubble,
          isSentByMe ? styles.bubbleSent : styles.bubbleReceived,
          message.type === 'image' && styles.imageBubble,
        ]}
      >
        {message.type === 'image' && message.imageURL ? (
          <TouchableOpacity onPress={() => onImagePress?.(message.imageURL)} activeOpacity={0.9}>
            <Image
              source={{ uri: message.imageURL }}
              style={styles.image}
              resizeMode="cover"
            />
          </TouchableOpacity>
        ) : (
          <Text style={[styles.text, isSentByMe ? styles.textSent : styles.textReceived]}>
            {message.text}
          </Text>
        )}

        <View style={styles.footer}>
          <Text style={styles.time}>{time}</Text>
          {isSentByMe && <TickIcon status={message.status} />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: Spacing.sm,
    marginVertical: 2,
  },
  wrapperLeft: {
    alignItems: 'flex-start',
  },
  wrapperRight: {
    alignItems: 'flex-end',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
  },
  bubbleSent: {
    backgroundColor: Colors.bubbleSent,
    borderBottomRightRadius: 4,
  },
  bubbleReceived: {
    backgroundColor: Colors.bubbleReceived,
    borderBottomLeftRadius: 4,
  },
  imageBubble: {
    padding: 3,
    paddingBottom: 6,
  },
  text: {
    ...Typography.messageText,
  },
  textSent: {
    color: Colors.bubbleSentText,
  },
  textReceived: {
    color: Colors.bubbleReceivedText,
  },
  image: {
    width: 220,
    height: 200,
    borderRadius: 13,
    marginBottom: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    marginTop: 2,
  },
  time: {
    ...Typography.timestamp,
    color: 'rgba(255,255,255,0.45)',
    fontSize: 10,
  },
  tick: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: -1,
  },
  tickSent: {
    color: Colors.tickSent,
  },
  tickDelivered: {
    color: Colors.tickDelivered,
  },
  tickRead: {
    color: Colors.tickRead,
  },
});
