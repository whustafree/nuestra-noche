import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { ColorValue } from 'react-native';
import { colors } from '../../theme';

const icon = (name: string) =>
  function TabIcon({ color, size }: { color: ColorValue | null; size: number }) {
    const tint = typeof color === 'string' ? color : colors.creamFaint;
    return <Ionicons name={name as never} size={size} color={tint} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.creamFaint,
        tabBarStyle: {
          backgroundColor: '#0E0B0C',
          borderTopColor: 'rgba(201,162,39,0.18)',
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 9, letterSpacing: 0.5 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="postales" options={{ title: 'Postales', tabBarIcon: icon('mail-outline') }} />
      <Tabs.Screen name="planes" options={{ title: 'Planes', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="cerca" options={{ title: 'Cerca', tabBarIcon: icon('map-outline') }} />
      <Tabs.Screen name="pareja" options={{ title: 'Pareja', tabBarIcon: icon('heart-outline') }} />
      <Tabs.Screen name="ajustes" options={{ title: 'Ajustes', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
