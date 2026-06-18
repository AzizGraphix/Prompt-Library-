import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase.config';
import { subscribeToAuthState, setOnlineStatus } from '../services/authService';
import useAuthStore from '../store/useAuthStore';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import LoadingSpinner from '../components/common/LoadingSpinner';

const navigationTheme = {
  dark: true,
  colors: {
    primary: '#00A884',
    background: '#0A0F1E',
    card: '#111827',
    text: '#F9FAFB',
    border: '#1F2937',
    notification: '#00A884',
  },
};

export default function AppNavigator() {
  const { user, isLoading, isInitialized, setUser, setUserProfile, setLoading, setInitialized } =
    useAuthStore();

  useEffect(() => {
    // Listen for Firebase Auth state changes
    const unsubAuth = subscribeToAuthState(async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        await setOnlineStatus(firebaseUser.uid, true).catch(() => {});
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
      setInitialized(true);
    });

    return unsubAuth;
  }, []);

  // Subscribe to live Firestore profile updates once logged in
  useEffect(() => {
    if (!user) return;

    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        setUserProfile({ id: snap.id, ...snap.data() });
      }
    });

    return unsub;
  }, [user?.uid]);

  if (!isInitialized || isLoading) {
    return <LoadingSpinner fullScreen message="Connecting..." />;
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      {user ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
