import { taskApi } from '@/features/tasks/task-api';
import { getTaskPhoto, saveInboxPhoto } from '@/features/tasks/task-photo-api';
import { buildInboxTask } from '@/features/today/inbox-capture';
import { authApi } from '../auth-api';
import { getSession } from '../auth-session';
import { mockApiClient } from '../mock-api-client';
import { MAX_PHOTO_BYTES, inspectPhoto, photoNoteError } from '../task-photo';
import { toByteArray } from 'base64-js';

jest.mock('@/config', () => ({ env: { apiMode: 'mock' } }));
const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN42GQDAAPnAaCXHCC7AAAAAElFTkSuQmCC';
const key = '35d06548-cdf7-45b4-90a1-b5cc9d2ef2a4';
const path = '/api/v1/tasks/inbox-image';
const note = '  ' + '📷'.repeat(126) + ' ';
const signal = new AbortController().signal;
const login = (email = 'demo@dooit.app') => authApi.login({ email, password: 'synthetic' });
const save = (text = note) => saveInboxPhoto(getSession(), key, png, text, signal);
const read = (id: number) => getTaskPhoto(getSession(), id, signal);

test('새 세대 A2와 B, 공유 경로, 메모 수정, 이동·완료·삭제 후 재전송', async () => {
  await login();
  const a1 = getSession();
  const { id } = await save();
  expect((await taskApi.getInbox()).filter((t) => t.id === id)).toMatchObject([
    { description: note, hasImage: true, status: 'INBOX', plannedDate: null },
  ]);
  expect(JSON.stringify(await taskApi.getInbox()).includes(png)).toBe(false);
  await expect(save(note.trim())).rejects.toMatchObject({ status: 409 });
  await authApi.logout();
  await expect(mockApiClient.get('/api/v1/tasks/' + id + '/image')).rejects.toMatchObject({
    status: 401,
  });
  await login('member@dooit.app');
  expect((await taskApi.getInbox()).some((t) => t.id === id)).toBe(false);
  await expect(taskApi.get(id)).rejects.toMatchObject({ status: 404 });
  await expect(read(id)).rejects.toMatchObject({ status: 404 });
  await expect(taskApi.delete(id)).rejects.toMatchObject({ status: 404 });
  await authApi.logout();
  await login();
  expect(getSession()).not.toBe(a1);
  await expect(getTaskPhoto(a1, id, signal)).rejects.toMatchObject({ kind: 'cancelled' });
  const task = (await taskApi.getInbox()).find((t) => t.id === id)!;
  expect((await read(task.id)).imageBase64 === png).toBe(true);
  await expect(
    mockApiClient.get('/api/v1/workspaces/1/tasks/' + id + '/image'),
  ).rejects.toBeDefined();
  await expect(
    mockApiClient.post(
      '/api/v1/workspaces/1/tasks/inbox-image',
      { imageBase64: png },
      { idempotencyKey: key },
    ),
  ).rejects.toBeDefined();
  const edit = { ...buildInboxTask('수정'), description: ' ' + note.slice(0, 254) };
  await expect(taskApi.update(id, { ...edit, description: note + ' ' })).rejects.toMatchObject({
    status: 400,
  });
  await expect(taskApi.update(id, edit)).resolves.toMatchObject({
    hasImage: true,
    description: edit.description,
  });
  await taskApi.moveToToday(id, '2026-12-30');
  await expect(save()).resolves.toMatchObject({
    id,
    hasImage: true,
    status: 'TODAY',
    description: edit.description,
  });
  expect((await taskApi.getToday('2026-12-30')).some((t) => t.id === id && t.hasImage)).toBe(true);
  expect((await taskApi.getInbox()).some((t) => t.id === id)).toBe(false);
  await taskApi.complete(id);
  await expect(save()).resolves.toMatchObject({ id, hasImage: true, status: 'DONE' });
  await expect(read(id)).resolves.toMatchObject({ taskId: id });
  await taskApi.delete(id);
  await expect(read(id)).rejects.toMatchObject({ status: 404 });
  await expect(save()).rejects.toMatchObject({ status: 404 });
  await expect(taskApi.get(id)).rejects.toMatchObject({ status: 404 });
});

test('공백과 보조문자, 일반 메모, 요청 필드·형식·바이트·해상도 경계', async () => {
  await login();
  expect(buildInboxTask('x'.repeat(300)).description?.length).toBe(300);
  expect(photoNoteError(' '.repeat(255))).toBeNull();
  expect(photoNoteError(' '.repeat(256))).toBeTruthy();
  expect(photoNoteError('\ud800')).toBeTruthy();
  expect(photoNoteError('📷'.repeat(128))).toBeTruthy();
  const idempotencyKey = 'e32458a5-c3f6-49f0-86f3-e8b49760cca8';
  for (const extra of [{ workspaceId: 1 }, { note: note + ' ' }, { imageBase64: 'bad!' }]) {
    await expect(
      mockApiClient.post(path, { imageBase64: png, ...extra }, { idempotencyKey }),
    ).rejects.toMatchObject({ status: 400 });
  }
  await expect(mockApiClient.post(path, { imageBase64: png })).rejects.toMatchObject({
    status: 400,
  });
  await expect(
    mockApiClient.post(path, { imageBase64: png, note: '  ' }, { idempotencyKey }),
  ).resolves.toMatchObject({ description: null, hasImage: true });
  expect(() => inspectPhoto(new Uint8Array(MAX_PHOTO_BYTES + 1))).toThrow(
    expect.objectContaining({ status: 413 }),
  );
  const bytes = toByteArray(png);
  expect(() => inspectPhoto(bytes.slice(0, -1))).toThrow(expect.objectContaining({ status: 400 }));
  expect(() => inspectPhoto(new Uint8Array([0, 1, 2]))).toThrow(
    expect.objectContaining({ status: 415 }),
  );
  const data = new DataView(bytes.buffer);
  for (const [width, height] of [
    [4097, 1],
    [3000, 2001],
  ]) {
    data.setUint32(16, width);
    data.setUint32(20, height);
    expect(() => inspectPhoto(bytes)).toThrow(expect.objectContaining({ status: 413 }));
  }
});
