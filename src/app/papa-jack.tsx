import { useNavigation, useRouter } from 'expo-router';
import React from 'react';
import { AccessibilityInfo, Alert, Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { Glyph } from '@/components/glyph';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

const steps = [
  { title: 'Pause', prompt: 'Stop the exchange for one breath. Nothing must be solved in this moment.' },
  { title: 'Ground', prompt: 'Notice your feet, loosen your jaw, and take one slower breath.' },
  { title: 'Listen', prompt: 'Let one person speak. Reflect back what you heard without correcting it.' },
  { title: 'Ask', prompt: 'Ask: “Would listening, reassurance, practical help, or space feel useful?”' },
  { title: 'Agree or Exit', prompt: 'Choose one next step together—or end this guide and return later.' },
] as const;

export default function PapaJackScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const theme = useTheme();
  const { state, addItem } = useLalab();
  const [index, setIndex] = React.useState(0);
  const [action, setAction] = React.useState('');
  const [reduceMotion, setReduceMotion] = React.useState(false);

  React.useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

  const step = steps[index]!;
  const close = React.useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/check-in' as never);
  }, [router]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Exit Papa Jack"
          onPress={close}
          style={{ minWidth: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="label" color={theme.error}>
            Exit
          </AppText>
        </Pressable>
      ),
    });
  }, [close, navigation, theme.error]);

  async function share() {
    if (!action.trim()) {
      Alert.alert('Write a next action first', 'The session itself is never saved.');
      return;
    }
    await addItem({
      kind: 'action',
      title: action,
      visibility: 'shared',
      assigneeId: state.currentUserId,
    });
    close();
  }

  return (
    <Screen>
      <View
        style={{
          padding: Spacing.lg,
          gap: Spacing.sm,
          borderRadius: Radius.md,
          backgroundColor: theme.paper,
          borderLeftWidth: 4,
          borderLeftColor: theme.warning,
        }}>
        <AppText variant="bodyStrong">Safety comes first</AppText>
        <AppText color={theme.textSecondary}>
          If you feel unsafe, leave the interaction and contact a trusted person or an appropriate local service.
          Papa Jack is a communication pause, not therapy or crisis care.
        </AppText>
      </View>

      <TextButton destructive onPress={close}>
        Exit Papa Jack
      </TextButton>

      <View
        key={reduceMotion ? 'static' : step.title}
        accessible
        accessibilityLabel={`Step ${index + 1} of ${steps.length}: ${step.title}`}
        style={{
          minHeight: 300,
          padding: Spacing.xxxl,
          justifyContent: 'center',
          gap: Spacing.xl,
          borderRadius: Radius.lg,
          backgroundColor: theme.paper,
          boxShadow: `0 10px 24px ${theme.shadow}`,
        }}>
        <Glyph name={index === 0 ? 'pause' : index === steps.length - 1 ? 'check' : 'reflection'} size={36} color={theme.accent} />
        <AppText variant="caption" color={theme.accent}>
          STEP {index + 1} OF {steps.length}
        </AppText>
        <AppText variant="display">{step.title}</AppText>
        <AppText color={theme.textSecondary}>{step.prompt}</AppText>
      </View>

      {index < steps.length - 1 ? (
        <PrimaryButton onPress={() => setIndex((value) => Math.min(value + 1, steps.length - 1))}>
          Continue
        </PrimaryButton>
      ) : (
        <>
          <Field
            label="Optional shared next action"
            value={action}
            onChangeText={setAction}
            placeholder="Only this sentence will enter your shared workspace"
          />
          <PrimaryButton icon="share" onPress={() => share().catch(() => undefined)}>
            Share this action
          </PrimaryButton>
          <TextButton onPress={close}>Finish without saving</TextButton>
        </>
      )}

      <AppText variant="caption" color={theme.textSecondary}>
        No audio, emotion inference, accusations, scoring, or session transcript is recorded.
      </AppText>
    </Screen>
  );
}
