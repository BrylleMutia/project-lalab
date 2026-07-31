import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { useTheme } from '@/hooks/use-theme';

const tabs = [
  { name: 'home', label: 'Home', sf: 'house', sfSelected: 'house.fill', md: 'home' },
  { name: 'together', label: 'Together', sf: 'heart', sfSelected: 'heart.fill', md: 'favorite' },
  { name: 'calendar', label: 'Calendar', sf: 'calendar', sfSelected: 'calendar', md: 'calendar_month' },
  { name: 'check-in', label: 'Check-in', sf: 'heart.text.square', sfSelected: 'heart.text.square.fill', md: 'fact_check' },
  { name: 'coach', label: 'Coach', sf: 'bubble.left.and.text.bubble.right', sfSelected: 'bubble.left.and.text.bubble.right.fill', md: 'forum' },
] as const;

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <NativeTabs
      backgroundColor={theme.paper}
      iconColor={{ default: theme.textSecondary, selected: theme.accent }}
      labelStyle={{ color: theme.textSecondary }}
      tintColor={theme.accent}>
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: tab.sf, selected: tab.sfSelected }}
            md={tab.md}
          />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
