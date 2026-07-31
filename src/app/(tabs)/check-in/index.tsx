import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, SecondaryButton, StatusChip } from '@/components/controls';
import { BotanicalSprig, FeelingSelector, PartnerHeader } from '@/components/mail-garden';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

type ReflectionCalendarCell = {
  key: string;
  day?: number;
  saved?: boolean;
};

function PrivateReflectionCalendar({ dates }: { dates: string[] }) {
  const theme = useTheme();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const dayCount = new Date(year, month + 1, 0).getDate();
  const savedDates = new Set(dates);
  const cells: ReflectionCalendarCell[] = [
    ...Array.from({ length: firstWeekday }, (_, index) => ({ key: `blank-${index}` })),
    ...Array.from({ length: dayCount }, (_, index) => {
      const day = index + 1;
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { key, day, saved: savedDates.has(key) };
    }),
  ];

  return (
    <View style={{ gap: Spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
        <AppText variant="title" style={{ flex: 1 }}>
          Your private reflection history
        </AppText>
        <StatusChip label="Only you" tone="rose" />
      </View>
      <AppText color={theme.textSecondary}>
        {now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
      </AppText>
      <View style={{ flexDirection: 'row' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, index) => (
          <View key={`${label}-${index}`} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
            <AppText variant="caption" color={theme.textSecondary}>
              {label}
            </AppText>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((cell) => (
          <View
            key={cell.key}
            accessible={Boolean(cell.day)}
            accessibilityLabel={
              cell.day
                ? `${new Date(year, month, cell.day).toLocaleDateString()}. ${
                    cell.saved ? 'Private reflection saved.' : 'No reflection saved.'
                  }`
                : undefined
            }
            style={{
              width: `${100 / 7}%`,
              minHeight: 42,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            {cell.day ? (
              <>
                <AppText variant="caption" color={cell.saved ? theme.deepRose : theme.textSecondary}>
                  {cell.day}
                </AppText>
                <AppText
                  accessible={false}
                  variant="caption"
                  color={cell.saved ? theme.primary : 'transparent'}>
                  •
                </AppText>
              </>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export default function CheckInTabScreen() {
  const theme = useTheme();
  const { state, currentProfile, partnerProfile, setDailyFeeling } = useLalab();
  const mine = state.checkIn.responses[state.currentUserId];
  const partnerId = state.workspace.memberIds.find((id) => id !== state.currentUserId);
  const theirs = partnerId ? state.checkIn.responses[partnerId] : undefined;
  const today = new Date().toISOString().slice(0, 10);
  const feeling = state.reflections.find(
    (entry) => entry.authorId === state.currentUserId && entry.createdAt.slice(0, 10) === today,
  )?.feeling;

  return (
    <Screen>
      <PartnerHeader title="A moment for us" current={currentProfile} partner={partnerProfile} />
      <View
        style={{
          overflow: 'hidden',
          padding: Spacing.xl,
          gap: Spacing.lg,
          borderRadius: Radius.lg,
          backgroundColor: theme.paper,
        }}>
        <View style={{ position: 'absolute', right: 0, bottom: 0 }}>
          <BotanicalSprig align="right" />
        </View>
        <View style={{ gap: Spacing.xs, alignItems: 'center' }}>
          <AppText variant="headline" style={{ textAlign: 'center' }}>What stayed with you today?</AppText>
          <AppText color={theme.textSecondary}>A few words can go a long way.</AppText>
        </View>
        <FeelingSelector value={feeling} onChange={setDailyFeeling} />
        <PrimaryButton onPress={() => router.push('/reflection')}>Continue my daily reflection</PrimaryButton>
        <AppText variant="caption" color={theme.textSecondary} style={{ textAlign: 'center' }}>
          Private by default. You choose what to share.
        </AppText>
      </View>

      <PrivateReflectionCalendar
        dates={state.reflections
          .filter((entry) => entry.authorId === state.currentUserId)
          .map((entry) => entry.createdAt.slice(0, 10))}
      />

      <View style={{ gap: Spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="headline">Weekly check-in</AppText>
            <AppText color={theme.textSecondary}>Take ten minutes to stay close.</AppText>
          </View>
          <StatusChip
            label={`${(mine ? 1 : 0) + (theirs ? 1 : 0)} of 2 ready`}
            tone={mine && theirs ? 'success' : 'rose'}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.md }}>
          <View style={{ flex: 1 }}>
            <PaperRow
              icon={mine ? 'check' : 'envelope'}
              title="You"
              detail={mine ? 'Ready' : 'Not started'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PaperRow
              icon={theirs ? 'check' : 'clock'}
              title="Partner"
              detail={theirs ? 'Ready' : 'Waiting'}
            />
          </View>
        </View>
        <PrimaryButton onPress={() => router.push('/weekly-check-in' as never)}>
          {mine ? 'Continue our check-in' : 'Start my check-in'}
        </PrimaryButton>
      </View>

      <View style={{ gap: Spacing.md }}>
        <AppText variant="title">Need help finding the words?</AppText>
        <PaperRow
          icon="pause"
          title="Cool down"
          detail="Use Papa Jack’s local pause-and-communicate guide."
          onPress={() => router.push('/papa-jack')}
        />
        <PaperRow
          icon="reflection"
          title="Understand"
          detail="Open a private Coach thread in reflection mode."
          onPress={() => router.push('/(tabs)/coach?mode=understand' as never)}
        />
        <PaperRow
          icon="note"
          title="Prepare a message"
          detail="Draft privately. Nothing sends automatically."
          onPress={() => router.push('/(tabs)/coach?mode=prepare_message' as never)}
        />
        <SecondaryButton onPress={() => router.push('/(tabs)/coach' as never)}>Talk to Coach</SecondaryButton>
        <AppText variant="caption" color={theme.textSecondary} style={{ textAlign: 'center' }}>
          Guidance, not professional care.
        </AppText>
      </View>
    </Screen>
  );
}
