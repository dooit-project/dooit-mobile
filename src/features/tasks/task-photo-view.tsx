import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { ApiClientError } from '@/services/api';
import {
  getSession,
  isCurrentSession,
  subscribeSessionChange,
  type AuthSession,
} from '@/services/api/auth-session';
import { photoErrorMessage } from '@/services/api/task-photo';
import { radii } from '@/theme';
import type { TaskResponse } from '@/types/task';

import { getTaskPhoto } from './task-photo-api';
import { taskQueryKeys } from './task-query-keys';

export function TaskPhotoView({ taskId }: { taskId: number }) {
  const focused = useIsFocused();
  const session = useSyncExternalStore(subscribeSessionChange, getSession, getSession);
  const [attempt, setAttempt] = useState(0);
  if (!focused || session.owner?.accountType !== 'REGISTERED') return null;
  return (
    <PhotoReader
      key={`${session.generation}-${taskId}-${attempt}`}
      taskId={taskId}
      session={session}
      retry={() => setAttempt((value) => value + 1)}
    />
  );
}

function PhotoReader({
  taskId,
  session,
  retry,
}: {
  taskId: number;
  session: AuthSession;
  retry: () => void;
}) {
  const client = useQueryClient();
  const [result, setResult] = useState<Awaited<ReturnType<typeof getTaskPhoto>> | string | null>(
    null,
  );
  useEffect(() => {
    const controller = new AbortController();
    const current = () =>
      !controller.signal.aborted &&
      isCurrentSession(session) &&
      client.getQueryData<TaskResponse>(taskQueryKeys.detail(taskId))?.hasImage === true;
    void getTaskPhoto(session, taskId, controller.signal).then(
      (data) => {
        if (current()) setResult(data);
      },
      (error) => {
        if (!current()) return;
        setResult(photoErrorMessage(error, true));
        if (error instanceof ApiClientError && error.status === 404) {
          void client.invalidateQueries({ queryKey: taskQueryKeys.all });
        }
      },
    );
    return () => controller.abort();
  }, [client, taskId, session]);

  if (typeof result === 'string')
    return (
      <View>
        <AppText accessibilityRole="alert" tone="danger">
          {result}
        </AppText>
        <Button variant="outline" onPress={retry}>
          사진 다시 불러오기
        </Button>
      </View>
    );
  if (!result) return <ActivityIndicator accessibilityLabel="사진 불러오는 중" />;
  return (
    <Image
      accessible
      accessibilityLabel="저장한 사진"
      cachePolicy="none"
      contentFit="contain"
      source={{ uri: `data:${result.mediaType};base64,${result.imageBase64}` }}
      onError={() => setResult('사진을 표시하지 못했어요.')}
      style={{
        width: '100%',
        aspectRatio: result.width / result.height,
        minHeight: 100,
        borderRadius: radii.md,
      }}
    />
  );
}
