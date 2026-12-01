import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { renderHook, flush } from './renderHook';

const mock = vi.hoisted(() => ({
  user: { id: 'client-a' } as { id: string } | null,
  from: vi.fn(), channel: vi.fn(), removeChannel: vi.fn(), insert: vi.fn(), update: vi.fn(), eq: vi.fn(),
  toast: vi.fn(), rows: [] as Record<string, unknown>[], failure: null as { message: string } | null,
  listeners: {} as Record<string, (payload: { new: Record<string, unknown> }) => void>,
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mock.user }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mock.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: mock }));
vi.mock('@/components/dashboard/DashboardLayout', () => ({ DashboardLayout: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/components/chat/ChatWindow', () => ({ ChatWindow: ({ conversationId, recipientId }: { conversationId: string; recipientId: string | null }) => <div data-conversation={conversationId} data-support={recipientId === null}>Composer</div> }));

import { useMessages } from '@/hooks/useMessages';
import MessagesPage from '@/pages/dashboard/messages';

const message = (extra = {}) => ({ id: 'message-a', conversation_id: 'client-a', sender_id: 'client-a', recipient_id: null, content: 'Please help', is_read: false, created_at: '2026-12-01T10:00:00Z', attachment_url: null, attachment_name: null, attachment_type: null, ...extra });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mock.user = { id: 'client-a' };
  mock.rows = [];
  mock.failure = null;
  mock.listeners = {};
  mock.from.mockImplementation(() => {
    let payload: Record<string, unknown> | null = null;
    const query = {
      select: () => query, order: () => query,
      eq: (field: string, value: string) => { mock.eq(field, value); return query; },
      insert: (value: Record<string, unknown>) => { payload = value; mock.insert(value); return query; },
      update: (value: object) => { mock.update(value); return query; },
      single: () => Promise.resolve({ data: mock.failure ? null : message(payload ?? {}), error: mock.failure }),
      then: (resolve: (value: unknown) => void) => Promise.resolve({ data: mock.rows, error: null }).then(resolve),
    };
    return query;
  });
  mock.channel.mockImplementation(() => {
    const channel = {
      on: (_: string, filter: { event: string }, callback: typeof mock.listeners[string]) => { mock.listeners[filter.event] = callback; return channel; },
      subscribe: () => channel,
    };
    return channel;
  });
});

it('shows a support composer without needing an assigned agent or previous staff message', () => {
  renderHook(() => null, () => <LanguageProvider><MessagesPage /></LanguageProvider>);
  expect(document.querySelector('[data-support="true"]')?.getAttribute('data-conversation')).toBe('client-a');
  expect(document.body.textContent).toContain('Messages to support');
  expect(mock.from).not.toHaveBeenCalled();
});

it('sends an unassigned client message to support and immediately displays the saved message', async () => {
  const view = renderHook(() => useMessages('client-a', null));
  await flush();
  await act(async () => { await view.current.sendMessage('  Please help  '); });
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({ conversation_id: 'client-a', sender_id: 'client-a', recipient_id: null, content: 'Please help' }));
  expect(view.current.messages).toHaveLength(1);
  act(() => mock.listeners.INSERT({ new: message() }));
  expect(view.current.messages).toHaveLength(1);
});

it('lets a client mark staff replies as read without marking their own support requests', async () => {
  renderHook(() => useMessages('client-a', null));
  await flush();
  expect(mock.eq).toHaveBeenCalledWith('recipient_id', 'client-a');
  mock.update.mockClear();
  act(() => mock.listeners.INSERT({ new: message() }));
  expect(mock.update).not.toHaveBeenCalled();
  act(() => mock.listeners.INSERT({ new: message({ id: 'reply', sender_id: 'admin-a', recipient_id: 'client-a' }) }));
  expect(mock.update).toHaveBeenCalledWith({ is_read: true });
});

it('marks shared client requests as read for staff and sends replies to the client', async () => {
  mock.user = { id: 'admin-a' };
  const view = renderHook(() => useMessages('client-a', 'client-a'));
  await flush();
  expect(mock.eq).toHaveBeenCalledWith('sender_id', 'client-a');
  mock.update.mockClear();
  act(() => mock.listeners.INSERT({ new: message() }));
  expect(mock.update).toHaveBeenCalledWith({ is_read: true });
  await act(async () => { await view.current.sendMessage('We can help.'); });
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({ sender_id: 'admin-a', recipient_id: 'client-a', conversation_id: 'client-a' }));
});

it('updates read receipts in an open conversation', async () => {
  mock.rows = [message()];
  const view = renderHook(() => useMessages('client-a', null));
  await flush();
  act(() => mock.listeners.UPDATE({ new: message({ is_read: true }) }));
  expect(view.current.messages[0].is_read).toBe(true);
});

it('rejects sending to someone else’s conversation without a valid recipient', async () => {
  const view = renderHook(() => useMessages('client-b', null));
  await flush();
  await expect(view.current.sendMessage('Wrong conversation')).rejects.toThrow('valid support conversation');
  expect(mock.insert).not.toHaveBeenCalled();
});

it('retains failed sends as errors instead of displaying them as delivered', async () => {
  mock.failure = { message: 'Permission denied' };
  const view = renderHook(() => useMessages('client-a', null));
  await flush();
  await expect(view.current.sendMessage('Please help')).rejects.toEqual(mock.failure);
  expect(view.current.messages).toEqual([]);
});

it('preserves attachments when sending a support request', async () => {
  const view = renderHook(() => useMessages('client-a', null));
  await flush();
  await act(async () => { await view.current.sendMessage('Evidence', [{ url: 'client-a/file.pdf', name: 'file.pdf', type: 'application/pdf' }]); });
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({ recipient_id: null, attachment_url: 'client-a/file.pdf' }));
});
