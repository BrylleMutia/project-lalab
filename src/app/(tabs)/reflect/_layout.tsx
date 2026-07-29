import { Stack } from 'expo-router';

export default function ReflectLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Reflect', headerLargeTitle: true }} />
    </Stack>
  );
}
