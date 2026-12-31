import { apiClient, ApiClientError } from '@/services/api';
import { assertPhotoOwner, assertSession, type AuthSession } from '@/services/api/auth-session';
import { decodePhoto, photoNoteError } from '@/services/api/task-photo';
import type { TaskPhoto, TaskResponse } from '@/types/task';

export async function saveInboxPhoto(
  session: AuthSession,
  key: string,
  imageBase64: string,
  note: string,
  signal: AbortSignal,
) {
  assertPhotoOwner(session);
  assertSession(session, signal);
  if (photoNoteError(note))
    throw new ApiClientError('메모를 확인해 주세요.', { kind: 'http', status: 400 });
  const task = await apiClient.post<TaskResponse>(
    '/api/v1/tasks/inbox-image',
    { imageBase64, note },
    { idempotencyKey: key, signal },
  );
  assertSession(session, signal);
  assertPhotoOwner(session);
  if (
    !task ||
    !Number.isSafeInteger(task.id) ||
    task.id <= 0 ||
    task.hasImage !== true ||
    !['INBOX', 'TODAY', 'DONE'].includes(task.status) ||
    typeof task.title !== 'string' ||
    'imageBase64' in task
  ) {
    throw new ApiClientError('저장 결과를 확인하지 못했어요.', { kind: 'invalid-response' });
  }
  return task;
}

export async function getTaskPhoto(session: AuthSession, taskId: number, signal: AbortSignal) {
  assertPhotoOwner(session);
  assertSession(session, signal);
  const photo = await apiClient.get<TaskPhoto>(`/api/v1/tasks/${taskId}/image`, { signal });
  assertSession(session, signal);
  assertPhotoOwner(session);
  const info = photo && decodePhoto(photo.imageBase64);
  if (!info || photo.taskId !== taskId || info.mediaType !== photo.mediaType) {
    throw new ApiClientError('사진을 확인하지 못했어요.', { kind: 'invalid-response' });
  }
  return { ...info, taskId, imageBase64: photo.imageBase64 };
}
