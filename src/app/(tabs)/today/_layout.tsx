import { Stack } from 'expo-router';

import { ComposeHeaderButton } from '@/components/compose-button';

export default function TodayLayout() {
  return (
    <Stack screenOptions={{ headerShadowVisible: false }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'Lalab',
          headerLargeTitle: false,
          headerRight: () => <ComposeHeaderButton />,
        }}
      />
    </Stack>
  );
}
