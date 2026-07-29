import { Stack } from 'expo-router';
import { ComposeHeaderButton } from '@/components/compose-button';

export default function NotesLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: 'Notes', headerLargeTitle: true, headerRight: () => <ComposeHeaderButton /> }}
      />
    </Stack>
  );
}
