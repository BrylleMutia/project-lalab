import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { ComposeFab } from '@/components/compose-button';
import { PrimaryButton, SectionHeader, StatusChip, TextButton } from '@/components/controls';
import { AppText } from '@/components/app-text';
import { CorrespondenceTray, OpenLetter, Postmark, TrayRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { selectThoughtfulAction } from '@/domain/thoughtful-action';
import { formatMoment } from '@/lib/format';
import { useLalab } from '@/providers/lalab-provider';
import { useTheme } from '@/hooks/use-theme';

export default function TodayScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { state, currentProfile, partnerProfile, completeItem, snoozeItem } = useLalab();
  const visibleItems = state.items.filter(
    (item) => !item.deletedAt && (item.visibility === 'shared' || item.authorId === state.currentUserId),
  );
  const thoughtfulAction = selectThoughtfulAction(visibleItems);
  const source = visibleItems.find((item) => item.id === thoughtfulAction.sourceItemId);
  const plan = visibleItems
    .filter((item) => item.kind === 'event' && item.status === 'open')
    .sort((a, b) => (a.startsAt ?? '').localeCompare(b.startsAt ?? ''))[0];
  const promise = visibleItems.find((item) => item.kind === 'promise' && item.status === 'open');
  const mention = visibleItems.find((item) => item.kind === 'mention' && item.status === 'open');

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Screen>
        <View style={{ gap: Spacing.sm }}>
          <Postmark />
          <AppText variant="headline">Good day, {currentProfile.displayName}</AppText>
          <AppText color={theme.textSecondary}>
            One clear next step for you and {partnerProfile?.displayName ?? 'your person'}.
          </AppText>
        </View>

        <OpenLetter
          label="ONE THOUGHTFUL ACTION"
          title={thoughtfulAction.title}
          detail={thoughtfulAction.reason}
          action={
            <View style={{ gap: Spacing.sm }}>
              <PrimaryButton
                icon="check"
                onPress={() => {
                  if (source) completeItem(source.id).catch(() => undefined);
                }}>
                {source ? 'Mark as done' : 'Hold this thought'}
              </PrimaryButton>
              {source ? (
                <TextButton onPress={() => snoozeItem(source.id).catch(() => undefined)}>
                  Remind me tomorrow
                </TextButton>
              ) : null}
            </View>
          }
        />

        <View style={{ gap: Spacing.md }}>
          <SectionHeader
            title="Correspondence tray"
            action={<StatusChip label={state.hydrated ? 'Ready offline' : 'Opening…'} tone="rose" />}
          />
          <CorrespondenceTray>
            {plan ? (
              <TrayRow
                icon="calendar"
                title={plan.title}
                detail={formatMoment(plan.startsAt)}
                onPress={() => router.push('/(tabs)/plans')}
              />
            ) : null}
            {promise ? (
              <TrayRow
                icon="check"
                title={promise.title}
                detail={promise.dueAt ? `Due ${formatMoment(promise.dueAt)}` : 'Open promise'}
                onPress={() => router.push('/(tabs)/plans')}
              />
            ) : null}
            {mention ? (
              <TrayRow
                icon="note"
                title={mention.title}
                detail="A recently saved detail"
                last
                onPress={() => router.push('/(tabs)/notes')}
              />
            ) : null}
          </CorrespondenceTray>
        </View>

        <View style={{ gap: Spacing.md }}>
          <SectionHeader title="Later today" />
          <TrayRow
            icon="clock"
            title="A quiet two-minute reflection"
            detail="Private by default · reminder at 8:00 PM"
            last
            onPress={() => router.push('/reflection')}
          />
        </View>
      </Screen>
      <ComposeFab />
    </View>
  );
}
