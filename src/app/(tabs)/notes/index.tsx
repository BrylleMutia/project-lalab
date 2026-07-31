import { Redirect } from 'expo-router';

export default function LegacyNotesRedirect() {
  return <Redirect href="/(tabs)/together?segment=notes" />;
}
