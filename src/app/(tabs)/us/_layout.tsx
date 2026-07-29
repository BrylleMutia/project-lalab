import { Stack } from 'expo-router';

export default function UsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Us', headerLargeTitle: true }} />
    </Stack>
  );
}
