import { create } from 'zustand';

const useChatStore = create((set, get) => ({
  chats: [],
  activeMessages: [],
  activeChat: null,
  isLoadingChats: false,
  isLoadingMessages: false,

  setChats: (chats) => set({ chats }),
  setActiveMessages: (activeMessages) => set({ activeMessages }),
  setActiveChat: (activeChat) => set({ activeChat }),
  setLoadingChats: (isLoadingChats) => set({ isLoadingChats }),
  setLoadingMessages: (isLoadingMessages) => set({ isLoadingMessages }),

  appendMessage: (message) =>
    set((state) => {
      const exists = state.activeMessages.some((m) => m.id === message.id);
      if (exists) return state;
      return { activeMessages: [...state.activeMessages, message] };
    }),

  updateMessage: (messageId, updates) =>
    set((state) => ({
      activeMessages: state.activeMessages.map((m) =>
        m.id === messageId ? { ...m, ...updates } : m
      ),
    })),

  clearActiveChat: () => set({ activeChat: null, activeMessages: [] }),

  updateChatLastMessage: (chatId, lastMessage, lastMessageTime) =>
    set((state) => ({
      chats: state.chats.map((c) =>
        c.id === chatId ? { ...c, lastMessage, lastMessageTime } : c
      ),
    })),

  resetUnread: (chatId) =>
    set((state) => ({
      chats: state.chats.map((c) =>
        c.id === chatId ? { ...c, [`unreadCount_${get().myUid}`]: 0 } : c
      ),
    })),
}));

export default useChatStore;
