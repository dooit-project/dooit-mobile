import { useAppToday } from '@/services/time/use-app-today';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';

import { InlineNotice, Screen } from '@/components/ui';
import { getGuestMergeNoticeMessage, useAuthState } from '@/features/auth';
import { QuickCapture, TodayCaptureDock, TodayOverview, useTodayOverview } from '@/features/today';
import { beginScheduleDraft, releaseScheduleDraft } from '@/features/tasks/quick-schedule-draft';
import { spacing, useAppTheme } from '@/theme';
import { toApiLocalDate } from '@/utils';

// Keep automatic time inference out of the initial personal-use release.
const automaticScheduleSuggestionsEnabled = false;

export default function TodayScreen() {
  const auth = useAuthState();
  const owner = 'user' in auth ? auth.user.id : null;
  const router = useRouter();
  const params = useLocalSearchParams<{
    linked?: string;
    linkedTasks?: string;
    linkedSchedules?: string;
    linkedDdayGoals?: string;
    linkedRecurrenceSeries?: string;
    planned?: string;
  }>();
  const theme = useAppTheme();
  const today = useAppToday();
  const overview = useTodayOverview(today);
  const [linkedNoticeMessage] = useState(() =>
    params.linked === '1' ? getGuestMergeNoticeMessage(params) : null,
  );

  useEffect(() => {
    if (params.linked === '1') {
      router.setParams({
        linked: '',
        linkedTasks: '',
        linkedSchedules: '',
        linkedDdayGoals: '',
        linkedRecurrenceSeries: '',
      });
    }
  }, [params.linked, router]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.groupedBackground }]}>
      <View testID="today-reading-viewport" style={styles.readingViewport}>
        <Screen
          style={{ backgroundColor: theme.colors.groupedBackground }}
          safeAreaEdges={['left', 'right']}
          scroll
          contentContainerStyle={styles.screen}
          scrollViewProps={{
            showsVerticalScrollIndicator: false,
            keyboardShouldPersistTaps: 'handled',
            refreshControl: (
              <RefreshControl
                colors={[theme.colors.primary]}
                progressBackgroundColor={theme.colors.surface}
                refreshing={!overview.isPending && overview.isRefreshing}
                tintColor={theme.colors.primary}
                onRefresh={() => void overview.refetch()}
              />
            ),
          }}
        >
          {linkedNoticeMessage ? (
            <InlineNotice tone="success" title="계정 연결 완료" message={linkedNoticeMessage} />
          ) : null}
          {params.planned === '1' ? (
            <InlineNotice
              tone="success"
              title="오늘 계획 완료"
              message="먼저 할 일을 확인했어요. 이제 한 가지씩 시작해 보세요."
            />
          ) : null}
          <TodayOverview key={today} date={today} overview={overview} />
        </Screen>
      </View>
      <CaptureLayer key={owner} owner={owner} />
    </View>
  );
}

function CaptureLayer({ owner }: { owner: number | null }) {
  const router = useRouter();
  const isFocused = useIsFocused();
  const draftId = useRef<string | null>(null);
  const [restoreFocus, setRestoreFocus] = useState(false);

  useEffect(() => {
    if (isFocused && draftId.current) {
      releaseScheduleDraft(draftId.current);
      draftId.current = null;
    }
  }, [isFocused]);
  useEffect(
    () => () => {
      if (draftId.current) releaseScheduleDraft(draftId.current);
    },
    [],
  );
  const [isQuickCaptureExpanded, setIsQuickCaptureExpanded] = useState(false);
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.quickCaptureLayer, !isQuickCaptureExpanded && { paddingTop: spacing[4] }]}
    >
      {isQuickCaptureExpanded ? (
        <QuickCapture
          isExpanded={isFocused}
          showCollapsedTrigger={false}
          onExpandedChange={(expanded) => {
            setRestoreFocus(!expanded);
            setIsQuickCaptureExpanded(expanded);
          }}
          onConvert={
            owner === null || !automaticScheduleSuggestionsEnabled
              ? undefined
              : (schedule) => {
                  if (draftId.current || !isFocused) return;
                  const id = beginScheduleDraft(owner, schedule, () => {
                    setIsQuickCaptureExpanded(false);
                  });
                  draftId.current = id;
                  router.push({
                    pathname: '/tasks/new',
                    params: { type: 'SCHEDULE', captureId: id },
                  });
                }
          }
          onCreateIdea={() =>
            router.push({ pathname: '/tasks/new', params: { type: 'IDEA', quickCapture: '1' } })
          }
          onCreateSchedule={() =>
            router.push({
              pathname: '/tasks/new',
              params: { date: toApiLocalDate(), type: 'SCHEDULE', quickCapture: '1' },
            })
          }
        />
      ) : (
        <TodayCaptureDock
          restoreFocus={restoreFocus}
          onOpenInbox={() => router.push('/today/inbox')}
          onCreateTask={() => {
            setRestoreFocus(false);
            setIsQuickCaptureExpanded(true);
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screen: {
    gap: spacing[5],
    paddingBottom: spacing[4],
    paddingTop: spacing[4],
  },
  // Keep the scroll clipping boundary above the dock, including when its menu or composer grows.
  readingViewport: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  quickCaptureLayer: {
    flexShrink: 0,
  },
});
