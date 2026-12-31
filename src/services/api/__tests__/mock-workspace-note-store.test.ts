import { mockApiClient as api } from '../mock-api-client';
import type { TaskResponse, WorkspaceMemberResponse, WorkspaceResponse } from '@/types';
import type { WorkspaceNote } from '@/types/workspace-note';

const login = (email = 'demo@dooit.app', password = 'demo1234') =>
  api.post('/api/v1/auth/login', { email, password });
let base: string;
let workspace: WorkspaceResponse;
beforeEach(async () => {
  await login();
  workspace = await api.post<WorkspaceResponse>('/api/v1/workspaces', { name: '노트 테스트' });
  base = `/api/v1/workspaces/${workspace.id}/notes`;
});
const create = (
  input: unknown = {
    title: '장보기',
    body: '  줄\n끝  ',
    items: [{ title: '우유' }, { title: '계란' }],
  },
) => api.post<WorkspaceNote>(base, input);
const replace = (note: WorkspaceNote, patch: object = {}) =>
  api.put<WorkspaceNote>(`${base}/${note.id}`, {
    title: note.title,
    body: note.body,
    items: note.items,
    expectedVersion: note.version,
    ...patch,
  });
test('CRUD retains full body, identity, order, explicit state; no-op/stale and deletes', async () => {
  const titleOnly = await create({ title: ' 약속 ' });
  expect(titleOnly).toMatchObject({ title: '약속', body: null, items: [], version: 1 });
  const note = await create();
  expect(note.body).toBe('  줄\n끝  ');
  expect(note.items.map((item) => item.checked)).toEqual([false, false]);
  expect(await replace(note)).toEqual(note);
  expect(
    await api.patch(`${base}/${note.id}/items/${note.items[0].id}/checked`, {
      expectedVersion: 1,
      checked: false,
    }),
  ).toEqual(note);
  const checked = await api.patch<WorkspaceNote>(
    `${base}/${note.id}/items/${note.items[0].id}/checked`,
    { expectedVersion: 1, checked: true },
  );
  expect(checked.version).toBe(2);
  expect(checked.body).toBe(note.body);
  await expect(replace(note)).rejects.toMatchObject({ status: 409, code: 50005 });
  await expect(
    api.patch(`${base}/${note.id}/items/999999/checked`, { expectedVersion: 1, checked: true }),
  ).rejects.toMatchObject({ status: 409 });
  const changed = await replace(checked, {
    body: undefined,
    items: [checked.items[1], { title: '두부', checked: true }, checked.items[0]],
  });
  expect(changed).toMatchObject({ version: 3, body: null });
  expect(changed.items.map((item) => item.id)).toEqual([
    checked.items[1].id,
    expect.any(Number),
    checked.items[0].id,
  ]);
  expect(changed.items.map((item) => item.sortOrder)).toEqual([0, 1, 2]);
  const empty = await replace(changed, { items: [] });
  expect(empty.items).toEqual([]);
  await expect(
    api.delete(`${base}/${empty.id}`, { query: { expectedVersion: 3 } }),
  ).rejects.toMatchObject({ status: 409 });
  await api.delete(`${base}/${empty.id}`, { query: { expectedVersion: String(empty.version) } });
  await expect(api.get(`${base}/${empty.id}`)).rejects.toMatchObject({ status: 404, code: 50003 });
  expect(await api.get(base)).toEqual([titleOnly]);
});
test('strict raw UTF16/scalar limits and validation are atomic', async () => {
  const note = await create({
    title: '😀'.repeat(50),
    body: '나'.repeat(4000),
    items: Array.from({ length: 100 }, () => ({ title: '😀'.repeat(60) })),
  });
  expect(note.items).toHaveLength(100);
  for (const invalid of [
    { title: ' '.repeat(101) },
    { title: 23 },
    { title: true },
    { title: '\u2003' },
    { title: '😀'.repeat(51) },
    { title: '제목', body: 'x'.repeat(4001) },
    { title: '제목', body: 12 },
    { title: '제목', items: [null] },
    { title: '제목', items: [{ title: 'x'.repeat(121) }] },
    { title: '제목', items: Array.from({ length: 101 }, () => ({ title: '항목' })) },
  ])
    await expect(create(invalid)).rejects.toMatchObject({ status: 400, code: 10001 });
  for (const invalid of [null, false, '1', 1.2, 0, -1, Number.MAX_SAFE_INTEGER + 1]) {
    await expect(replace(note, { expectedVersion: invalid })).rejects.toMatchObject({
      status: 400,
    });
  }
  for (const checked of [undefined, null, 1, 'true'])
    await expect(
      api.patch(`${base}/${note.id}/items/${note.items[0].id}/checked`, {
        expectedVersion: 1,
        checked,
      }),
    ).rejects.toMatchObject({ status: 400 });
  await expect(replace(note, { items: [note.items[0], note.items[0]] })).rejects.toMatchObject({
    status: 400,
  });
  await expect(replace(note, { items: null })).rejects.toMatchObject({ status: 400 });
  await expect(
    replace(note, {
      title: '바뀌면 안 됨',
      items: [note.items[0], { id: 999999, title: '외부', checked: false }],
    }),
  ).rejects.toMatchObject({ status: 404, code: 50004 });
  expect(await api.get(`${base}/${note.id}`)).toEqual(note);
});
test('current membership gates all six routes, foreign IDs and workspace cleanup', async () => {
  const note = await create();
  const member = await api.post<WorkspaceMemberResponse>(
    `/api/v1/workspaces/${workspace.id}/members`,
    { email: 'member@dooit.app', role: 'VIEWER' },
  );
  const routes = [
    () => api.get(base),
    () => api.get(`${base}/${note.id}`),
    () => create(),
    () => replace(note),
    () =>
      api.patch(`${base}/${note.id}/items/${note.items[0].id}/checked`, {
        expectedVersion: 1,
        checked: true,
      }),
    () => api.delete(`${base}/${note.id}`, { query: { expectedVersion: 1 } }),
  ];
  await login('member@dooit.app', 'member1234');
  for (const route of routes)
    await expect(route()).rejects.toMatchObject({ status: 404, code: 50001 });
  await api.patch(`/api/v1/workspaces/${workspace.id}/members/${member.id}`, { status: 'ACTIVE' });
  expect(await routes[0]()).toEqual([note]);
  expect(await routes[1]()).toEqual(note);
  for (const route of routes.slice(2))
    await expect(route()).rejects.toMatchObject({ status: 403, code: 11003 });
  await login();
  await api.patch(`/api/v1/workspaces/${workspace.id}/members/${member.id}`, { role: 'EDITOR' });
  await login('member@dooit.app', 'member1234');
  const editor = await create({ title: '편집자' });
  expect(editor.version).toBe(1);
  await replace(editor);
  await api.delete(`${base}/${editor.id}`, { query: { expectedVersion: 1 } });
  await login();
  const otherWorkspace = await api.post<WorkspaceResponse>('/api/v1/workspaces', {
    name: '다른 공간',
  });
  await expect(
    api.get(`/api/v1/workspaces/${otherWorkspace.id}/notes/${note.id}`),
  ).rejects.toMatchObject({ code: 50003 });
  const otherNote = await create({ title: '다른 노트', items: [{ title: '외부 항목' }] });
  await expect(
    api.patch(`${base}/${note.id}/items/${otherNote.items[0].id}/checked`, {
      expectedVersion: 1,
      checked: true,
    }),
  ).rejects.toMatchObject({ code: 50004 });
  const task = await api.post<TaskResponse>('/api/v1/tasks', { title: '개인 보존', type: 'TODO' });
  await api.delete(`/api/v1/workspaces/${workspace.id}`);
  await expect(api.get(base)).rejects.toMatchObject({ code: 50001 });
  expect(await api.get(`/api/v1/tasks/${task.id}`)).toEqual(task);
});
