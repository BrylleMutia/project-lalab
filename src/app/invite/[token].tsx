import { Redirect, useLocalSearchParams } from 'expo-router';

export default function InviteDeepLink() {
  const { token } = useLocalSearchParams<{ token: string }>();
  return <Redirect href={{ pathname: '/pairing', params: { token } }} />;
}
