import { apiClient } from '@/services/api';
import type {
  WorkspaceNoteChecked,
  WorkspaceNoteCreate,
  WorkspaceNoteReplace,
} from '@/types/workspace-note';
import {
  isNoteId,
  noteChecked,
  noteInputError,
  noteVersion,
  parseNoteInput,
  readWorkspaceNote,
  readWorkspaceNotes,
} from './workspace-note-contract';

function path(workspaceId: number, noteId?: number) {
  if (!isNoteId(workspaceId) || (noteId !== undefined && !isNoteId(noteId))) noteInputError();
  return `/api/v1/workspaces/${workspaceId}/notes${noteId === undefined ? '' : `/${noteId}`}`;
}

export const workspaceNoteApi = {
  async list(workspaceId: number, signal?: AbortSignal) {
    return readWorkspaceNotes(
      await apiClient.get<unknown>(path(workspaceId), { signal }),
      workspaceId,
    );
  },
  async get(workspaceId: number, noteId: number, signal?: AbortSignal) {
    const note = readWorkspaceNote(
      await apiClient.get<unknown>(path(workspaceId, noteId), { signal }),
      workspaceId,
      noteId,
    );
    return note;
  },
  async create(workspaceId: number, input: WorkspaceNoteCreate, signal?: AbortSignal) {
    parseNoteInput(input, false);
    return readWorkspaceNote(
      await apiClient.post<unknown>(path(workspaceId), input, { signal, skipAuthRefresh: true }),
      workspaceId,
    );
  },
  async replace(
    workspaceId: number,
    noteId: number,
    input: WorkspaceNoteReplace,
    signal?: AbortSignal,
  ) {
    parseNoteInput(input, true);
    return readWorkspaceNote(
      await apiClient.put<unknown>(path(workspaceId, noteId), input, {
        signal,
        skipAuthRefresh: true,
      }),
      workspaceId,
      noteId,
    );
  },
  async check(
    workspaceId: number,
    noteId: number,
    itemId: number,
    input: WorkspaceNoteChecked,
    signal?: AbortSignal,
  ) {
    if (!isNoteId(itemId)) noteInputError();
    noteVersion(input.expectedVersion);
    noteChecked(input.checked);
    return readWorkspaceNote(
      await apiClient.patch<unknown>(
        `${path(workspaceId, noteId)}/items/${itemId}/checked`,
        input,
        { signal, skipAuthRefresh: true },
      ),
      workspaceId,
      noteId,
    );
  },
  delete(workspaceId: number, noteId: number, expectedVersion: number, signal?: AbortSignal) {
    return apiClient.delete<null>(path(workspaceId, noteId), {
      query: { expectedVersion: noteVersion(expectedVersion) },
      signal,
      skipAuthRefresh: true,
    });
  },
};
