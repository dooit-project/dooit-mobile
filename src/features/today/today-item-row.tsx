import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, InlineNotice, ItemCopy, uiAuditProps } from '@/components/ui';
import { projectGoalPractice } from '@/features/goals/goal-practice-projection';
import { useChangeGoalOccurrence } from '@/features/goals/use-goal-occurrences';
import { getRecurrenceLabel } from '@/features/tasks';
import { radii, sizes, spacing, typography, useAppTheme, useMobileLayout } from '@/theme';
import type { GoalPlanOccurrenceResponse, TaskResponse } from '@/types';
import { formatTimeLabel } from '@/utils';

import { createTodayGoalPracticeChange } from './today-goal-practice';

export function TodayItemRow({
  task,
  goalMetadata,
  doneColor,
  completionDisabled,
  isCompleting,
  onComplete,
  onOpen,
  occurrence,
  onRefresh,
}: {
  task: TaskResponse;
  occurrence?: GoalPlanOccurrenceResponse;
  onRefresh: () => Promise<void>;
  goalMetadata?: string;
  doneColor: string;
  completionDisabled: boolean;
  isCompleting: boolean;
  onComplete: () => unknown;
  onOpen: () => void;
}) {
  const theme = useAppTheme();
  const { fontScale, width } = useMobileLayout();
  const [minimum, setMinimum] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const lock = useRef(false);
  const change = useChangeGoalOccurrence();
  const projection = projectGoalPractice(task, occurrence);
  const title = occurrence
    ? minimum && occurrence.status === 'PENDING'
      ? occurrence.snapshotMinimumActionText!
      : projection.title
    : task.title;
  const busy = isCompleting || change.isPending || checking;
  const disabled = completionDisabled || busy || failure !== null;
  const toggle = async () => {
    if (lock.current || disabled) return;
    lock.current = true;
    setChecking(true);
    try {
      if (occurrence?.status === 'RESTED')
        await change.mutateAsync({ type: 'cancel-rest', occurrence });
      else if (occurrence?.status === 'PRACTICED')
        await change.mutateAsync({ type: 'cancel-result', occurrence });
      else if (occurrence && (minimum || !occurrence.snapshotNextAction))
        await change.mutateAsync(
          createTodayGoalPracticeChange(occurrence, minimum ? 'MINIMUM' : 'STANDARD', new Date()),
        );
      else await onComplete();
      setMinimum(false);
    } catch (error) {
      if (error instanceof Error && 'status' in error && error.status === 409) setMinimum(false);
      setFailure('기록 여부를 확인하지 못했어요. 먼저 다시 확인해 주세요.');
    } finally {
      lock.current = false;
      setChecking(false);
    }
  };
  const titleLineHeight = typography.lineHeight.bodyLarge * fontScale;
  const [titleHeight, setTitleHeight] = useState(titleLineHeight);
  const leadingHeight = Math.max(sizes.touchTarget, titleLineHeight);
  const titlePadding = (leadingHeight - titleLineHeight) / 2;
  const titleTargetExtra = Math.max(0, sizes.touchTarget - titlePadding - titleHeight);
  const hasMetadataAction = Boolean(
    occurrence?.status === 'PENDING' && occurrence.snapshotMinimumActionText,
  );
  const isSchedule = task.type === 'SCHEDULE';
  const done = task.status === 'DONE';
  const recurrenceLabel = getRecurrenceLabel(task);
  const trailingLabel = done
    ? '완료'
    : isSchedule
      ? task.allDay || !task.startAt
        ? '종일'
        : formatTimeLabel(task.startAt, { hour12: true })
      : (goalMetadata ??
        [
          recurrenceLabel?.startsWith('매주 ')
            ? recurrenceLabel.slice(3).replaceAll('·', ' · ')
            : recurrenceLabel,
          task.description?.split('\n')[0],
        ]
          .filter(Boolean)
          .join(' · '));

  return (
    <View {...uiAuditProps({ uiRow: 'today-item', uiAlign: 'title-line' })} style={styles.itemRow}>
      <Pressable
        accessibilityHint={
          done ? '완료를 취소하고 오늘 목록으로 되돌립니다.' : '이 항목을 완료합니다.'
        }
        accessibilityLabel={`${title} ${done ? '완료 취소' : '완료하기'}`}
        accessibilityRole="checkbox"
        {...uiAuditProps({ uiIcon: 'control', uiTouch: '44' })}
        accessibilityState={{ checked: done, busy, disabled }}
        aria-checked={done}
        disabled={disabled}
        hitSlop={4}
        onPress={() => void toggle()}
        style={({ pressed }) => [
          styles.leadingControl,
          { height: leadingHeight },
          pressed && { opacity: 0.55 },
        ]}
      >
        {busy ? (
          <ActivityIndicator color={theme.colors.primary} size="small" />
        ) : done ? (
          <MaterialCommunityIcons name="checkbox-marked-circle" color={doneColor} size={24} />
        ) : (
          <MaterialCommunityIcons
            name="checkbox-blank-circle-outline"
            color={theme.isDark ? theme.colors.textSecondary : '#7B8797'}
            size={24}
          />
        )}
      </Pressable>

      <View
        style={[
          styles.itemContent,
          hasMetadataAction && { paddingBottom: Math.max(0, spacing[3] - titleTargetExtra) },
        ]}
      >
        <Pressable
          {...uiAuditProps({ uiTouch: '44' })}
          accessibilityHint="상세 화면을 엽니다."
          accessibilityLabel={`${title} 상세 보기`}
          accessibilityRole="button"
          onPress={onOpen}
          style={{
            paddingTop: titlePadding,
            minHeight: sizes.touchTarget,
            // Only borrow non-interactive metadata space; a choice button stays outside the target.
            marginBottom: hasMetadataAction ? 0 : -titleTargetExtra,
          }}
        >
          <View onLayout={(event) => setTitleHeight(event.nativeEvent.layout.height)}>
            <ItemCopy title={title} completed={done} />
          </View>
        </Pressable>
        <View
          pointerEvents={hasMetadataAction ? 'box-none' : 'none'}
          style={[
            styles.metadataRow,
            (fontScale > 1.2 || width < 360) && { flexDirection: 'column', alignItems: 'stretch' },
          ]}
        >
          <AppText variant="caption" tone="secondary" style={{ flex: 1 }}>
            {[minimum ? '작은 행동' : projection.label, trailingLabel].filter(Boolean).join(' · ')}
          </AppText>
          {occurrence?.status === 'PENDING' && occurrence.snapshotMinimumActionText ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                minimum
                  ? occurrence.snapshotNextAction
                    ? '다음 행동으로'
                    : '평소로'
                  : '작은 행동 선택'
              }
              accessibilityHint="오늘 표시할 행동만 바꾸며 아직 완료하지 않습니다."
              disabled={disabled}
              onPress={() => setMinimum((value) => !value)}
              style={styles.choice}
              {...uiAuditProps({ uiTouch: '44' })}
            >
              <AppText
                variant="label"
                style={{ color: theme.colors.primary, textDecorationLine: 'underline' }}
              >
                {minimum
                  ? occurrence.snapshotNextAction
                    ? '다음 행동으로'
                    : '평소로'
                  : '작은 행동 선택'}
              </AppText>
            </Pressable>
          ) : null}
        </View>
        {failure ? (
          <InlineNotice
            tone="danger"
            message={failure}
            action={
              <Button
                size="compact"
                variant="ghost"
                disabled={checking}
                onPress={async () => {
                  setChecking(true);
                  try {
                    await onRefresh();
                    setFailure(null);
                  } catch {
                    setFailure('기록을 확인하지 못했어요. 다시 확인해 주세요.');
                  } finally {
                    setChecking(false);
                  }
                }}
              >
                다시 확인
              </Button>
            }
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  itemRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    minHeight: 64,
  },
  leadingControl: {
    alignItems: 'center',
    justifyContent: 'center',
    width: sizes.touchTarget,
  },
  metadataRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], minHeight: 24 },
  choice: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
  itemContent: {
    alignItems: 'stretch',
    borderRadius: radii.md,
    flex: 1,
    justifyContent: 'flex-start',
    minHeight: 64,
    paddingLeft: spacing[3],
    paddingRight: spacing[1],
    paddingBottom: spacing[3],
  },
});
