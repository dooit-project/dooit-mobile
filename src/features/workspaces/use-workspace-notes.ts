import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthState } from '@/features/auth';
import { ApiClientError } from '@/services/api/api-error';
import type {
  WorkspaceNote,
  WorkspaceNoteCreate,
  WorkspaceNoteReplace,
} from '@/types/workspace-note';
import { workspaceApi } from './workspace-api';
import { workspaceNoteApi } from './workspace-note-api';
import { isNoteId } from './workspace-note-contract';

export const workspaceNoteKeys = {
  scope: (accountId: number, workspaceId: number) =>
    ['workspace-notes', accountId, workspaceId] as const,
  access: (accountId: number, workspaceId: number) =>
    [...workspaceNoteKeys.scope(accountId, workspaceId), 'access'] as const,
  documents: (accountId: number, workspaceId: number) =>
    [...workspaceNoteKeys.scope(accountId, workspaceId), 'documents'] as const,
  list: (accountId: number, workspaceId: number) =>
    [...workspaceNoteKeys.documents(accountId, workspaceId), 'list'] as const,
  detail: (accountId: number, workspaceId: number, noteId: number) =>
    [...workspaceNoteKeys.documents(accountId, workspaceId), 'detail', noteId] as const,
};

export type NoteWrite =
  | { kind: 'create'; input: WorkspaceNoteCreate }
  | { kind: 'replace'; noteId: number; input: WorkspaceNoteReplace }
  | {
      kind: 'check';
      noteId: number;
      itemId: number;
      expectedVersion: number;
      checked: boolean;
      itemTitle: string;
    }
  | { kind: 'delete'; noteId: number; expectedVersion: number };

export type NoteIssue = {
  kind: 'conflict' | 'uncertain' | 'error';
  message: string;
  operation: NoteWrite;
  ready: boolean;
  latest?: WorkspaceNote;
  recovering: boolean;
};
type Scope = {
  key: string;
  accountId: number;
  workspaceId: number;
};
type RenderedScope = {
  owner: Scope;
  enabled: boolean;
  readable: boolean;
  writable: boolean;
  denied: boolean;
  blocked: boolean;
};
const cancelled = () =>
  new ApiClientError('이전 공유 공간 작업이 취소되었어요.', { kind: 'cancelled' });
const deniedError = (error: unknown) =>
  error instanceof ApiClientError && [401, 403, 404].includes(error.status ?? 0);
const uncertainError = (error: unknown) =>
  !(error instanceof ApiClientError) ||
  ['timeout', 'network', 'invalid-response', 'cancelled'].includes(error.kind) ||
  (error.status ?? 0) >= 500;

/** Rendered identity is checked at every async boundary; old callbacks never own new UI/cache. */
export function useWorkspaceNotes(workspaceId: number, enabled = true) {
  const auth = useAuthState();
  const accountId = auth.status === 'registered' ? auth.user.id : 0;
  const active = enabled && isNoteId(accountId) && isNoteId(workspaceId);
  const key = `${accountId}:${workspaceId}:${active}`;
  const scope = useMemo(() => ({ key, accountId, workspaceId }), [key, accountId, workspaceId]);
  const rendered = useRef<RenderedScope | null>(null);
  const client = useQueryClient();
  const [failure, setFailure] = useState<{ scope: Scope; error: unknown } | null>(null);
  const [problem, setProblem] = useState<{ scope: Scope; issue: NoteIssue } | null>(null);
  const [busyState, setBusyState] = useState<{ owner: Scope; count: number } | null>(null);
  const [permission, setPermission] = useState<{ owner: Scope; role: string } | null>(null);
  const locks = useRef(new Map<string, AbortController>());
  const alive = (owner: Scope) => rendered.current?.owner === owner && rendered.current.enabled;
  const assertScope = (owner: Scope, write = false) => {
    if (
      !alive(owner) ||
      !rendered.current?.readable ||
      rendered.current.denied ||
      (write && !rendered.current.writable)
    )
      throw cancelled();
  };
  const listKey = workspaceNoteKeys.list(accountId, workspaceId);
  const access = useQuery({
    queryKey: workspaceNoteKeys.access(accountId, workspaceId),
    enabled: active,
    retry: false,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        if (!alive(scope)) throw cancelled();
        const [workspace, members] = await Promise.all([
          workspaceApi.get(workspaceId, signal),
          workspaceApi.listMembers(workspaceId, signal),
        ]);
        if (!alive(scope) || signal.aborted) throw cancelled();
        const member = members.find(
          (candidate) =>
            candidate.userId === accountId &&
            candidate.workspaceId === workspaceId &&
            candidate.status === 'ACTIVE',
        );
        if (!member)
          throw new ApiClientError('공유 공간에 접근할 수 없어요.', {
            kind: 'http',
            status: 404,
            code: 50001,
          });
        setPermission((previous) =>
          previous?.owner === scope ? previous : { owner: scope, role: member.role },
        );
        return { workspace, member };
      } catch (error) {
        if (deniedError(error)) hide(scope, error);
        throw error;
      }
    },
  });
  const accessFailure = failure?.scope === scope ? failure.error : null;
  const role = access.data?.member.role;
  const permissionChanged = Boolean(
    role && permission?.owner === scope && permission.role !== role,
  );
  const accessDenied = Boolean(accessFailure || access.error);
  const readable = active && Boolean(access.data) && !accessDenied && !permissionChanged;
  const list = useQuery({
    queryKey: listKey,
    enabled: readable,
    retry: false,
    queryFn: async ({ signal }) => {
      try {
        assertScope(scope);
        const notes = await workspaceNoteApi.list(workspaceId, signal);
        assertScope(scope);
        if (signal.aborted || !rendered.current?.readable) throw cancelled();
        return notes;
      } catch (error) {
        if (deniedError(error)) hide(scope, error);
        throw error;
      }
    },
  });
  const canRead = readable && !deniedError(list.error);
  const canWrite = canRead && ['OWNER', 'EDITOR'].includes(role ?? '');
  // Layout commits identity before async callbacks can interact with the committed screen.
  useLayoutEffect(() => {
    const blocked = rendered.current?.owner === scope ? rendered.current.blocked : false;
    rendered.current = {
      owner: scope,
      enabled: active,
      readable: canRead,
      writable: canWrite,
      denied: accessDenied || deniedError(list.error),
      blocked,
    };
  });
  useLayoutEffect(
    () => () => {
      if (rendered.current?.owner === scope) rendered.current = null;
    },
    [scope],
  );
  function hide(owner: Scope, error: unknown) {
    if (!alive(owner)) return;
    rendered.current!.denied = true;
    rendered.current!.readable = false;
    rendered.current!.writable = false;
    setFailure({ scope: owner, error });
    setProblem(null);
    void client.cancelQueries({
      queryKey: workspaceNoteKeys.documents(owner.accountId, owner.workspaceId),
    });
    client.removeQueries({
      queryKey: workspaceNoteKeys.documents(owner.accountId, owner.workspaceId),
    });
  }
  useEffect(() => {
    if (!role) return;
    if (!permission || permission.owner !== scope) return;
    if (!permissionChanged) return;
    void client
      .cancelQueries({ queryKey: workspaceNoteKeys.documents(scope.accountId, scope.workspaceId) })
      .then(() => {
        if (rendered.current?.owner !== scope || !rendered.current.enabled) return;
        client.removeQueries({
          queryKey: workspaceNoteKeys.documents(scope.accountId, scope.workspaceId),
        });
        setPermission({ owner: scope, role });
      });
  }, [client, permission, permissionChanged, role, scope]);
  useEffect(() => {
    const activeLocks = locks.current;
    return () => {
      for (const [lockKey, controller] of activeLocks) {
        if (lockKey.startsWith(`${scope.key}/`)) {
          controller.abort();
          activeLocks.delete(lockKey);
        }
      }
      void client.cancelQueries({
        queryKey: workspaceNoteKeys.scope(scope.accountId, scope.workspaceId),
      });
      client.removeQueries({
        queryKey: workspaceNoteKeys.scope(scope.accountId, scope.workspaceId),
      });
    };
  }, [active, client, scope]);

  function update(owner: Scope, note: WorkspaceNote) {
    assertScope(owner);
    client.setQueryData<WorkspaceNote[]>(
      workspaceNoteKeys.list(owner.accountId, owner.workspaceId),
      (current = []) => {
        assertScope(owner);
        return current.some((row) => row.id === note.id)
          ? current.map((row) => (row.id === note.id ? note : row))
          : [...current, note];
      },
    );
    assertScope(owner);
    client.setQueryData(
      workspaceNoteKeys.detail(owner.accountId, owner.workspaceId, note.id),
      note,
    );
  }
  async function recover(owner: Scope, issue: NoteIssue) {
    if (!alive(owner) || rendered.current?.denied) return;
    rendered.current!.blocked = true;
    setProblem({ scope: owner, issue: { ...issue, recovering: true, ready: false } });
    try {
      assertScope(owner);
      const notes = await workspaceNoteApi.list(owner.workspaceId);
      assertScope(owner);
      client.setQueryData(workspaceNoteKeys.list(owner.accountId, owner.workspaceId), notes);
      const operation = issue.operation;
      const latest =
        operation.kind === 'create'
          ? undefined
          : notes.find((note) => note.id === operation.noteId);
      if (latest) update(owner, latest);
      else if (issue.operation.kind !== 'create')
        client.removeQueries({
          queryKey: workspaceNoteKeys.detail(
            owner.accountId,
            owner.workspaceId,
            issue.operation.noteId,
          ),
        });
      assertScope(owner);
      setProblem({ scope: owner, issue: { ...issue, latest, ready: true, recovering: false } });
    } catch (error) {
      if (!alive(owner)) return;
      if (deniedError(error)) hide(owner, error);
      else setProblem({ scope: owner, issue: { ...issue, ready: false, recovering: false } });
    }
  }
  const mutation = useMutation({
    mutationKey: [...workspaceNoteKeys.scope(accountId, workspaceId), 'write'],
    retry: false,
    mutationFn: async ({
      owner,
      operation,
      signal,
    }: {
      owner: Scope;
      operation: NoteWrite;
      signal: AbortSignal;
    }) => {
      assertScope(owner, true);
      await client.cancelQueries({
        queryKey: workspaceNoteKeys.documents(owner.accountId, owner.workspaceId),
      });
      assertScope(owner, true);
      if (signal.aborted) throw cancelled();
      let result: WorkspaceNote | null;
      switch (operation.kind) {
        case 'create':
          result = await workspaceNoteApi.create(owner.workspaceId, operation.input, signal);
          break;
        case 'replace':
          result = await workspaceNoteApi.replace(
            owner.workspaceId,
            operation.noteId,
            operation.input,
            signal,
          );
          break;
        case 'check':
          result = await workspaceNoteApi.check(
            owner.workspaceId,
            operation.noteId,
            operation.itemId,
            { expectedVersion: operation.expectedVersion, checked: operation.checked },
            signal,
          );
          break;
        case 'delete':
          result = await workspaceNoteApi.delete(
            owner.workspaceId,
            operation.noteId,
            operation.expectedVersion,
            signal,
          );
          break;
      }
      assertScope(owner, true);
      if (result) update(owner, result);
      else if (operation.kind === 'delete') {
        client.setQueryData<WorkspaceNote[]>(
          workspaceNoteKeys.list(owner.accountId, owner.workspaceId),
          (current = []) => current.filter((note) => note.id !== operation.noteId),
        );
        assertScope(owner);
        client.removeQueries({
          queryKey: workspaceNoteKeys.detail(owner.accountId, owner.workspaceId, operation.noteId),
        });
      }
      assertScope(owner);
      void client.invalidateQueries({
        queryKey: workspaceNoteKeys.list(owner.accountId, owner.workspaceId),
        exact: true,
      });
      if (result)
        void client.invalidateQueries({
          queryKey: workspaceNoteKeys.detail(owner.accountId, owner.workspaceId, result.id),
          exact: true,
        });
      return result;
    },
  });
  const issue = problem?.scope === scope ? problem.issue : null;
  async function write(
    operation: NoteWrite,
  ): Promise<{ ok: true; note: WorkspaceNote | null } | { ok: false }> {
    const owner = scope;
    const lockKey = `${owner.key}/${operation.kind === 'create' ? 'create' : operation.noteId}`;
    if (
      !alive(owner) ||
      !rendered.current?.writable ||
      rendered.current.blocked ||
      locks.current.has(lockKey)
    )
      return { ok: false };
    const controller = new AbortController();
    locks.current.set(lockKey, controller);
    setProblem(null);
    setBusyState((previous) => ({
      owner,
      count: (previous?.owner === owner ? previous.count : 0) + 1,
    }));
    try {
      const note = await mutation.mutateAsync({ owner, operation, signal: controller.signal });
      return alive(owner) && rendered.current?.writable ? { ok: true, note } : { ok: false };
    } catch (error) {
      if (!alive(owner)) return { ok: false };
      if (deniedError(error)) {
        hide(owner, error);
        return { ok: false };
      }
      if (!rendered.current?.writable) return { ok: false };
      if (error instanceof ApiClientError && error.status === 409) {
        await recover(owner, {
          kind: 'conflict',
          operation,
          ready: false,
          recovering: true,
          message:
            '다른 수정이 먼저 저장됐어요. 입력과 체크 의도는 유지했어요. 최신 내용을 확인한 뒤 새 작업을 시작해 주세요.',
        });
      } else if (uncertainError(error)) {
        await recover(owner, {
          kind: 'uncertain',
          operation,
          ready: false,
          recovering: true,
          message:
            operation.kind === 'create'
              ? '응답을 확인하지 못해 생성 여부를 알 수 없어요. 아래 최신 목록에 같은 노트가 있는지 확인해 주세요. 다시 만들면 중복될 수 있어요.'
              : '응답을 확인하지 못해 저장 여부를 알 수 없어요. 최신 내용을 확인한 뒤 새 작업을 시작해 주세요.',
        });
      } else
        setProblem({
          scope: owner,
          issue: {
            kind: 'error',
            operation,
            ready: true,
            recovering: false,
            message:
              error instanceof Error
                ? error.message
                : '저장하지 못했어요. 입력을 확인하고 다시 시도해 주세요.',
          },
        });
      return { ok: false };
    } finally {
      locks.current.delete(lockKey);
      if (alive(owner))
        setBusyState((previous) =>
          previous?.owner === owner ? { owner, count: Math.max(0, previous.count - 1) } : previous,
        );
    }
  }
  return {
    scopeKey: key,
    accountId,
    access,
    notes: canRead ? list.data : undefined,
    error: accessFailure ?? access.error ?? list.error,
    isPending: active && (access.isPending || permissionChanged || (canRead && list.isPending)),
    canRead,
    canWrite,
    busy: busyState?.owner === scope && busyState.count > 0,
    issue,
    write,
    readDetail: async (noteId: number) => {
      const owner = scope;
      try {
        assertScope(owner);
        const note = await client.fetchQuery({
          queryKey: workspaceNoteKeys.detail(owner.accountId, owner.workspaceId, noteId),
          retry: false,
          staleTime: 0,
          queryFn: async ({ signal }) => {
            assertScope(owner);
            const result = await workspaceNoteApi.get(owner.workspaceId, noteId, signal);
            assertScope(owner);
            if (signal.aborted) throw cancelled();
            return result;
          },
        });
        assertScope(owner);
        update(owner, note);
        return note;
      } catch (error) {
        if (alive(owner)) hide(owner, error);
        return undefined;
      }
    },
    acknowledge: () => {
      if (alive(scope) && issue?.ready) {
        rendered.current!.blocked = false;
        setProblem(null);
      }
    },
    retryRecovery: () => issue && recover(scope, issue),
    retry: async () => {
      if (!alive(scope)) return;
      setFailure(null);
      rendered.current!.denied = false;
      const result = await access.refetch();
      if (!alive(scope) || result.error) return;
      rendered.current!.readable = true;
      await list.refetch();
    },
  };
}

export type WorkspaceNotesController = ReturnType<typeof useWorkspaceNotes>;
