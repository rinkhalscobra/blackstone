import { act, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, flush } from './renderHook';
import type { IdentityVerificationFields } from '@/lib/identityVerification';

const mock = vi.hoisted(() => ({
  profile: null as IdentityVerificationFields | null,
  rpc: vi.fn(), from: vi.fn(), toast: vi.fn(), updated: vi.fn(),
}));
vi.mock('@/hooks/useCustomerData', () => ({ useCustomerData: () => ({ profile: mock.profile }) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'staff' } }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mock.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mock.rpc, from: mock.from } }));

import { LanguageProvider } from '@/contexts/LanguageContext';
import { IdentityVerificationBanner } from '@/components/dashboard/IdentityVerificationBanner';
import { IdentityVerificationControl } from '@/components/admin/IdentityVerificationControl';
import { TransactionReviewDialog } from '@/components/admin/TransactionReviewDialog';

const button = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(element => element.textContent === label)!;
const mount = (content: () => ReactNode) => renderHook(() => null, () => <LanguageProvider><MemoryRouter>{content()}</MemoryRouter></LanguageProvider>);

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mock.profile = null;
  mock.rpc.mockResolvedValue({ error: null });
  mock.updated.mockResolvedValue(undefined);
});

describe('client identity verification banner', () => {
  it('appears only after a review starts and updates when the CRM profile changes', () => {
    const result = mount(() => <IdentityVerificationBanner />);
    expect(document.querySelector('[role="status"]')).toBeNull();
    mock.profile = { identity_verification_status: 'pending', identity_verification_requested_at: '2026-11-26T12:00:00Z' };
    result.rerender();
    expect(document.body.textContent).toContain('Pending verification');
    expect(document.querySelector('a')?.getAttribute('href')).toBe('/dashboard/messages');
    mock.profile = { identity_verification_status: 'verified', identity_verification_message: 'Review complete.' };
    result.rerender();
    expect(document.body.textContent).toContain('Identity verified');
    expect(document.body.textContent).toContain('Review complete.');
    expect(document.body.textContent).toContain('separate payment review');
    expect(document.querySelector('a')).toBeNull();
  });

  it('shows correction instructions in Italian without interpreting client text as HTML', () => {
    localStorage.setItem('language', 'it');
    mock.profile = { identity_verification_status: 'rejected', identity_verification_message: '<script>correction</script>' };
    mount(() => <IdentityVerificationBanner />);
    expect(document.body.textContent).toContain('Verifica dell’identità digitale');
    expect(document.body.textContent).toContain('Azione richiesta');
    expect(document.body.textContent).toContain('<script>correction</script>');
    expect(document.querySelector('script')).toBeNull();
  });
});

describe('CRM identity verification decisions', () => {
  const control = () => <IdentityVerificationControl customerId="customer-a" profile={mock.profile || {}} onUpdated={mock.updated} />;

  it('confirms verification through the scoped RPC with the expected current status', async () => {
    mock.profile = { identity_verification_status: 'pending' };
    mount(control);
    act(() => button('Verify identity').click());
    expect(mock.rpc).not.toHaveBeenCalled();
    await act(async () => button('Confirm update').click());
    expect(mock.rpc).toHaveBeenCalledWith('review_identity_verification', {
      p_customer_id: 'customer-a', p_status: 'verified', p_expected_status: 'pending', p_message: undefined,
    });
    expect(mock.updated).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('requires a correction message and preserves the dialog on permission or stale-state errors', async () => {
    mock.profile = { identity_verification_status: 'pending' };
    mount(control);
    act(() => button('Request corrections').click());
    await act(async () => button('Confirm update').click());
    expect(mock.rpc).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Enter the corrections');
    act(() => {
      const input = document.querySelector('textarea')!;
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, 'Please correct your legal name.');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    mock.rpc.mockResolvedValue({ error: { message: 'Verification has changed. Refresh this customer.' } });
    await act(async () => button('Confirm update').click());
    expect(mock.rpc.mock.calls[0][1]).toMatchObject({ p_status: 'rejected', p_message: 'Please correct your legal name.' });
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Verification has changed');
    expect(mock.updated).not.toHaveBeenCalled();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('reopens a reviewed identity without exposing an approval shortcut', async () => {
    mock.profile = { identity_verification_status: 'rejected' };
    mount(control);
    expect(button('Verify identity')).toBeUndefined();
    act(() => button('Reopen verification').click());
    await act(async () => button('Confirm update').click());
    expect(mock.rpc.mock.calls[0][1]).toMatchObject({ p_status: 'pending', p_expected_status: 'rejected' });
  });
});

describe('withdrawal approval guard', () => {
  it('does not submit an approval when the client is still awaiting identity verification', async () => {
    const update = vi.fn();
    mock.from.mockImplementation(() => {
      const query = { select: () => query, eq: () => query, update, single: async () => ({ data: { identity_verification_status: 'pending' }, error: null }) };
      return query;
    });
    mount(() => <TransactionReviewDialog transaction={{ id: 'withdrawal', customer_id: 'customer-a', type: 'withdraw', amount: 25, currency: 'EUR' }} action="approved"><button>Review withdrawal</button></TransactionReviewDialog>);
    act(() => button('Review withdrawal').click());
    await act(async () => button('Confirm approval').click());
    await flush();
    expect(update).not.toHaveBeenCalled();
    expect(mock.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive', description: expect.stringContaining('Verify this client') }));
  });
});
