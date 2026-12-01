import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { renderHook, flush } from './renderHook';

const mock = vi.hoisted(() => ({
  user: { id: 'staff' } as { id: string } | null,
  from: vi.fn(), update: vi.fn(), eq: vi.fn(), insert: vi.fn(),
  maybeSingle: vi.fn(), toast: vi.fn(), reviewed: vi.fn(),
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mock.user }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mock.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mock.from } }));

import { TransactionReviewDialog } from '@/components/admin/TransactionReviewDialog';

const button = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(element => element.textContent?.trim() === label)!;
const transaction = { id: 'withdrawal', customer_id: 'customer-a', type: 'withdraw' as const, amount: 25, currency: 'EUR' };

function mount(action: 'approved' | 'rejected' = 'approved') {
  renderHook(() => null, () => <LanguageProvider>
    <TransactionReviewDialog transaction={transaction} action={action} onReviewed={mock.reviewed}>
      <button>Review withdrawal</button>
    </TransactionReviewDialog>
  </LanguageProvider>);
  act(() => button('Review withdrawal').click());
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mock.user = { id: 'staff' };
  mock.maybeSingle.mockReset().mockResolvedValue({ data: { id: 'withdrawal' }, error: null });
  mock.insert.mockResolvedValue({ error: null });
  mock.from.mockImplementation((table: string) => {
    if (table === 'notifications') return { insert: mock.insert };
    if (table !== 'transaction_requests') throw new Error(`Unexpected table: ${table}`);
    const query = {
      update: (fields: object) => { mock.update(fields); return query; },
      eq: (field: string, value: string) => { mock.eq(field, value); return query; },
      select: () => query,
      maybeSingle: mock.maybeSingle,
    };
    return query;
  });
});

it('approves a pending withdrawal through staff review and notifies the client', async () => {
  mount();
  expect(mock.update).not.toHaveBeenCalled();
  await act(async () => button('Confirm approval').click());
  expect(mock.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'approved', processed_by: 'staff', review_message: expect.stringContaining('has been approved') }));
  expect(mock.eq).toHaveBeenCalledWith('id', 'withdrawal');
  expect(mock.eq).toHaveBeenCalledWith('status', 'pending');
  expect(mock.from.mock.calls.map(([table]) => table)).toEqual(['transaction_requests', 'notifications']);
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'customer-a', type: 'success' }));
  expect(mock.reviewed).toHaveBeenCalledTimes(1);
  expect(document.querySelector('[role="dialog"]')).toBeNull();
});

it('preserves the staff message when rejecting a withdrawal', async () => {
  mount('rejected');
  act(() => {
    const input = document.querySelector('textarea')!;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, 'Please correct the destination account.');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => button('Confirm rejection').click());
  expect(mock.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'rejected', review_message: 'Please correct the destination account.' }));
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({ message: 'Please correct the destination account.', type: 'error' }));
});

it('keeps the review open if the backend rejects the update', async () => {
  mock.maybeSingle.mockResolvedValue({ data: null, error: { message: 'Permission denied' } });
  mount();
  await act(async () => button('Confirm approval').click());
  expect(mock.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive', description: 'Permission denied' }));
  expect(mock.insert).not.toHaveBeenCalled();
  expect(mock.reviewed).not.toHaveBeenCalled();
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
});

it('does not send a notification for a request that another reviewer already processed', async () => {
  mock.maybeSingle.mockResolvedValue({ data: null, error: null });
  mount();
  await act(async () => button('Confirm approval').click());
  expect(mock.insert).not.toHaveBeenCalled();
  expect(mock.reviewed).not.toHaveBeenCalled();
  expect(mock.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive', description: 'This request has already been reviewed.' }));
});

it('retains the notification fallback when review_message is unavailable', async () => {
  mock.maybeSingle.mockResolvedValueOnce({ data: null, error: { code: 'PGRST204', message: 'review_message does not exist' } });
  mount();
  await act(async () => button('Confirm approval').click());
  expect(mock.update).toHaveBeenCalledTimes(2);
  expect(mock.update.mock.calls[1][0]).not.toHaveProperty('review_message');
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('has been approved') }));
  expect(mock.reviewed).toHaveBeenCalledTimes(1);
});

it('does not submit a decision without an authenticated staff user', async () => {
  mock.user = null;
  mount();
  await act(async () => button('Confirm approval').click());
  await flush();
  expect(mock.from).not.toHaveBeenCalled();
  expect(mock.reviewed).not.toHaveBeenCalled();
});
