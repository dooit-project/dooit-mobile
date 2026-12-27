import { useQueries, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useAuthState } from '@/features/auth';
import { env } from '@/config/env';
import { goalOccurrenceApi } from './goal-occurrence-api';
import { goalOccurrenceQueryKeys } from './goal-plan-query-keys';

// Weekly totals need even the collapsed records. Bound concurrent cache misses,
// and check cancellation and account ownership again before starting queued work.
function limitLookups(limit: number) {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async function run<T>(lookup: () => Promise<T>) {
    if (active < limit) active++;
    else await new Promise<void>((resume) => waiting.push(resume));
    try {
      return await lookup();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else active--;
    }
  };
}

/** Stable owner-scoped, stored-only lookup. Never materializes dates. */
export function useTaskGoalOccurrences(taskIds: number[], concurrency = Infinity) {
  const auth = useAuthState();
  const client = useQueryClient();
  const ownerId = auth.status === 'guest' || auth.status === 'registered' ? auth.user.id : null;
  const run = useMemo(() => limitLookups(concurrency), [concurrency]);
  return useQueries({
    queries: [...new Set(taskIds)].map((taskId) => ({
      queryKey: [...goalOccurrenceQueryKeys.all, 'task', env.apiMode, env.apiUrl, ownerId, taskId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        run(async () => {
          const changed = () =>
            signal.aborted || client.getQueryData<{ id: number }>(['auth', 'me'])?.id !== ownerId;
          if (changed()) throw new Error('계정이 변경되었어요.');
          const row = await goalOccurrenceApi.forTask(taskId, signal);
          if (changed()) throw new Error('계정이 변경되었어요.');
          if (row && row.linkedTaskId !== taskId)
            throw new Error('연결된 실천 기록을 확인해 주세요.');
          return row;
        }),
      enabled: ownerId !== null,
      staleTime: 30_000,
      retry: false,
    })),
  });
}
