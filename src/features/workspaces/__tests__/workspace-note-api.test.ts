import { workspaceNoteApi } from '../workspace-note-api';
import { readWorkspaceNote } from '../workspace-note-contract';
import { apiClient } from '@/services/api';
import { supportsIdempotency } from '@/services/api/api-client';

jest.mock('@/services/api', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));
const response = {
  id: 9,
  workspaceId: 2,
  title: '노트',
  body: null,
  version: 1,
  createdAt: '2026-12-14T09:00:00',
  updatedAt: '2026-12-14T09:00:00',
  items: [],
};
const transport = apiClient as jest.Mocked<typeof apiClient>;
beforeEach(() => {
  jest.clearAllMocks();
  for (const method of ['get', 'post', 'put', 'patch'] as const)
    transport[method].mockResolvedValue(response);
  transport.delete.mockResolvedValue(null);
});
test('six routes keep raw typed payload, expectedVersion query and request-local replay prevention', async () => {
  transport.get.mockResolvedValueOnce([response]);
  expect(await workspaceNoteApi.list(2)).toEqual([response]);
  expect(await workspaceNoteApi.get(2, 9)).toEqual(response);
  const create = { title: ' 노트 ', body: '  줄\n끝  ', items: [{ title: '우유' }] };
  await workspaceNoteApi.create(2, create);
  const replace = {
    expectedVersion: 1,
    title: '수정',
    body: null,
    items: [{ id: 12, title: '유지', checked: true }],
  };
  await workspaceNoteApi.replace(2, 9, replace);
  await workspaceNoteApi.check(2, 9, 12, { expectedVersion: 1, checked: false });
  await workspaceNoteApi.delete(2, 9, 1);
  expect(transport.post).toHaveBeenCalledWith('/api/v1/workspaces/2/notes', create, {
    signal: undefined,
    skipAuthRefresh: true,
  });
  expect(transport.put).toHaveBeenCalledWith('/api/v1/workspaces/2/notes/9', replace, {
    signal: undefined,
    skipAuthRefresh: true,
  });
  expect(transport.patch).toHaveBeenCalledWith(
    '/api/v1/workspaces/2/notes/9/items/12/checked',
    { expectedVersion: 1, checked: false },
    { signal: undefined, skipAuthRefresh: true },
  );
  expect(transport.delete).toHaveBeenCalledWith('/api/v1/workspaces/2/notes/9', {
    query: { expectedVersion: 1 },
    signal: undefined,
    skipAuthRefresh: true,
  });
  expect(supportsIdempotency('/api/v1/workspaces/2/notes')).toBe(false);
});
test.each([
  { id: '9' },
  { id: Number.MAX_SAFE_INTEGER + 1 },
  { version: 0 },
  { version: true },
  { workspaceId: 3 },
  { title: null },
  { body: 42 },
  { items: {} },
  {
    items: [
      {
        id: 1,
        title: '우유',
        checked: 'false',
        sortOrder: 0,
        createdAt: response.createdAt,
        updatedAt: response.updatedAt,
      },
    ],
  },
])('rejects malformed or foreign DTO %p', (patch) => {
  expect(() => readWorkspaceNote({ ...response, ...patch }, 2)).toThrow();
});
test('rejects non-boolean/non-safe IDs before transport, handles empty and failure distinctly', async () => {
  await expect(
    workspaceNoteApi.check(2, 9, 1, { checked: 'false', expectedVersion: 1 } as never),
  ).rejects.toMatchObject({ status: 400 });
  await expect(workspaceNoteApi.create(2, { title: 42 } as never)).rejects.toMatchObject({
    status: 400,
  });
  await expect(
    workspaceNoteApi.replace(2, 9, { title: '제목', expectedVersion: 1, items: null } as never),
  ).rejects.toMatchObject({ status: 400 });
  expect(transport.patch).not.toHaveBeenCalled();
  transport.get.mockResolvedValueOnce([]);
  expect(await workspaceNoteApi.list(2)).toEqual([]);
  for (const status of [401, 403, 404, 409, 500]) {
    transport.get.mockRejectedValueOnce({ status });
    await expect(workspaceNoteApi.list(2)).rejects.toEqual({ status });
  }
});
