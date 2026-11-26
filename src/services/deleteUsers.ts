import { supabase } from '@/integrations/supabase/client';

export interface UserDeletionFailure {
  userId: string;
  message: string;
}

/** Reuse the authorized single-user endpoint with a bounded number of requests. */
export async function deleteUsers(
  userIds: string[],
  callerId: string,
  onProgress: (completed: number) => void = () => {},
) {
  const ids = [...new Set(userIds)];
  if (ids.includes(callerId)) throw new Error('Cannot delete yourself');
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session || session.user.id !== callerId) throw new Error('Your session has changed. Sign in again before deleting users.');

  const deletedIds: string[] = [];
  const failures: UserDeletionFailure[] = [];
  let next = 0;
  let completed = 0;
  const worker = async () => {
    while (next < ids.length) {
      const userId = ids[next++];
      try {
        const { data, error } = await supabase.functions.invoke('delete-user', {
          body: { userId },
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (error) {
          // Edge-function HTTP errors carry the server's explanation in the response.
          if (error.context instanceof Response) {
            const body = await error.context.clone().json().catch(() => null);
            if (typeof body?.error === 'string') throw new Error(body.error);
          }
          throw error;
        }
        if (data?.success !== true) throw new Error(data?.error || 'Failed to delete user');
        deletedIds.push(userId);
      } catch (error: unknown) {
        failures.push({ userId, message: error instanceof Error ? error.message : 'Failed to delete user' });
      } finally {
        onProgress(++completed);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, ids.length) }, worker));
  return { deletedIds, failures };
}
