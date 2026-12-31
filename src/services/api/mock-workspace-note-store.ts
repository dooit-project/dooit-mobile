import type { WorkspaceNote, WorkspaceNoteItem } from '@/types/workspace-note';
import { toApiLocalDateTime } from '@/utils';
import {
  isNoteId,
  noteChecked,
  noteInputError,
  noteVersion,
  parseNoteInput,
} from '@/features/workspaces/workspace-note-contract';
import { ApiClientError } from './api-error';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type Query = Record<string, string | number | boolean | null | undefined>;
const pattern = /^\/api\/v1\/workspaces\/(\d+)\/notes(?:\/(\d+)(?:\/items\/(\d+)\/checked)?)?$/;
const copy = (note: WorkspaceNote): WorkspaceNote => ({
  ...note,
  items: note.items.map((item) => ({ ...item })),
});
const missing = (item = false): never => {
  throw new ApiClientError(
    item ? '공유 노트 항목을 찾을 수 없습니다.' : '공유 노트를 찾을 수 없습니다.',
    { kind: 'http', status: 404, code: item ? 50004 : 50003 },
  );
};
const conflict = (): never => {
  throw new ApiClientError('공유 노트가 변경되었습니다. 새로고침 후 다시 시도해주세요.', {
    kind: 'http',
    status: 409,
    code: 50005,
  });
};

/** A separate date-free aggregate; never stores a Task or a Task checklist. */
export function createMockWorkspaceNoteStore(
  requireAccess: (workspaceId: number, write: boolean) => void,
) {
  const notes = new Map<number, WorkspaceNote[]>();
  let nextNoteId = 1;
  let nextItemId = 1;
  const makeItem = (title: string, sortOrder: number, timestamp: string): WorkspaceNoteItem => ({
    id: nextItemId++,
    title,
    checked: false,
    sortOrder,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  return {
    handles: (path: string) => pattern.test(path),
    deleteWorkspace: (workspaceId: number) => notes.delete(workspaceId),
    request(method: Method, path: string, body?: unknown, query?: Query) {
      const match = pattern.exec(path);
      if (!match) return missing();
      const workspaceId = Number(match[1]);
      const noteId = match[2] ? Number(match[2]) : null;
      const itemId = match[3] ? Number(match[3]) : null;
      if (
        !isNoteId(workspaceId) ||
        (noteId !== null && !isNoteId(noteId)) ||
        (itemId !== null && !isNoteId(itemId))
      )
        return noteInputError();
      requireAccess(workspaceId, method !== 'GET');
      const stored = notes.get(workspaceId) ?? [];
      if (method === 'GET' && !itemId) {
        return noteId === null
          ? stored.map(copy)
          : copy(stored.find((note) => note.id === noteId) ?? missing());
      }
      if (method === 'POST' && noteId === null) {
        const input = parseNoteInput(body, false);
        const timestamp = toApiLocalDateTime(new Date());
        const note: WorkspaceNote = {
          id: nextNoteId++,
          workspaceId,
          title: input.title,
          body: input.body,
          version: 1,
          createdAt: timestamp,
          updatedAt: timestamp,
          items: (input.items ?? []).map((item, index) => makeItem(item.title, index, timestamp)),
        };
        notes.set(workspaceId, [...stored, note]);
        return copy(note);
      }
      if (
        noteId === null ||
        (method !== 'PATCH' && itemId !== null) ||
        (method === 'PATCH' && itemId === null)
      )
        return missing();
      // Scalar validation precedes data access, as in the MVC DTO boundary.
      const replacement = method === 'PUT' ? parseNoteInput(body, true) : undefined;
      const checkedInput = body as Record<string, unknown> | undefined;
      const checked = method === 'PATCH' ? noteChecked(checkedInput?.checked) : undefined;
      const rawVersion =
        method === 'DELETE'
          ? query?.expectedVersion
          : (replacement?.expectedVersion ?? checkedInput?.expectedVersion);
      // DELETE is a Long decimal query, unlike strict JSON numeric tokens.
      const expectedVersion = noteVersion(
        method === 'DELETE' && typeof rawVersion === 'string' && /^\+?\d+$/.test(rawVersion)
          ? Number(rawVersion)
          : rawVersion,
      );
      const note = stored.find((candidate) => candidate.id === noteId) ?? missing();
      if (note.version !== expectedVersion) return conflict();
      if (method === 'DELETE') {
        notes.set(
          workspaceId,
          stored.filter((candidate) => candidate.id !== noteId),
        );
        return null;
      }
      const timestamp = toApiLocalDateTime(new Date());
      if (method === 'PATCH') {
        const item = note.items.find((candidate) => candidate.id === itemId) ?? missing(true);
        if (item.checked === checked) return copy(note);
        if (!isNoteId(note.version + 1)) return conflict();
        item.checked = checked!;
        item.updatedAt = timestamp;
      } else if (method === 'PUT' && replacement) {
        for (const item of replacement.items) {
          if (item.id != null && !note.items.some((existing) => existing.id === item.id))
            return missing(true);
        }
        const unchanged =
          note.title === replacement.title &&
          note.body === replacement.body &&
          note.items.length === replacement.items.length &&
          replacement.items.every((item, index) => {
            const old = note.items[index];
            return old.id === item.id && old.title === item.title && old.checked === item.checked;
          });
        if (unchanged) return copy(note);
        if (!isNoteId(note.version + 1)) return conflict();
        const items = replacement.items.map((item, sortOrder) => {
          const old = note.items.find((existing) => existing.id === item.id);
          if (!old) return { ...makeItem(item.title, sortOrder, timestamp), checked: item.checked };
          return {
            ...old,
            title: item.title,
            checked: item.checked,
            sortOrder,
            updatedAt:
              old.title !== item.title ||
              old.checked !== item.checked ||
              old.sortOrder !== sortOrder
                ? timestamp
                : old.updatedAt,
          };
        });
        note.title = replacement.title;
        note.body = replacement.body ?? null;
        note.items = items;
      } else return missing();
      note.version += 1;
      note.updatedAt = timestamp;
      return copy(note);
    },
  };
}
