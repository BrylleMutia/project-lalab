import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, StatusChip, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

function Envelope({
  name,
  sealed,
  children,
}: {
  name: string;
  sealed: boolean;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        minHeight: 150,
        padding: Spacing.xl,
        gap: Spacing.md,
        borderRadius: Radius.md,
        backgroundColor: sealed ? theme.roseWash : theme.paper,
        borderWidth: 1,
        borderColor: sealed ? theme.primary : theme.outline,
      }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }}>
        <AppText variant="title">{name}</AppText>
        <StatusChip label={sealed ? 'Sealed' : 'Opened'} tone={sealed ? 'rose' : 'success'} />
      </View>
      {sealed ? (
        <AppText color={theme.textSecondary}>This response stays author-only until both people submit.</AppText>
      ) : (
        children
      )}
    </View>
  );
}

export default function CheckInScreen() {
  const theme = useTheme();
  const {
    state,
    currentProfile,
    partnerProfile,
    submitCurrentCheckIn,
    withdrawCurrentCheckIn,
    simulatePartnerCheckIn,
    setNextStep,
    completeCurrentCheckIn,
  } = useLalab();
  const checkIn = state.checkIn;
  const mine = checkIn.responses[state.currentUserId];
  const partnerId = state.workspace.memberIds.find((id) => id !== state.currentUserId);
  const theirs = partnerId ? checkIn.responses[partnerId] : undefined;
  const [feltGood, setFeltGood] = React.useState(mine?.feltGood ?? '');
  const [needsAttention, setNeedsAttention] = React.useState(mine?.needsAttention ?? '');
  const [nextWeek, setNextWeek] = React.useState(mine?.nextWeek ?? '');
  const [nextStepValue, setNextStepValue] = React.useState(checkIn.nextStep ?? '');
  const revealed = checkIn.status === 'revealed' || checkIn.status === 'completed';

  function submit() {
    if (![feltGood, needsAttention, nextWeek].every((value) => value.trim())) {
      Alert.alert('Complete the three prompts', 'Both envelopes use the same short prompt set.');
      return;
    }
    submitCurrentCheckIn({ feltGood, needsAttention, nextWeek });
  }

  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="headline">{revealed ? 'Open together' : 'Two sealed envelopes'}</AppText>
        <AppText color={theme.textSecondary}>
          {revealed
            ? 'Both responses became visible in the same reveal.'
            : 'You cannot read each other’s response until both are submitted.'}
        </AppText>
      </View>

      {!mine ? (
        <>
          <Field label="What felt good this week?" value={feltGood} onChangeText={setFeltGood} multiline />
          <Field
            label="What needs gentle attention?"
            value={needsAttention}
            onChangeText={setNeedsAttention}
            multiline
          />
          <Field label="What would help next week?" value={nextWeek} onChangeText={setNextWeek} multiline />
          <PrimaryButton onPress={submit}>Seal my envelope</PrimaryButton>
        </>
      ) : null}

      {!revealed && mine ? (
        <View style={{ gap: Spacing.md }}>
          <Envelope name={currentProfile.displayName} sealed />
          <Envelope name={partnerProfile?.displayName ?? 'Your partner'} sealed={!theirs} />
          <AppText color={theme.textSecondary}>
            There is no failure state if this week passes. You can return whenever it feels useful.
          </AppText>
          <TextButton onPress={withdrawCurrentCheckIn}>Withdraw and revise</TextButton>
          {process.env.NODE_ENV !== 'production' ? (
            <TextButton onPress={simulatePartnerCheckIn}>Demo: submit partner envelope</TextButton>
          ) : null}
        </View>
      ) : null}

      {revealed && mine && theirs ? (
        <>
          <View style={{ gap: Spacing.md }}>
            <Envelope name={currentProfile.displayName} sealed={false}>
              <PaperRow icon="reflection" title="Felt good" detail={mine.feltGood} />
              <PaperRow icon="note" title="Needs attention" detail={mine.needsAttention} />
              <PaperRow icon="spark" title="Next week" detail={mine.nextWeek} />
            </Envelope>
            <Envelope name={partnerProfile?.displayName ?? 'Your partner'} sealed={false}>
              <PaperRow icon="reflection" title="Felt good" detail={theirs.feltGood} />
              <PaperRow icon="note" title="Needs attention" detail={theirs.needsAttention} />
              <PaperRow icon="spark" title="Next week" detail={theirs.nextWeek} />
            </Envelope>
          </View>
          <Field
            label="One shared next step"
            value={nextStepValue}
            onChangeText={setNextStepValue}
            placeholder="Keep it small and concrete"
          />
          {!checkIn.nextStep ? (
            <PrimaryButton onPress={() => setNextStep(nextStepValue)}>Save shared next step</PrimaryButton>
          ) : checkIn.status !== 'completed' ? (
            <PrimaryButton icon="check" onPress={completeCurrentCheckIn}>
              Complete this check-in
            </PrimaryButton>
          ) : (
            <StatusChip label="Check-in complete" tone="success" />
          )}
        </>
      ) : null}
    </Screen>
  );
}
