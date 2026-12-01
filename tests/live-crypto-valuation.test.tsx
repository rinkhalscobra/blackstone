import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider, focusManager, onlineManager } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { useCryptoValuation } from '@/hooks/useCryptoValuation';
import { LIVE_CRYPTO_REFRESH_MS } from '@/services/liveCryptoRates';
import { renderHook, flush } from './renderHook';
import type { CryptoBalance } from '@/lib/cryptoBalances';

const mock = vi.hoisted(() => ({ fetchRates: vi.fn() }));
vi.mock('@/services/liveCryptoRates', async importOriginal => ({ ...await importOriginal<typeof import('@/services/liveCryptoRates')>(), fetchLiveCryptoRates: mock.fetchRates }));
const btc: CryptoBalance = { id: 'holding', crypto_id: 'btc', crypto_symbol: 'BTC', crypto_name: 'Bitcoin', quantity: 15 };
const clients: QueryClient[] = [];
function client() {
  const result = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(result);
  return result;
}
beforeEach(() => {
  localStorage.clear();
  mock.fetchRates.mockReset().mockResolvedValue({ EUR: 100_000, USD: 110_000, CAD: 150_000 });
  focusManager.setFocused(true);
});
afterEach(() => { clients.splice(0).forEach(queryClient => queryClient.clear()); focusManager.setFocused(undefined); onlineManager.setOnline(true); vi.useRealTimers(); });

it('shows live crypto equivalents in the balance card and uses the selected display currency', async () => {
  const queryClient = client();
  renderHook(() => null, () => <QueryClientProvider client={queryClient}><LanguageProvider><MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <BalanceCard cryptoBalances={[btc]} displayCurrency="EUR" />
  </MemoryRouter></LanguageProvider></QueryClientProvider>);
  await flush();
  expect(document.querySelector('[data-fiat-currency="EUR"] [data-fiat-value]')?.textContent).toBe('€1,500,000.00');
  expect(document.querySelector('[data-fiat-currency="USD"] [data-fiat-value]')?.textContent).toBe('$1,650,000.00');
  expect(document.querySelector('[data-crypto-fiat-value]')?.textContent).toBe('≈ €1,500,000.00');
  expect(document.body.textContent).toContain('Rates refresh every 15 seconds.');
});

it('updates the 15 BTC fiat value automatically after the next market refresh', async () => {
  vi.useFakeTimers();
  const queryClient = client();
  const view = renderHook(() => useCryptoValuation([btc]), children => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(view.current.totals.EUR).toBe(1_500_000);
  mock.fetchRates.mockResolvedValue({ EUR: 105_000, USD: 115_500, CAD: 157_500 });
  await act(async () => { await vi.advanceTimersByTimeAsync(LIVE_CRYPTO_REFRESH_MS + 1); });
  expect(view.current.totals.EUR).toBe(1_575_000);
  expect(mock.fetchRates).toHaveBeenCalledTimes(2);
});

it('recalculates immediately when staff change the crypto quantity without refetching unchanged rates', async () => {
  const queryClient = client();
  let holdings = [btc];
  const view = renderHook(() => useCryptoValuation(holdings), children => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  await flush();
  holdings = [{ ...btc, quantity: 16 }];
  view.rerender();
  expect(view.current.totals.EUR).toBe(1_600_000);
  expect(mock.fetchRates).toHaveBeenCalledTimes(1);
});

it('deduplicates rates for repeated asset lots and multiple balance-card consumers', async () => {
  const queryClient = client();
  const holdings = [btc, { ...btc, id: 'second-lot', quantity: 1 }];
  const view = renderHook(() => [useCryptoValuation(holdings), useCryptoValuation(holdings)], children => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  await flush();
  expect(view.current[0].totals.EUR).toBe(1_600_000);
  expect(mock.fetchRates).toHaveBeenCalledTimes(1);
});

it('retains the last estimate with an explicit stale indication when refreshing fails', async () => {
  const queryClient = client();
  const view = renderHook(() => useCryptoValuation([btc]), children => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  await flush();
  mock.fetchRates.mockRejectedValue(new Error('Offline'));
  await act(async () => { await queryClient.invalidateQueries({ queryKey: ['live-crypto-fiat-rates'] }); });
  await flush();
  expect(view.current.totals.EUR).toBe(1_500_000);
  expect(view.current.isUsingLastRates).toBe(true);
});

it('returns unavailable instead of zero or a partial total when an asset price cannot be fetched', async () => {
  mock.fetchRates.mockImplementation(async (symbol: string) => {
    if (symbol === 'UNKNOWN') throw new Error('Unsupported asset');
    return { EUR: 100_000, USD: 110_000, CAD: 150_000 };
  });
  const queryClient = client();
  const view = renderHook(() => useCryptoValuation([btc, { ...btc, id: 'missing', crypto_symbol: 'UNKNOWN', quantity: 1 }]), children => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 1200)); });
  await flush();
  expect(view.current.totals.EUR).toBeNull();
  expect(view.current.hasUnavailableRates).toBe(true);
});

it('does not request rates when there are no crypto holdings', async () => {
  const queryClient = client();
  const view = renderHook(() => useCryptoValuation([]), children => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  await flush();
  expect(view.current.totals).toEqual({ EUR: 0, USD: 0, CAD: 0 });
  expect(mock.fetchRates).not.toHaveBeenCalled();
});

it('marks cached estimates as stale when the connection is offline', async () => {
  const queryClient = client();
  const view = renderHook(() => useCryptoValuation([btc]), children => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
  await flush();
  await act(async () => {
    onlineManager.setOnline(false);
    void queryClient.invalidateQueries({ queryKey: ['live-crypto-fiat-rates'] });
  });
  await flush();
  expect(view.current.totals.EUR).toBe(1_500_000);
  expect(view.current.isUsingLastRates).toBe(true);
});
