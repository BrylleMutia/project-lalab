import { Redirect, useLocalSearchParams } from 'expo-router';

export default function LegacyPlanRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/calendar/${id}` as never} />;
}
