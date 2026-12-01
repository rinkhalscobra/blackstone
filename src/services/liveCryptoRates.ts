import { BALANCE_CURRENCIES, type BalanceCurrency } from '@/lib/balances';

export type CryptoFiatRates = Partial<Record<BalanceCurrency, number>>;
export const LIVE_CRYPTO_REFRESH_MS = 15_000;

export async function fetchLiveCryptoRates(symbol: string, signal?: AbortSignal): Promise<CryptoFiatRates> {
  const normalized = symbol.trim().toUpperCase();
  if (!/^[A-Z0-9]{2,12}$/.test(normalized)) throw new Error('Invalid crypto symbol.');
  const url = new URL('https://api.coinbase.com/v2/exchange-rates');
  url.searchParams.set('currency', normalized);
  // This public endpoint returns fiat rates for one unit of the crypto asset.
  // Bypass the separate chart/ticker caches so valuations can refresh promptly.
  const response = await fetch(url.toString(), { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`Market rates unavailable (${response.status}).`);
  const payload = await response.json();
  if (payload?.data?.currency !== normalized || !payload.data.rates || typeof payload.data.rates !== 'object') {
    throw new Error('Invalid market-rate response.');
  }
  const rates: CryptoFiatRates = {};
  for (const currency of BALANCE_CURRENCIES) {
    const raw = payload.data.rates[currency];
    const rate = typeof raw === 'string' || typeof raw === 'number' ? Number(raw) : NaN;
    if (Number.isFinite(rate) && rate > 0) rates[currency] = rate;
  }
  if (!Object.keys(rates).length) throw new Error('No fiat market rates are available.');
  return rates;
}
