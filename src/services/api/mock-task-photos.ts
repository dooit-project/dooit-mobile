import type { UserResponse } from '@/types';
import type { TaskPhoto } from '@/types/task';
import { ApiClientError } from './api-error';
import { getAccessToken } from './auth-token-store';
import { decodePhoto, invalidPhoto, photoNoteError } from './task-photo';

const photos = new Map<
  number,
  { ownerId: number; key: string; originalNote: string | null; photo: TaskPhoto }
>();
const receipts = new Map<string, number | null>();

function missing(): never {
  throw new ApiClientError('일정을 찾을 수 없습니다.', { kind: 'http', status: 404, code: 20001 });
}

function registered(user: UserResponse | null) {
  if (
    !user ||
    getAccessToken() !== `mock-access-token-${user.accountType.toLowerCase()}-${user.id}`
  ) {
    throw new ApiClientError('인증이 필요합니다.', { kind: 'http', status: 401, code: 11002 });
  }
  if (user.accountType !== 'REGISTERED') {
    throw new ApiClientError('등록 계정이 필요합니다.', { kind: 'http', status: 403, code: 11003 });
  }
  return user.id;
}

export function ownsMockPhoto(user: UserResponse | null, id: number) {
  try {
    return registered(user) === photos.get(id)?.ownerId;
  } catch {
    return false;
  }
}

export function readMockPhoto(user: UserResponse | null, id: number) {
  const ownerId = registered(user);
  if (!Number.isSafeInteger(id) || id < 1) invalidPhoto();
  const entry = photos.get(id);
  if (!entry || entry.ownerId !== ownerId) missing();
  return { ...entry.photo };
}

export function writeMockPhoto(
  user: UserResponse | null,
  key: string | undefined,
  body: unknown,
  create: (note: string | null) => number,
) {
  const ownerId = registered(user);
  if (
    !key ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key) ||
    !body ||
    typeof body !== 'object' ||
    Object.keys(body).some((field) => !['imageBase64', 'note'].includes(field))
  )
    invalidPhoto();
  const { imageBase64, note } = body as { imageBase64?: unknown; note?: unknown };
  if (
    typeof imageBase64 !== 'string' ||
    (note != null && (typeof note !== 'string' || photoNoteError(note)))
  )
    invalidPhoto();
  const { mediaType } = decodePhoto(imageBase64);
  // Java String.isBlank excludes non-breaking spaces and includes the four separator controls.
  const originalNote =
    note &&
    /[^\u0009-\u000d\u001c-\u0020\u1680\u2000-\u2006\u2008-\u200a\u2028\u2029\u205f\u3000]/.test(
      note,
    )
      ? note
      : null;
  const scopedKey = ownerId + '/' + key;
  const previous = receipts.get(scopedKey);
  if (previous === null) missing();
  if (previous !== undefined) {
    const entry = photos.get(previous);
    if (!entry || entry.ownerId !== ownerId) missing();
    if (entry.originalNote !== originalNote || entry.photo.imageBase64 !== imageBase64) {
      throw new ApiClientError('이미 사용한 요청입니다.', {
        kind: 'http',
        status: 409,
        code: 10004,
      });
    }
    return previous;
  }
  const taskId = create(originalNote);
  photos.set(taskId, {
    ownerId,
    key: scopedKey,
    originalNote,
    photo: { taskId, mediaType, imageBase64 },
  });
  receipts.set(scopedKey, taskId);
  return taskId;
}

export function deleteMockPhoto(id: number) {
  const entry = photos.get(id);
  if (entry) {
    receipts.set(entry.key, null);
    photos.delete(id);
  }
}
