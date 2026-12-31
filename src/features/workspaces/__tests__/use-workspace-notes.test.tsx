import React, { useLayoutEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiClientError } from '@/services/api/api-error';
import { workspaceApi } from '../workspace-api';
import { workspaceNoteApi } from '../workspace-note-api';
import {
  useWorkspaceNotes,
  workspaceNoteKeys,
  type WorkspaceNotesController,
} from '../use-workspace-notes';
import type { WorkspaceNote } from '@/types/workspace-note';

let mockAccountId = 1;
let mockRole = 'OWNER';
jest.mock('@/features/auth', () => ({
  useAuthState: () => ({ status: 'registered', user: { id: mockAccountId } }),
}));
jest.mock('../workspace-api', () => ({ workspaceApi: { get: jest.fn(), listMembers: jest.fn() } }));
jest.mock('../workspace-note-api', () => ({
  workspaceNoteApi: {
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    replace: jest.fn(),
    check: jest.fn(),
    delete: jest.fn(),
  },
}));
const api = workspaceNoteApi as jest.Mocked<typeof workspaceNoteApi>;
const spaces = workspaceApi as jest.Mocked<typeof workspaceApi>;
const sample = (workspaceId = 10, version = 1): WorkspaceNote => ({
  id: 8,
  workspaceId,
  version,
  title: '장보기',
  body: '원문',
  createdAt: '2026-12-14T00:00:00',
  updatedAt: '2026-12-14T00:00:00',
  items: [
    {
      id: 88,
      title: '우유',
      checked: false,
      sortOrder: 0,
      createdAt: '2026-12-14T00:00:00',
      updatedAt: '2026-12-14T00:00:00',
    },
  ],
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
let client: QueryClient;
let screen: ReactTestRenderer;
let hook: WorkspaceNotesController;
let stored: WorkspaceNote;
function Harness({ workspaceId }: { workspaceId: number }) {
  const current = useWorkspaceNotes(workspaceId);
  useLayoutEffect(() => {
    hook = current;
  });
  return null;
}
const tree = (workspaceId: number) => (
  <QueryClientProvider client={client}>
    <Harness workspaceId={workspaceId} />
  </QueryClientProvider>
);
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
async function mount(workspaceId = 10) {
  await act(async () => {
    screen = create(tree(workspaceId));
  });
  await flush();
  await flush();
}
async function switchTo(accountId: number, workspaceId: number) {
  mockAccountId = accountId;
  await act(async () => screen.update(tree(workspaceId)));
  await flush();
  await flush();
}
beforeEach(() => {
  jest.clearAllMocks();
  mockAccountId = 1;
  mockRole = 'OWNER';
  stored = sample();
  client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  spaces.get.mockImplementation(async (id) => ({
    id,
    name: `공간${id}`,
    description: null,
    createdByUserId: mockAccountId,
    createdAt: stored.createdAt,
    updatedAt: null,
  }));
  spaces.listMembers.mockImplementation(async (id) => [
    {
      id: 1,
      workspaceId: id,
      userId: mockAccountId,
      role: mockRole as 'OWNER',
      status: 'ACTIVE',
      email: 'fixture@example.test',
      displayName: '검사',
      createdAt: stored.createdAt,
      updatedAt: null,
    },
  ]);
  api.list.mockImplementation(async (workspaceId) => [{ ...stored, workspaceId }]);
  api.create.mockImplementation(async (_id, input) => ({ ...stored, id: 9, title: input.title }));
  api.replace.mockImplementation(async (_id, _noteId, input) => {
    stored = {
      ...stored,
      ...input,
      body: input.body ?? null,
      version: stored.version + 1,
      items: stored.items,
    };
    return stored;
  });
  api.check.mockImplementation(async (_id, _noteId, _itemId, input) => {
    stored = {
      ...stored,
      version: stored.version + 1,
      items: [{ ...stored.items[0], checked: input.checked }],
    };
    return stored;
  });
  api.delete.mockResolvedValue(null);
});
afterEach(async () => {
  await act(async () => screen?.unmount());
  client.clear();
});
const check = () =>
  hook.write({
    kind: 'check',
    noteId: 8,
    itemId: 88,
    itemTitle: '우유',
    expectedVersion: hook.notes![0].version,
    checked: true,
  });

test('production hook uses real QueryClient, synchronous lock and exact list/detail updates', async () => {
  await mount();
  expect(hook.canWrite).toBe(true);
  const response = deferred<WorkspaceNote>();
  api.check.mockReturnValueOnce(response.promise);
  let first!: ReturnType<typeof check>;
  let second!: ReturnType<typeof check>;
  await act(async () => {
    first = check();
    second = check();
  });
  expect(await second).toEqual({ ok: false });
  expect(api.check).toHaveBeenCalledTimes(1);
  expect(hook.busy).toBe(true);
  stored = { ...stored, version: 2, items: [{ ...stored.items[0], checked: true }] };
  await act(async () => response.resolve(stored));
  expect(await first).toEqual({ ok: true, note: stored });
  await flush();
  expect(client.getQueryData(workspaceNoteKeys.detail(1, 10, 8))).toEqual(stored);
  expect(hook.notes?.[0].version).toBe(2);
  expect(hook.busy).toBe(false);
  expect(client.getMutationCache().getAll()[0].options.retry).toBe(false);
});

test.each(['success', 'error'] as const)(
  'late %s from an old owner never touches new notes, issue or cache',
  async (outcome) => {
    await mount();
    const response = deferred<WorkspaceNote>();
    api.check.mockReturnValueOnce(response.promise);
    let pending!: ReturnType<typeof check>;
    await act(async () => {
      pending = check();
    });
    await switchTo(2, 20);
    await act(async () => {
      if (outcome === 'success') response.resolve(sample(10, 2));
      else response.reject(new ApiClientError('지연 오류', { kind: 'http', status: 403 }));
    });
    expect(await pending).toEqual({ ok: false });
    expect(hook.notes?.[0].workspaceId).toBe(20);
    expect(hook.issue).toBeNull();
    expect(hook.error).toBeNull();
    expect(client.getQueryData(workspaceNoteKeys.detail(2, 20, 8))).toBeUndefined();
    expect(client.getQueryData(workspaceNoteKeys.list(1, 10))).toBeUndefined();
  },
);

test('workspace-only switch also fences pending callbacks and stale event handlers', async () => {
  await mount();
  const oldWrite = hook.write;
  await switchTo(1, 20);
  await act(async () => {
    expect(await oldWrite({ kind: 'delete', noteId: 8, expectedVersion: 1 })).toEqual({
      ok: false,
    });
  });
  expect(api.delete).not.toHaveBeenCalled();
});

test('switch during awaited cancelQueries prevents API dispatch, including the same account', async () => {
  await mount();
  const cancellation = deferred<void>();
  const realCancel = client.cancelQueries.bind(client);
  jest
    .spyOn(client, 'cancelQueries')
    .mockImplementationOnce(() => cancellation.promise)
    .mockImplementation(realCancel);
  let pending!: ReturnType<typeof check>;
  await act(async () => {
    pending = check();
  });
  await switchTo(1, 20);
  await act(async () => cancellation.resolve());
  expect(await pending).toEqual({ ok: false });
  expect(api.check).not.toHaveBeenCalled();
});

test('late GET cannot populate another owner or re-create removed old scope queries', async () => {
  const response = deferred<WorkspaceNote[]>();
  api.list.mockReturnValueOnce(response.promise);
  await mount();
  await switchTo(2, 20);
  await act(async () => response.resolve([sample()]));
  await flush();
  expect(hook.notes?.[0].workspaceId).toBe(20);
  expect(client.getQueryData(workspaceNoteKeys.list(1, 10))).toBeUndefined();
});

test.each([401, 403, 404])('%s mutation revokes all local data and writing UI', async (status) => {
  await mount();
  api.check.mockRejectedValueOnce(
    new ApiClientError('권한 오류', { kind: 'http', status, code: status === 404 ? 50003 : 11003 }),
  );
  await act(async () => {
    await check();
  });
  await flush();
  expect(hook.notes).toBeUndefined();
  expect(hook.canWrite).toBe(false);
  expect(hook.canRead).toBe(false);
  expect(client.getQueryData(workspaceNoteKeys.list(1, 10))).toBeUndefined();
});

test('current VIEWER reads, but a client-side submitted role cannot grant write capability', async () => {
  mockRole = 'VIEWER';
  await mount();
  expect(hook.notes).toHaveLength(1);
  expect(hook.canWrite).toBe(false);
  expect(
    await hook.write({ kind: 'create', input: { title: '권한 위조', role: 'OWNER' } as never }),
  ).toEqual({ ok: false });
  expect(api.create).not.toHaveBeenCalled();
});

test('409 preserves exact intent, refetches, blocks replay and requires a separate explicit fresh action', async () => {
  await mount();
  stored = { ...stored, version: 3, title: '다른 편집자의 변경' };
  api.check.mockRejectedValueOnce(
    new ApiClientError('충돌', { kind: 'http', status: 409, code: 50005 }),
  );
  await act(async () => {
    await check();
  });
  await flush();
  expect(hook.issue).toMatchObject({
    kind: 'conflict',
    ready: true,
    operation: { expectedVersion: 1, checked: true },
    latest: { version: 3, title: '다른 편집자의 변경' },
  });
  await act(async () => {
    await check();
  });
  expect(api.check).toHaveBeenCalledTimes(1);
  act(() => hook.acknowledge());
  await act(async () => {
    await check();
  });
  expect(api.check).toHaveBeenLastCalledWith(
    10,
    8,
    88,
    { expectedVersion: 3, checked: true },
    expect.any(AbortSignal),
  );
});

test('unknown POST outcome requires successful GET and explicit acknowledgement, never auto repeats POST', async () => {
  await mount();
  api.create.mockRejectedValueOnce(new ApiClientError('유실', { kind: 'timeout' }));
  api.list.mockRejectedValueOnce(new ApiClientError('오프라인', { kind: 'network' }));
  const createAction = { kind: 'create', input: { title: '보존 초안' } } as const;
  await act(async () => {
    await hook.write(createAction);
  });
  expect(hook.issue).toMatchObject({ kind: 'uncertain', ready: false, operation: createAction });
  act(() => hook.acknowledge());
  await act(async () => {
    await hook.write(createAction);
  });
  expect(api.create).toHaveBeenCalledTimes(1);
  await act(async () => {
    await hook.retryRecovery();
  });
  expect(hook.issue?.ready).toBe(true);
  act(() => hook.acknowledge());
  await act(async () => {
    await hook.write(createAction);
  });
  expect(api.create).toHaveBeenCalledTimes(2);
});

test('ordinary validation failure keeps exact inputs and permits only explicit retry', async () => {
  await mount();
  api.replace.mockRejectedValueOnce(new ApiClientError('확인 필요', { kind: 'http', status: 400 }));
  const operation = {
    kind: 'replace' as const,
    noteId: 8,
    input: { title: '초안', body: '전체\n본문', expectedVersion: 1, items: [] },
  };
  await act(async () => {
    await hook.write(operation);
  });
  expect(hook.issue).toMatchObject({ kind: 'error', operation });
  expect(api.replace).toHaveBeenCalledTimes(1);
  await act(async () => {
    await hook.write(operation);
  });
  expect(api.replace).toHaveBeenCalledTimes(2);
});

test('current role downgrade discards prior displayed data, refreshes reads and blocks an in-flight write', async () => {
  await mount();
  const pendingResponse = deferred<WorkspaceNote>();
  api.check.mockReturnValueOnce(pendingResponse.promise);
  let pending!: ReturnType<typeof check>;
  await act(async () => {
    pending = check();
  });
  mockRole = 'VIEWER';
  await act(async () => {
    await client.invalidateQueries({ queryKey: workspaceNoteKeys.access(1, 10) });
  });
  await flush();
  await flush();
  expect(hook.canWrite).toBe(false);
  expect(hook.notes).toHaveLength(1);
  await act(async () => pendingResponse.resolve(sample(10, 2)));
  expect(await pending).toEqual({ ok: false });
  expect(client.getQueryData(workspaceNoteKeys.detail(1, 10, 8))).toBeUndefined();
});

test('403 hides notes while another note response is late, and the late result cannot repopulate cache', async () => {
  await mount();
  const response = deferred<WorkspaceNote>();
  api.check.mockReturnValueOnce(response.promise);
  let pending!: ReturnType<typeof check>;
  await act(async () => {
    pending = check();
  });
  api.delete.mockRejectedValueOnce(new ApiClientError('권한 회수', { kind: 'http', status: 403 }));
  await act(async () => {
    await hook.write({ kind: 'delete', noteId: 9, expectedVersion: 1 });
  });
  await act(async () => response.resolve(sample(10, 2)));
  expect(await pending).toEqual({ ok: false });
  expect(hook.notes).toBeUndefined();
  expect(hook.canWrite).toBe(false);
  expect(client.getQueryData(workspaceNoteKeys.list(1, 10))).toBeUndefined();
});

test('explicit access retry after403 revalidates permission before restoring notes', async () => {
  await mount();
  api.check.mockRejectedValueOnce(new ApiClientError('권한 회수', { kind: 'http', status: 403 }));
  await act(async () => {
    await check();
  });
  await flush();
  expect(hook.notes).toBeUndefined();
  await act(async () => {
    await hook.retry();
  });
  await flush();
  await flush();
  expect(hook.error).toBeNull();
  expect(hook.canWrite).toBe(true);
  expect(hook.notes).toHaveLength(1);
});

test.each(['success', 'error'] as const)(
  'late detail %s cannot open or cache content for a new owner',
  async (outcome) => {
    await mount();
    const response = deferred<WorkspaceNote>();
    api.get.mockReturnValueOnce(response.promise);
    let pending!: ReturnType<WorkspaceNotesController['readDetail']>;
    await act(async () => {
      pending = hook.readDetail(8);
    });
    await switchTo(2, 20);
    await act(async () => {
      if (outcome === 'success') response.resolve(sample());
      else response.reject(new ApiClientError('회수', { kind: 'http', status: 403 }));
    });
    expect(await pending).toBeUndefined();
    expect(hook.notes?.[0].workspaceId).toBe(20);
    expect(hook.error).toBeNull();
    expect(client.getQueryData(workspaceNoteKeys.detail(1, 10, 8))).toBeUndefined();
    expect(client.getQueryData(workspaceNoteKeys.detail(2, 20, 8))).toBeUndefined();
  },
);
