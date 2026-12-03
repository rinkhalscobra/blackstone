import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { renderHook, flush } from './renderHook';

const mock = vi.hoisted(() => ({
  getSession: vi.fn(), signOut: vi.fn(),
  listener: undefined as ((event: string, session: unknown) => void) | undefined,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: mock.getSession,
      onAuthStateChange: (listener: typeof mock.listener) => {
        mock.listener = listener;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      signOut: mock.signOut,
    },
  },
}));
vi.mock('@/pages/Index', () => ({ default: () => <main>Public home</main> }));
vi.mock('@/pages/Admin', async () => {
  const { useAuth } = await import('@/hooks/useAuth');
  return {
    default: function Admin() {
      const { user, signOut } = useAuth();
      // Reproduce the page's early return that used to unmount its redirect.
      return user ? <button onClick={signOut}>Log out</button> : null;
    },
  };
});

import App from '@/App';

const session = { user: { id: 'admin-a', email: 'admin@example.test' } };
const logoutButton = () => [...document.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'Log out');

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mock.listener = undefined;
  mock.getSession.mockResolvedValue({ data: { session } });
  mock.signOut.mockImplementation(async () => {
    mock.listener?.('SIGNED_OUT', null);
    return { error: null };
  });
  window.history.replaceState(null, '', '/admin?tab=ip-whitelist');
});

it('redirects home after logout from the admin IP whitelist tab', async () => {
  renderHook(() => null, () => <App />);
  await flush();
  await flush();
  expect(logoutButton()).toBeDefined();
  await act(async () => { logoutButton()!.click(); });
  await flush();
  expect(mock.signOut).toHaveBeenCalledOnce();
  expect(window.location.pathname + window.location.search).toBe('/');
  expect(document.querySelector('main')?.textContent).toBe('Public home');
});

it('redirects home if the session ends in another tab', async () => {
  renderHook(() => null, () => <App />);
  await flush();
  await flush();
  act(() => mock.listener?.('SIGNED_OUT', null));
  await flush();
  expect(window.location.pathname + window.location.search).toBe('/');
  expect(document.querySelector('main')?.textContent).toBe('Public home');
});

it.each(['/admin?tab=ip-whitelist', '/group-admin', '/supervisor', '/agent', '/customer/client-a', '/dashboard', '/dashboard/messages'])(
  'redirects a signed-out visit to %s home', async path => {
    mock.getSession.mockResolvedValue({ data: { session: null } });
    window.history.replaceState(null, '', path);
    renderHook(() => null, () => <App />);
    await flush();
    await flush();
    expect(window.location.pathname + window.location.search).toBe('/');
    expect(document.querySelector('main')?.textContent).toBe('Public home');
  },
);

it('waits for the initial session before redirecting a protected deep link', async () => {
  let finish: (value: unknown) => void;
  mock.getSession.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  renderHook(() => null, () => <App />);
  await flush();
  expect(window.location.pathname + window.location.search).toBe('/admin?tab=ip-whitelist');
  expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  await act(async () => { finish({ data: { session } }); });
  await flush();
  expect(window.location.pathname + window.location.search).toBe('/admin?tab=ip-whitelist');
  expect(logoutButton()).toBeDefined();
});
