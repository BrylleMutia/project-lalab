import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { useTheme } from '@/hooks/use-theme';

const tabs = [
  { name: 'today', label: 'Today', sf: 'house', sfSelected: 'house.fill', md: 'home' },
  { name: 'notes', label: 'Notes', sf: 'note.text', sfSelected: 'note.text', md: 'description' },
  { name: 'plans', label: 'Plans', sf: 'calendar', sfSelected: 'calendar', md: 'calendar_month' },
  { name: 'reflect', label: 'Reflect', sf: 'heart', sfSelected: 'heart.fill', md: 'favorite' },
  { name: 'us', label: 'Us', sf: 'person.2', sfSelected: 'person.2.fill', md: 'group' },
] as const;

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <NativeTabs
      backgroundColor={theme.paper}
      iconColor={{ default: theme.textSecondary, selected: theme.primary }}
      labelStyle={{ color: theme.textSecondary }}
      tintColor={theme.primary}>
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
