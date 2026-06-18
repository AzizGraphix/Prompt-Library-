# Firestore Schema — VN Chat

## Collection: `users`

Each document ID = Firebase Auth UID.

```
users/{uid}
├── uid              : string   — Firebase Auth UID (mirrors doc ID)
├── email            : string   — login email (immutable)
├── displayName      : string   — chosen display name
├── virtualNumber    : string   — "VN-A3X9MQ" format (immutable, unique)
├── photoURL         : string?  — Firebase Storage download URL or null
├── status           : string   — status message (default: "Hey there!")
├── isOnline         : boolean  — live presence flag
├── lastSeen         : Timestamp
└── createdAt        : Timestamp (immutable)
```

**Indexes:**
- `virtualNumber ASC` (for VN lookup queries)

---

## Collection: `chats`

Document ID = `[uid1, uid2].sort().join('_')` — deterministic, prevents duplicate rooms.

```
chats/{chatId}
├── participants          : string[]    — exactly [uid1, uid2]
├── lastMessage           : map?        — { type: 'text'|'image', text: string }
├── lastMessageText       : string      — plain text preview for list rendering
├── lastMessageTime       : Timestamp?  — used for ordering the chat list
├── unreadCount_{uid1}    : number      — unread count for user 1
├── unreadCount_{uid2}    : number      — unread count for user 2
├── typing_{uid1}         : boolean     — live typing indicator for user 1
├── typing_{uid2}         : boolean     — live typing indicator for user 2
└── createdAt             : Timestamp
```

**Indexes:**
- `participants ARRAY_CONTAINS + lastMessageTime DESC` (for chat list query)

---

## Subcollection: `chats/{chatId}/messages`

```
chats/{chatId}/messages/{messageId}
├── senderId   : string     — UID of the sender
├── type       : 'text' | 'image'
├── text       : string?    — message body (null for images)
├── imageURL   : string?    — Firebase Storage URL (null for text)
├── timestamp  : Timestamp  — server timestamp
└── status     : 'sent' | 'delivered' | 'read'
```

**Indexes:**
- `timestamp ASC` (for chronological message loading)
- `status IN + senderId !=` (for bulk read-status updates)

---

## Firebase Storage Structure

```
/avatars/{uid}/profile.jpg
/chats/{chatId}/images/{timestamp}_{senderId}.jpg
```

---

## Status Lifecycle

```
Message created → status: 'sent'
Recipient's device receives → status: 'delivered'   (set immediately server-side)
Recipient opens the chat   → status: 'read'          (markMessagesAsRead())
```

Single tick  = sent
Double tick  = delivered
Blue tick    = read
