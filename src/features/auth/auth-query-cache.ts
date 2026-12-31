import type { QueryClient } from '@tanstack/react-query';

import { getSession, isCurrentSession, matchesOwner } from '@/services/api/auth-session';
import type { AuthenticatedUserResponse } from '@/types';

export async function replaceUserQueryCache(
  queryClient: QueryClient,
  user: AuthenticatedUserResponse,
) {
  const session = getSession();
  if (session.owner && !matchesOwner(session, user)) return;
  await queryClient.cancelQueries();
  if (!isCurrentSession(session)) return;
  queryClient.getMutationCache().clear();
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== 'auth',
  });
  queryClient.setQueryData(['auth', 'me'], user);
}
