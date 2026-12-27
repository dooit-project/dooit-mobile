import { useAppToday } from '@/services/time/use-app-today';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';

import { InlineNotice, Screen } from '@/components/ui';
import { getGuestMergeNoticeMessage } from '@/features/auth';
import { QuickCapture, TodayCaptureDock, TodayOverview, useTodayOverview } from '@/features/today';
import { spacing, useAppTheme } from '@/theme';
import { toApiLocalDate } from '@/utils';

export default function TodayScreen() {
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
  const [isQuickCaptureExpanded, setIsQuickCaptureExpanded] = useState(false);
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.quickCaptureLayer}
      >
        {isQuickCaptureExpanded ? (
          <QuickCapture
            isExpanded
            showCollapsedTrigger={false}
            onExpandedChange={setIsQuickCaptureExpanded}
          />
        ) : (
          <TodayCaptureDock
            onCreateIdea={() =>
              router.push({ pathname: '/tasks/new', params: { type: 'IDEA', quickCapture: '1' } })
            }
            onCreateSchedule={() =>
              router.push({
                pathname: '/tasks/new',
                params: { date: toApiLocalDate(), type: 'SCHEDULE' },
              })
            }
            onCreateTask={() => setIsQuickCaptureExpanded(true)}
          />
        )}
      </KeyboardAvoidingView>
    </View>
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
    paddingTop: spacing[4],
  },
});
