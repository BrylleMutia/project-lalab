import { Tabs } from 'expo-router';

import { AppText } from '@/components/app-text';
import { Glyph } from '@/components/glyph';
import { useTheme } from '@/hooks/use-theme';

const routes = [
  { name: 'home', label: 'Home', icon: 'home' },
  { name: 'together', label: 'Together', icon: 'heart' },
  { name: 'calendar', label: 'Calendar', icon: 'calendar' },
  { name: 'check-in', label: 'Check-in', icon: 'reflection' },
  { name: 'coach', label: 'Coach', icon: 'coach' },
] as const;

export default function WebTabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.paper, borderTopColor: theme.outline, height: 68 },
      }}>
      {routes.map((route) => (
        <Tabs.Screen
          key={route.name}
          name={route.name}
          options={{
            title: route.label,
            tabBarIcon: ({ color }) => <Glyph name={route.icon} color={String(color)} />,
            tabBarLabel: ({ color }) => (
              <AppText variant="caption" color={String(color)}>
                {route.label}
              </AppText>
            ),
          }}
        />
      ))}
      {['today', 'notes', 'plans', 'reflect', 'us'].map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
