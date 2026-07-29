import { Stack } from 'expo-router';
import { ComposeHeaderButton } from '@/components/compose-button';

export default function PlansLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: 'Plans', headerLargeTitle: true, headerRight: () => <ComposeHeaderButton /> }}
      />
    </Stack>
  );
}
