import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import {
  AddItemRow,
  AppIcon,
  Button,
  InlineNotice,
  ItemCopy,
  ItemLeading,
  uiAuditProps,
} from '@/components/ui';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { spacing, useAppTheme } from '@/theme';
import type { GoalResponse, GoalPlanResponse } from '@/types';

import { GoalPlanForm } from './goal-plan-form';
import { goalPlanDays } from './goal-plan-form-values';
import { useGoalPlans } from './use-goal-plans';

export function GoalPlanList({
  goal,
  goalColor,
  disabled,
  onEditingChange,
}: {
  goal: GoalResponse;
  goalColor: string;
  disabled: boolean;
  onEditingChange: (value: boolean) => void;
}) {
  const theme = useAppTheme();
  const query = useGoalPlans(goal.id);
  const [editing, setEditing] = useState<number | 'create' | null>(null);
  const [snapshot, setSnapshot] = useState<GoalPlanResponse | undefined>();
  const [goalSnapshot, setGoalSnapshot] = useState(goal);
  const [showArchived, setShowArchived] = useState(false);
  const readonly = goal.status === 'ARCHIVED';
  const selected = query.data?.find((plan) => plan.id === editing);
  const plans = query.data ?? [];
  const archived = plans.filter((plan) => plan.status === 'ARCHIVED');
  const visible = plans.filter((plan) => plan.status !== 'ARCHIVED' || showArchived);
  useEffect(() => {
    onEditingChange(editing !== null);
    return () => onEditingChange(false);
  }, [editing, onEditingChange]);
  // A concurrent archive invalidates editing; never submit a new create when the original disappears.
  const unavailable =
    editing !== null && editing !== 'create' && (!selected || selected.status === 'ARCHIVED');
  return (
    <View style={styles.section}>
      {editing !== null ? (
        <GoalPlanForm
          key={editing}
          goalId={goal.id}
          goalTitle={goal.title}
          goalColor={goalColor}
          plan={snapshot}
          blocked={
            unavailable ||
            readonly ||
            JSON.stringify(goalSnapshot) !== JSON.stringify(goal) ||
            Boolean(
              snapshot &&
              selected &&
              (snapshot.currentVersion !== selected.currentVersion ||
                snapshot.status !== selected.status),
            )
          }
          onDone={() => setEditing(null)}
        />
      ) : null}
      {query.isPending ? (
        <ActivityIndicator
          accessibilityLabel="반복 계획을 불러오는 중"
          color={theme.colors.primary}
        />
      ) : null}
      {query.error ? (
        <InlineNotice
          tone="danger"
          message={`반복 계획을 갱신하지 못했어요. ${getUserFacingApiErrorMessage(query.error)}`}
          action={
            <Button size="compact" variant="ghost" onPress={() => void query.refetch()}>
              다시 시도
            </Button>
          }
        />
      ) : null}
      {visible.map((plan) => {
        const days =
          plan.schedule.days.length === 7
            ? '매일'
            : goalPlanDays
                .filter((day) => plan.schedule.days.includes(day.value))
                .map((day) => day.label)
                .join(' · ');
        const row = (
          <>
            <ItemLeading>
              <AppIcon name="repeat" size="list" color={theme.colors.textSecondary} />
            </ItemLeading>
            <View style={styles.copy}>
              <ItemCopy
                title={plan.name}
                metadata={[
                  days,
                  plan.triggerText?.trim() || null,
                  plan.status === 'PAUSED'
                    ? '잠시 멈춤'
                    : plan.status === 'ARCHIVED'
                      ? '보관됨'
                      : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              />
            </View>
          </>
        );
        return readonly || plan.status === 'ARCHIVED' ? (
          <View
            key={plan.id}
            {...uiAuditProps({ uiRow: 'plan-definition', uiAlign: 'text-block' })}
            style={styles.row}
          >
            {row}
          </View>
        ) : (
          <Pressable
            key={plan.id}
            {...uiAuditProps({ uiRow: 'plan-definition', uiAlign: 'text-block' })}
            accessibilityRole="button"
            accessibilityLabel={`${plan.name}, ${[days, plan.triggerText?.trim()].filter(Boolean).join(', ')}, 수정`}
            disabled={disabled}
            onPress={() => {
              setGoalSnapshot(goal);
              setSnapshot(plan);
              setEditing(plan.id);
            }}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent' },
            ]}
          >
            {row}
          </Pressable>
        );
      })}
      {archived.length ? (
        <Button
          size="compact"
          variant="ghost"
          disabled={disabled}
          accessibilityState={{ expanded: showArchived }}
          onPress={() => setShowArchived(!showArchived)}
        >
          보관한 계획 {showArchived ? '접기' : `보기 (${archived.length})`}
        </Button>
      ) : null}
      {!readonly ? (
        <AddItemRow
          disabled={disabled || query.isPending}
          onPress={() => {
            setGoalSnapshot(goal);
            setSnapshot(undefined);
            setEditing('create');
          }}
        >
          반복 계획 추가
        </AddItemRow>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  section: { gap: 0 },
  row: {
    minHeight: 64,
    paddingVertical: spacing[2],
    gap: spacing[5],
    paddingHorizontal: spacing[1],
    flexDirection: 'row',
    alignItems: 'center',
  },
  copy: { flex: 1, minWidth: 0 },
});
