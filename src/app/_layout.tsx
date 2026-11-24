import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../context/AppContext';
import { maybePromptUpdate } from '../updates';
import LockScreen from '../components/LockScreen';
import { colors } from '../theme';

function AppShell() {
  const { ready, secretMode } = useApp();
  const checked = useRef(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setLocked(secretMode), 0);
    return () => clearTimeout(id);
  }, [secretMode]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && secretMode) setLocked(true);
    });
    return () => subscription.remove();
  }, [secretMode]);

  useEffect(() => {
    if (!ready || checked.current) return;
    checked.current = true;
    void maybePromptUpdate();
  }, [ready]);

  return (
    <>
      <StatusBar style="light" />
      {locked && ready ? (
        <LockScreen onUnlock={() => setLocked(false)} />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.ink },
            animation: 'slide_from_right',
          }}
        />
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
