import { useState } from 'react';
import { Linking, View } from 'react-native';
import { inboxLink } from '@/features/today/inbox-capture';
import { AppText, Button, InlineNotice } from '@/components/ui';
import type { GoalPlanOccurrenceResponse, TaskResponse } from '@/types';
import type { useTaskGoalOccurrences } from './use-task-goal-occurrence';
import { projectGoalPractice } from './goal-practice-projection';

type PracticeQuery = ReturnType<typeof useTaskGoalOccurrences>[number];

function completedAsPlanned(task: TaskResponse, row: GoalPlanOccurrenceResponse) {
  return (
    task.status === 'DONE' &&
    row.linkedTaskId === task.id &&
    row.status === 'PRACTICED' &&
    row.result?.actionVariant === 'STANDARD' &&
    (row.snapshotNextAction ?? row.snapshotStandardActionText) === row.snapshotStandardActionText
  );
}

export function TaskPracticeContext({ task, query }: { task: TaskResponse; query: PracticeQuery }) {
  if (query.isPending) return <AppText tone="secondary">실천 기록을 확인하는 중</AppText>;
  if (query.isError)
    return (
      <InlineNotice
        title="실천 기록을 확인하지 못했어요"
        message="예정 행동과 상태는 그대로 유지했어요."
        action={
          <Button variant="ghost" size="compact" onPress={() => void query.refetch()}>
            다시 확인
          </Button>
        }
      />
    );
  if (!query.data) return null;
  if (completedAsPlanned(task, query.data)) {
    return (
      <AppText tone="secondary" variant="label">
        평소 행동 · 완료
      </AppText>
    );
  }
  const projection = projectGoalPractice(task, query.data);
  return (
    <View style={{ gap: 8 }}>
      <AppText tone="secondary" variant="label">
        예정 행동
      </AppText>
      <AppText>{projection.planned}</AppText>
      {query.data.status === 'PRACTICED' ? (
        <>
          <AppText tone="secondary" variant="label">
            실제로 한 행동
          </AppText>
          <AppText>{projection.actual ?? '실천 내용 미확인'}</AppText>
        </>
      ) : null}
    </View>
  );
}

export function TaskDescription({ task, query }: { task: TaskResponse; query: PracticeQuery }) {
  const [expanded, setExpanded] = useState(false);
  const [failedLink, setFailedLink] = useState<string | null>(null);
  const { description } = task;
  if (!description) return null;
  const row = query.data;
  const original = <AppText tone="secondary">{description}</AppText>;
  const link = inboxLink(description);
  if (link && task.category !== '목표 계획') {
    return (
      <View>
        <AppText selectable tone="secondary">
          {description}
        </AppText>
        <Button
          variant="ghost"
          contentAlignment="start"
          accessibilityRole="link"
          onPress={() => {
            setFailedLink(null);
            void Linking.openURL(link.address).catch(() => setFailedLink(link.address));
          }}
        >
          {link.host} 열기
        </Button>
        {failedLink === link.address ? (
          <AppText tone="danger" accessibilityRole="alert">
            링크를 열 수 없어요. 위 주소를 복사해 주세요.
          </AppText>
        ) : null}
      </View>
    );
  }
  if (query.isError || !row || task.category !== '목표 계획' || !completedAsPlanned(task, row))
    return original;

  // GoalOccurrenceTaskLinkService and the mock cap each generated field at
  // 255 UTF-16 units. Only the mock adds the minimum line when none was set.
  const limit = 255;
  const standard = row.snapshotStandardActionText;
  const minimum = row.snapshotMinimumActionText;
  const base = `기본: ${standard}`;
  const withMinimum = `${base}\n최소: ${minimum ?? '미설정'}`;
  const matchesDescription =
    description === withMinimum.slice(0, limit) ||
    (minimum == null && description === base.slice(0, limit));
  if (task.title !== standard.slice(0, limit) || !matchesDescription) return original;

  // Keep the full minimum accessible even if the stored text cut it off.
  return (
    <View>
      {minimum && (!expanded || description !== withMinimum) ? (
        <AppText tone="secondary">{`최소: ${minimum}`}</AppText>
      ) : null}
      <Button
        variant="ghost"
        size="compact"
        contentAlignment="start"
        aria-expanded={expanded}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)}
      >
        {expanded ? '설명 접기' : '설명 펼쳐보기'}
      </Button>
      {expanded ? original : null}
    </View>
  );
}
