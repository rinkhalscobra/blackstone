import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { renderHook, flush } from './renderHook';

const mock = vi.hoisted(() => ({
  user: { id: 'customer-a' } as { id: string } | null,
  profile: { id: 'customer-a', identity_verification_status: 'not_requested', identity_verification_message: null as string | null } as { id: string; identity_verification_status: string; identity_verification_message: string | null } | null,
  isLoading: false, from: vi.fn(), insert: vi.fn(), update: vi.fn(), eq: vi.fn(),
  refetch: vi.fn(), toast: vi.fn(),
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mock.user }) }));
vi.mock('@/hooks/useCustomerData', () => ({ useCustomerData: () => ({
  profile: mock.profile, balances: [{ currency: 'USD', balance: 100 }], isLoading: mock.isLoading, refetch: mock.refetch,
}) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mock.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mock.from } }));
vi.mock('@/services/cryptoApi', () => ({ getCryptoPrices: vi.fn().mockResolvedValue({ btc: { current_price: 50 } }) }));
import { WithdrawForm } from '@/components/dashboard/WithdrawForm';

const submit = () => document.querySelector<HTMLButtonElement>('button[type="submit"]')!;
const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
const submitForm = () => act(async () => {
  document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
});
function mount() {
  return renderHook(() => null, () => <LanguageProvider><MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><WithdrawForm /></MemoryRouter></LanguageProvider>);
}
function fillPersonalDetails() {
  act(() => {
    for (const [id, value] of Object.entries({ amount: '25', 'personal-full-name': 'Test Client', 'personal-phone': '+39 333 123 4567', 'personal-address': 'Via Roma 10, 00100 Roma, Italia', 'personal-tax-code': 'RSSMRA80A01H501U' })) {
      const input = document.getElementById(id)!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mock.user = { id: 'customer-a' };
  mock.profile = { id: 'customer-a', identity_verification_status: 'not_requested', identity_verification_message: null };
  mock.isLoading = false;
  mock.insert.mockResolvedValue({ error: null });
  mock.update.mockReset();
  mock.refetch.mockReset().mockResolvedValue(undefined);
  mock.from.mockImplementation((table: string) => {
    if (table === 'transaction_requests') return { insert: mock.insert };
    const query = {
      select: () => query,
      eq: (field: string, value: string) => { mock.eq(field, value); return query; },
      update: (value: object) => { mock.update(value); return query; },
      then: (resolve: (result: unknown) => void) => Promise.resolve({ data: table === 'portfolio_items' ? [{ crypto_id: 'btc', quantity: 1 }] : [], error: null }).then(resolve),
    };
    return query;
  });
});

it.each(['not_requested', 'pending', 'rejected', 'unknown'])('blocks %s identities even when a submit event bypasses the disabled button', async status => {
  mock.profile!.identity_verification_status = status;
  mount();
  await flush();
  fillPersonalDetails();
  expect(submit().disabled).toBe(true);
  await submitForm();
  expect(mock.insert).not.toHaveBeenCalled();
  expect(mock.toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Identity verification required' }));
});

it.each(['loading', 'missing', 'wrong-account', 'signed-out'])('blocks submission when profile data is %s', async state => {
  mock.profile!.identity_verification_status = 'verified';
  if (state === 'loading') mock.isLoading = true;
  if (state === 'missing') mock.profile = null;
  if (state === 'wrong-account') mock.profile!.id = 'customer-b';
  if (state === 'signed-out') mock.user = null;
  mount();
  await flush();
  fillPersonalDetails();
  expect(submit().disabled).toBe(true);
  await submitForm();
  expect(mock.insert).not.toHaveBeenCalled();
});

it('requests verification without creating a transaction and refreshes the status', async () => {
  const view = mount();
  await flush();
  mock.refetch.mockImplementation(async () => { mock.profile!.identity_verification_status = 'pending'; });
  await act(async () => button('Request identity verification').click());
  view.rerender();
  expect(mock.update).toHaveBeenCalledWith({ identity_verification_status: 'pending', identity_verification_message: null });
  expect(mock.eq).toHaveBeenCalledWith('id', 'customer-a');
  expect(mock.eq).toHaveBeenCalledWith('identity_verification_status', 'not_requested');
  expect(mock.insert).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain('Pending verification');
  expect(submit().disabled).toBe(true);
});

it('keeps withdrawals blocked if requesting verification fails', async () => {
  mock.from.mockImplementation((table: string) => {
    if (table !== 'profiles') return { select: () => ({ eq: () => Promise.resolve({ data: [] }) }) };
    const query = { update: () => query, eq: () => query, then: (resolve: (result: unknown) => void) => Promise.resolve({ error: { message: 'Permission denied' } }).then(resolve) };
    return query;
  });
  mount();
  await flush();
  await act(async () => button('Request identity verification').click());
  expect(mock.toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Unable to request verification', description: 'Permission denied' }));
  expect(mock.refetch).not.toHaveBeenCalled();
  expect(mock.insert).not.toHaveBeenCalled();
  expect(submit().disabled).toBe(true);
});

it('unlocks only after approval and locks again when approval is revoked', async () => {
  const view = mount();
  await flush();
  fillPersonalDetails();
  mock.profile!.identity_verification_status = 'verified';
  view.rerender();
  expect(submit().disabled).toBe(false);
  expect(submit().textContent).toBe('Submit Withdrawal Request');
  mock.profile!.identity_verification_status = 'pending';
  view.rerender();
  expect(submit().disabled).toBe(true);
  await submitForm();
  expect(mock.insert).not.toHaveBeenCalled();
});

it('allows a verified customer to submit a valid pending withdrawal', async () => {
  mock.profile!.identity_verification_status = 'verified';
  mount();
  await flush();
  fillPersonalDetails();
  await submitForm();
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({ customer_id: 'customer-a', type: 'withdraw', amount: 25, status: 'pending' }));
  expect(mock.refetch).toHaveBeenCalledTimes(1);
});

it('shows rejected review instructions and localizes the gate in Italian', async () => {
  localStorage.setItem('language', 'it');
  mock.profile!.identity_verification_status = 'rejected';
  mock.profile!.identity_verification_message = 'Please contact your case team.';
  mount();
  await flush();
  expect(document.body.textContent).toContain('Azione richiesta');
  expect(document.body.textContent).toContain('Please contact your case team.');
  expect(submit().textContent).toBe('Verifica dell’identità richiesta');
});

it.each(['Bank Transfer', 'Crypto Wallet', 'Wire Transfer'])('submits only the four personal details for %s', async label => {
  mock.profile!.identity_verification_status = 'verified';
  mount();
  await flush();
  fillPersonalDetails();
  act(() => [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent?.startsWith(label))!.click());
  await flush();
  act(() => {
    const input = document.getElementById(label === 'Crypto Wallet' ? 'crypto-quantity' : 'amount')!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, label === 'Crypto Wallet' ? '0.5' : '25');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const taxCode = document.getElementById('personal-tax-code')!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(taxCode, ' rssmra80a01h501u ');
    taxCode.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(document.querySelector('[aria-labelledby="personal-details-heading"]')?.querySelectorAll('input')).toHaveLength(4);
  expect(document.querySelector('[id^="bank-"]')).toBeNull();
  expect(document.querySelector('[id^="wire-"]')).toBeNull();
  await submitForm();
  expect(mock.insert).toHaveBeenCalledWith(expect.objectContaining({
    amount: 25,
    payment_details: {
      full_name: 'Test Client', phone_number: '+39 333 123 4567', address: 'Via Roma 10, 00100 Roma, Italia', codice_fiscale: 'RSSMRA80A01H501U',
    },
    ...(label === 'Crypto Wallet' ? { crypto_id: 'btc', quantity: 0.5 } : {}),
  }));
});

it.each(['personal-full-name', 'personal-phone', 'personal-address', 'personal-tax-code'])('rejects a request missing %s even if browser validation is bypassed', async fieldId => {
  mock.profile!.identity_verification_status = 'verified';
  mount();
  await flush();
  fillPersonalDetails();
  act(() => {
    const input = document.getElementById(fieldId)!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, ' ');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await submitForm();
  expect(mock.insert).not.toHaveBeenCalled();
  expect(mock.toast).toHaveBeenCalledWith(expect.objectContaining({ description: 'Complete all four personal information fields.' }));
});
