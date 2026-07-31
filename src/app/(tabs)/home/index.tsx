import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BotanicalSprig, FeelingSelector, PartnerHeader } from '@/components/mail-garden';
import { CorrespondenceTray, PaperRow, Postmark, TrayRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { selectThoughtfulAction } from '@/domain/thoughtful-action';
import { formatMoment } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

function greeting(name: string) {
  const hour = new Date().getHours();
  if (hour < 12) return `Good morning, ${name}`;
  if (hour < 18) return `Good afternoon, ${name}`;
  return `Good evening, ${name}`;
}

export default function HomeScreen() {
  const theme = useTheme();
  const { state, currentProfile, partnerProfile, setDailyFeeling } = useLalab();
  const unread = state.letters.find(
    (letter) =>
      letter.recipientId === state.currentUserId &&
      ['sent', 'delivered'].includes(letter.status),
  );
  const visibleItems = state.items.filter(
    (item) => !item.deletedAt && (item.visibility === 'shared' || item.authorId === state.currentUserId),
  );
  const nextEvent = visibleItems
    .filter((item) => item.kind === 'event' && item.status === 'open' && item.startsAt)
    .sort((a, b) => a.startsAt!.localeCompare(b.startsAt!))[0];
  const newestWish = visibleItems.find((item) => item.kind === 'bucket_item' && item.status === 'open');
  const action = selectThoughtfulAction(visibleItems);
  const hasUpdates = Boolean(
    unread ||
      visibleItems.some(
        (item) =>
          item.syncState === 'failed' ||
          item.syncState === 'conflict' ||
          (item.kind === 'todo' &&
            item.assigneeId === state.currentUserId &&
            item.status === 'open'),
      ),
  );
  const today = new Date().toISOString().slice(0, 10);
  const feeling = state.reflections.find(
    (reflection) =>
      reflection.authorId === state.currentUserId && reflection.createdAt.slice(0, 10) === today,
  )?.feeling;

  return (
    <Screen>
      <PartnerHeader
        title={greeting(currentProfile?.displayName ?? 'you')}
        current={currentProfile}
        partner={partnerProfile}
        showBell
        bellHasUpdates={hasUpdates}
      />
      <Postmark />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unread ? 'Open the waiting letter' : 'Write a new letter'}
        onPress={() => router.push((unread ? `/letters/${unread.id}` : '/new-letter') as never)}
        style={({ pressed }) => ({
          minHeight: 360,
          justifyContent: 'flex-end',
          padding: Spacing.xl,
          overflow: 'hidden',
          borderRadius: Radius.lg,
          borderCurve: 'continuous',
          backgroundColor: theme.envelopePink,
          opacity: pressed ? 0.92 : 1,
          boxShadow: `0 10px 24px ${theme.shadow}`,
        })}>
        <View style={{ position: 'absolute', left: 8, top: 8 }}>
          <BotanicalSprig />
        </View>
        <View style={{ position: 'absolute', right: 8, bottom: 72 }}>
          <BotanicalSprig align="right" />
        </View>
        <View
          style={{
            minHeight: 268,
            padding: Spacing.xxl,
            alignItems: 'center',
            justifyContent: 'center',
            gap: Spacing.md,
            borderRadius: Radius.md,
            backgroundColor: theme.paper,
          }}>
          <AppText variant="title" color={theme.deepRose}>
            ♡
          </AppText>
          <AppText variant="display" style={{ textAlign: 'center' }}>
            {unread ? 'A letter is waiting' : 'Write something for your person'}
          </AppText>
          <View style={{ width: 132, height: 1, backgroundColor: theme.primary }} />
          <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
            {unread
              ? 'Its contents stay private until you open it.'
              : 'A small note can make an ordinary day feel held.'}
          </AppText>
        </View>
        <View
          accessible={false}
          style={{
            position: 'absolute',
            left: -20,
            right: -20,
            bottom: -80,
            height: 210,
            transform: [{ rotate: '45deg' }],
            backgroundColor: theme.primary,
            opacity: 0.18,
          }}
        />
      </Pressable>

      <View style={{ gap: Spacing.md }}>
        <AppText variant="title">Coming up together</AppText>
        <CorrespondenceTray>
          <TrayRow
            icon="calendar"
            title={nextEvent?.title ?? 'Plan your next date'}
            detail={nextEvent?.startsAt ? formatMoment(nextEvent.startsAt) : 'Nothing scheduled yet'}
            onPress={() => router.push('/(tabs)/calendar' as never)}
          />
          <TrayRow
            icon="note"
            title={newestWish?.title ?? 'Add a shared wish'}
            detail={newestWish ? 'From your shared bucket list' : 'Keep a future idea close'}
            last
            onPress={() => router.push('/(tabs)/together' as never)}
          />
        </CorrespondenceTray>
      </View>

      <View style={{ gap: Spacing.lg }}>
        <View style={{ alignItems: 'center', gap: Spacing.xs }}>
          <AppText variant="title">How did today feel?</AppText>
          <AppText color={theme.textSecondary}>This stays private unless you choose to share.</AppText>
        </View>
        <FeelingSelector
          value={feeling}
          onChange={(value) => {
            setDailyFeeling(value);
            router.push('/reflection');
          }}
        />
      </View>

      <View style={{ gap: Spacing.md }}>
        <AppText variant="title">One thoughtful action</AppText>
        <PaperRow
          icon="spark"
          title={action.title}
          detail={action.reason}
          onPress={() => router.push('/(tabs)/together' as never)}
        />
      </View>
    </Screen>
  );
}
