import { afterEach, expect, it, vi } from 'vitest';
import { fetchLiveCryptoRates } from '@/services/liveCryptoRates';

afterEach(() => vi.unstubAllGlobals());

it('fetches current per-unit crypto rates without using the chart cache', async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: { currency: 'BTC', rates: { EUR: '100000', USD: '110000', CAD: '150000', GBP: '90000' } } }) });
  vi.stubGlobal('fetch', fetcher);
  const signal = new AbortController().signal;
  expect(await fetchLiveCryptoRates(' btc ', signal)).toEqual({ EUR: 100000, USD: 110000, CAD: 150000 });
  expect(fetcher).toHaveBeenCalledWith('https://api.coinbase.com/v2/exchange-rates?currency=BTC', { signal, cache: 'no-store' });
});

it('handles provider failures without inventing a price', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }));
  await expect(fetchLiveCryptoRates('BTC')).rejects.toThrow('429');
});

it('rejects rates for a different base currency', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: { currency: 'USD', rates: { EUR: '0.9' } } }) }));
  await expect(fetchLiveCryptoRates('BTC')).rejects.toThrow('Invalid market-rate response');
});

it('excludes missing, negative and invalid currency rates', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: { currency: 'BTC', rates: { EUR: '100000', USD: '-1', CAD: null } } }) }));
  expect(await fetchLiveCryptoRates('BTC')).toEqual({ EUR: 100000 });
});
