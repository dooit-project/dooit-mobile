import { ApiClientError } from '@/services/api/api-error';
import { workspaceNoteLimits as limits } from '@/types/workspace-note';
import type {
  WorkspaceNote,
  WorkspaceNoteCreate,
  WorkspaceNoteReplace,
} from '@/types/workspace-note';

export const isNoteId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Java String.trim/isBlank semantics, including its intentional NBSP exclusion.
const trimTitle = (value: string) => value.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '');
const blank = (value: string) =>
  /^[\u0009-\u000d\u001c-\u0020\u1680\u2000-\u2006\u2008-\u200a\u2028\u2029\u205f\u3000]*$/u.test(
    value,
  );

export function noteInputError(message = '입력 내용을 확인해 주세요.'): never {
  throw new ApiClientError(message, { kind: 'http', status: 400, code: 10001 });
}

export function noteTitle(value: unknown, limit: number = limits.title): string {
  if (typeof value !== 'string' || value.length > limit || blank(trimTitle(value)))
    return noteInputError(`제목을 1~${limit}자 안으로 입력해 주세요.`);
  return trimTitle(value);
}

function noteBody(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.length > limits.body)
    return noteInputError(`본문은 ${limits.body}자까지 입력할 수 있어요.`);
  return blank(value) ? null : value;
}

export function noteVersion(value: unknown): number {
  if (!isNoteId(value)) return noteInputError('노트 버전을 확인해 주세요.');
  return value;
}

export function noteChecked(value: unknown): boolean {
  if (typeof value !== 'boolean') return noteInputError('체크 상태를 확인해 주세요.');
  return value;
}

export function parseNoteInput(value: unknown, replace: false): Required<WorkspaceNoteCreate>;
export function parseNoteInput(value: unknown, replace: true): WorkspaceNoteReplace;
export function parseNoteInput(
  value: unknown,
  replace: boolean,
): Required<WorkspaceNoteCreate> | WorkspaceNoteReplace {
  if (!record(value)) return noteInputError();
  const title = noteTitle(value.title);
  const body = noteBody(value.body);
  const inputItems = value.items;
  if ((replace || inputItems != null) && !Array.isArray(inputItems)) return noteInputError();
  const items: WorkspaceNoteReplace['items'] = [];
  const ids = new Set<number>();
  for (const item of (inputItems ?? []) as unknown[]) {
    if (items.length >= limits.items || !record(item))
      return noteInputError('항목은 100개까지 추가할 수 있어요.');
    const itemTitle = noteTitle(item.title, limits.itemTitle);
    if (!replace) {
      items.push({ title: itemTitle, checked: false });
      continue;
    }
    if (item.id != null && (!isNoteId(item.id) || ids.has(item.id))) return noteInputError();
    if (isNoteId(item.id)) ids.add(item.id);
    items.push({
      id: item.id as number | null | undefined,
      title: itemTitle,
      checked: noteChecked(item.checked),
    });
  }
  return {
    title,
    body,
    items,
    ...(replace ? { expectedVersion: noteVersion(value.expectedVersion) } : {}),
  };
}

const localTime = (value: unknown) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?$/.test(value);

export function readWorkspaceNote(
  value: unknown,
  workspaceId: number,
  noteId?: number,
): WorkspaceNote {
  const fail = (): never => {
    throw new ApiClientError('공유 노트 응답을 확인할 수 없어요.', { kind: 'invalid-response' });
  };
  if (
    !record(value) ||
    !isNoteId(value.id) ||
    (noteId !== undefined && value.id !== noteId) ||
    value.workspaceId !== workspaceId ||
    !isNoteId(value.version) ||
    typeof value.title !== 'string' ||
    value.title.length === 0 ||
    value.title.length > limits.title ||
    blank(trimTitle(value.title)) ||
    !(
      value.body === null ||
      (typeof value.body === 'string' && value.body.length <= limits.body)
    ) ||
    !localTime(value.createdAt) ||
    !localTime(value.updatedAt) ||
    !Array.isArray(value.items) ||
    value.items.length > limits.items
  )
    return fail();
  const ids = new Set<number>();
  for (const [index, item] of value.items.entries()) {
    if (
      !record(item) ||
      !isNoteId(item.id) ||
      ids.has(item.id) ||
      typeof item.title !== 'string' ||
      item.title.length === 0 ||
      item.title.length > limits.itemTitle ||
      blank(trimTitle(item.title)) ||
      typeof item.checked !== 'boolean' ||
      item.sortOrder !== index ||
      !localTime(item.createdAt) ||
      !localTime(item.updatedAt)
    )
      return fail();
    ids.add(item.id);
  }
  return value as WorkspaceNote;
}

export function readWorkspaceNotes(value: unknown, workspaceId: number): WorkspaceNote[] {
  if (!Array.isArray(value))
    throw new ApiClientError('공유 노트 목록을 확인할 수 없어요.', { kind: 'invalid-response' });
  const notes = value.map((note) => readWorkspaceNote(note, workspaceId));
  if (new Set(notes.map((note) => note.id)).size !== notes.length)
    throw new ApiClientError('공유 노트 ID가 중복되었어요.', { kind: 'invalid-response' });
  return notes;
}
