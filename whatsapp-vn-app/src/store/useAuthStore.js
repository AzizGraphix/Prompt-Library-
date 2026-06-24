import { create } from 'zustand';

const useAuthStore = create((set) => ({
  user: null,
  userProfile: null,
  isLoading: true,
  isInitialized: false,

  setUser: (user) => set({ user }),
  setUserProfile: (userProfile) => set({ userProfile }),
  setLoading: (isLoading) => set({ isLoading }),
  setInitialized: (isInitialized) => set({ isInitialized }),

  updateUserProfile: (updates) =>
    set((state) => ({
      userProfile: state.userProfile ? { ...state.userProfile, ...updates } : updates,
    })),

  clearAuth: () => set({ user: null, userProfile: null, isLoading: false }),
}));

export default useAuthStore;
