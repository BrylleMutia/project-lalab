import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { SectionHeader, StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function ReflectScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { state } = useLalab();
  const myResponse = state.checkIn.responses[state.currentUserId];
  const checkInLabel =
    state.checkIn.status === 'revealed'
      ? 'Ready to read together'
      : myResponse
        ? 'Your envelope is sealed'
        : 'Your envelope is waiting';

  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="headline">A quieter place to notice</AppText>
        <AppText color={theme.textSecondary}>
          Private by default. Nothing becomes shared unless you deliberately choose it.
        </AppText>
      </View>

      <View style={{ gap: Spacing.md }}>
        <SectionHeader title="For you" action={<StatusChip label="Private" tone="rose" />} />
        <PaperRow
          icon="reflection"
          title="Daily reflection"
          detail="What felt good, what needs attention, and one intention."
          meta={`${state.reflections.length} saved privately`}
          onPress={() => router.push('/reflection')}
        />
      </View>

      <View style={{ gap: Spacing.md }}>
        <SectionHeader title="For both of you" />
        <PaperRow
          icon="envelope"
          title="Weekly check-in"
          detail="Two private envelopes. Both open only after both are submitted."
          meta={checkInLabel}
          onPress={() => router.push('/check-in')}
        />
      </View>

      <View style={{ gap: Spacing.md }}>
        <SectionHeader title="When a conversation needs a pause" />
        <PaperRow
          icon="pause"
          title="Papa Jack"
          detail="A transient pause-and-communicate guide. No recording, scoring, or transcript."
          meta="Pause · Ground · Listen · Ask · Agree or Exit"
          onPress={() => router.push('/papa-jack')}
        />
      </View>
    </Screen>
  );
}
