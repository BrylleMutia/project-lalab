import { Tabs } from 'expo-router';

import { Glyph } from '@/components/glyph';
import { useTheme } from '@/hooks/use-theme';

type TabDef = {
  name: 'home' | 'together' | 'calendar' | 'check-in' | 'coach';
  label: string;
  glyph: 'home' | 'heart' | 'calendar' | 'bell' | 'coach';
};

const tabs: readonly TabDef[] = [
  { name: 'home', label: 'Home', glyph: 'home' },
  { name: 'together', label: 'Together', glyph: 'heart' },
  { name: 'calendar', label: 'Calendar', glyph: 'calendar' },
  { name: 'check-in', label: 'Check-in', glyph: 'bell' },
  { name: 'coach', label: 'Coach', glyph: 'coach' },
] as const;

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.paper, borderTopColor: theme.outline },
        tabBarLabelStyle: { fontFamily: 'Lora_400Regular' },
      }}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ color }) => <Glyph name={tab.glyph} color={String(color)} />,
          }}
        />
      ))}
      <Tabs.Screen name="today" options={{ href: null }} />
      <Tabs.Screen name="notes" options={{ href: null }} />
      <Tabs.Screen name="plans" options={{ href: null }} />
      <Tabs.Screen name="reflect" options={{ href: null }} />
      <Tabs.Screen name="us" options={{ href: null }} />
    </Tabs>
  );
}