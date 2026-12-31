import type { LocalDateTimeString } from './date-time';

export const workspaceNoteLimits = { title: 100, body: 4000, itemTitle: 120, items: 100 } as const;

export type WorkspaceNoteItem = {
  id: number;
  title: string;
  checked: boolean;
  sortOrder: number;
  createdAt: LocalDateTimeString;
  updatedAt: LocalDateTimeString;
};

export type WorkspaceNote = {
  id: number;
  workspaceId: number;
  title: string;
  body: string | null;
  version: number;
  createdAt: LocalDateTimeString;
  updatedAt: LocalDateTimeString;
  items: WorkspaceNoteItem[];
};

export type WorkspaceNoteCreate = {
  title: string;
  body?: string | null;
  items?: { title: string }[] | null;
};

export type WorkspaceNoteReplace = {
  expectedVersion: number;
  title: string;
  body?: string | null;
  items: { id?: number | null; title: string; checked: boolean }[];
};

export type WorkspaceNoteChecked = { expectedVersion: number; checked: boolean };
