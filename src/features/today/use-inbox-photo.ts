import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';

import { saveInboxPhoto } from '@/features/tasks/task-photo-api';
import { taskQueryKeys } from '@/features/tasks/task-query-keys';
import { ApiClientError } from '@/services/api';
import { isCurrentSession, type AuthSession } from '@/services/api/auth-session';
import { photoErrorMessage } from '@/services/api/task-photo';
import type { TaskResponse } from '@/types';

import { pickInboxPhoto } from './pick-inbox-photo';

type PickedPhoto = Awaited<ReturnType<typeof pickInboxPhoto>>;

// The bytes, original note and retry key live only for this open draft, outside the mutation cache.
export function useInboxPhoto(session: AuthSession) {
  const queryClient = useQueryClient();
  const [photo, setPhoto] = useState<PickedPhoto>(null);
  const [pending, setPending] = useState<'pick' | 'save' | null>(null);
  const [selectionFailed, setSelectionFailed] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [retry, setRetry] = useState(false);
  const request = useRef<AbortController | null>(null);
  const intent = useRef<{ key: string; note: string } | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      intent.current = null;
    },
    [],
  );

  const resetIntent = () => {
    intent.current = null;
    setConflict(false);
    setRetry(false);
  };
  const remove = () => {
    if (request.current) return;
    setPhoto(null);
    setSelectionFailed(false);
    resetIntent();
  };

  const pick = async (onError: (message: string) => void) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending('pick');
    try {
      const result = await pickInboxPhoto(session);
      if (result && isCurrentSession(session) && !controller.signal.aborted) {
        setSelectionFailed(false);
        setPhoto(result);
        resetIntent();
      }
    } catch (error) {
      if (isCurrentSession(session) && !controller.signal.aborted) {
        setSelectionFailed(!photo);
        onError(
          error instanceof ApiClientError
            ? photoErrorMessage(error)
            : '사진을 열 수 없어요. 접근 권한과 파일을 확인해 주세요.',
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setPending(null);
      }
    }
  };

  const save = async (
    note: string,
    onSuccess: (task: TaskResponse) => void,
    onError: (message: string) => void,
  ) => {
    if (!photo || request.current) return;
    if (conflict) resetIntent();
    const controller = new AbortController();
    request.current = controller;
    setPending('save');
    try {
      if (intent.current?.note !== note)
        intent.current = { key: Crypto.randomUUID().toLowerCase(), note };
      const task = await saveInboxPhoto(
        session,
        intent.current.key,
        photo.imageBase64,
        note,
        controller.signal,
      );
      if (controller.signal.aborted || !isCurrentSession(session)) return;
      setPhoto(null);
      resetIntent();
      // A replay can already be moved, completed or deleted elsewhere. Re-read, don't prepend a stale POST.
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      onSuccess(task);
    } catch (error) {
      if (controller.signal.aborted || !isCurrentSession(session)) return;
      const status = error instanceof ApiClientError ? error.status : undefined;
      if (status === 404 || status === 409) {
        setConflict(true);
        void queryClient.invalidateQueries({ queryKey: taskQueryKeys.all });
      } else if (!status || status >= 500 || status < 400) {
        setRetry(true);
        void queryClient.invalidateQueries({ queryKey: taskQueryKeys.inbox() });
      }
      onError(photoErrorMessage(error));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(null);
    }
  };

  return { photo, selectionFailed, pending, pick, save, remove, conflict, retry, resetIntent };
}
