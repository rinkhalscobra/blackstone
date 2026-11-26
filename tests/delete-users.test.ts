import { beforeEach, describe, expect, it, vi } from 'vitest';

const mock = vi.hoisted(() => ({ getSession: vi.fn(), invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: mock.getSession }, functions: { invoke: mock.invoke } } }));
import { deleteUsers } from '@/services/deleteUsers';

beforeEach(() => {
  vi.clearAllMocks();
  mock.getSession.mockResolvedValue({ data: { session: { user: { id: 'admin' }, access_token: 'test-session' } }, error: null });
  mock.invoke.mockResolvedValue({ data: { success: true }, error: null });
});

describe('bulk user deletion', () => {
  it('deletes only the unique selected IDs using the authenticated endpoint and reports progress', async () => {
    const progress = vi.fn();
    const result = await deleteUsers(['a', 'b', 'a'], 'admin', progress);
    expect(result).toEqual({ deletedIds: ['a', 'b'], failures: [] });
    expect(mock.invoke.mock.calls).toEqual(['a', 'b'].map(userId => ['delete-user', {
      body: { userId }, headers: { Authorization: 'Bearer test-session' },
    }]));
    expect(progress.mock.calls).toEqual([[1], [2]]);
  });

  it('keeps other deletions running after HTTP and application failures', async () => {
    mock.invoke.mockImplementation(async (_name, { body }) => {
      if (body.userId === 'denied') return { data: null, error: { context: new Response(JSON.stringify({ error: 'Not allowed to delete users' }), { status: 403 }) } };
      if (body.userId === 'failed') return { data: { error: 'User is protected' }, error: null };
      return { data: { success: true }, error: null };
    });
    const result = await deleteUsers(['denied', 'ok', 'failed', 'also-ok'], 'admin');
    expect(result.deletedIds.sort()).toEqual(['also-ok', 'ok']);
    expect(result.failures).toEqual(expect.arrayContaining([
      { userId: 'denied', message: 'Not allowed to delete users' },
      { userId: 'failed', message: 'User is protected' },
    ]));
  });

  it('limits concurrent requests to three', async () => {
    const pending: Array<() => void> = [];
    let active = 0;
    let maximum = 0;
    mock.invoke.mockImplementation(() => new Promise(resolve => {
      maximum = Math.max(maximum, ++active);
      pending.push(() => { active--; resolve({ data: { success: true }, error: null }); });
    }));
    const result = deleteUsers(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 'admin');
    await vi.waitFor(() => expect(mock.invoke).toHaveBeenCalledTimes(3));
    while (pending.length) {
      pending.splice(0).forEach(resolve => resolve());
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    expect((await result).deletedIds).toHaveLength(7);
    expect(maximum).toBe(3);
  });

  it('rejects self-deletion before making any requests', async () => {
    await expect(deleteUsers(['a', 'admin'], 'admin')).rejects.toThrow('Cannot delete yourself');
    expect(mock.invoke).not.toHaveBeenCalled();
  });

  it.each([null, { user: { id: 'another-admin' } }])('rejects an absent or changed session', async session => {
    mock.getSession.mockResolvedValue({ data: { session }, error: null });
    await expect(deleteUsers(['a'], 'admin')).rejects.toThrow('Your session has changed');
    expect(mock.invoke).not.toHaveBeenCalled();
  });
});
