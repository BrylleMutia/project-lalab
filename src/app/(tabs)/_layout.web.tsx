import { Tabs } from 'expo-router';

import { AppText } from '@/components/app-text';
import { Glyph } from '@/components/glyph';
import { useTheme } from '@/hooks/use-theme';

const routes = [
  { name: 'today', label: 'Today', icon: 'spark' },
  { name: 'notes', label: 'Notes', icon: 'note' },
  { name: 'plans', label: 'Plans', icon: 'calendar' },
  { name: 'reflect', label: 'Reflect', icon: 'reflection' },
  { name: 'us', label: 'Us', icon: 'people' },
] as const;

export default function WebTabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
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
    </Tabs>
  );
}
