import type { BalanceCurrency } from '@/lib/balances';
import type { CryptoBalance } from '@/lib/cryptoBalances';
import type { CryptoFiatRates } from '@/services/liveCryptoRates';

export type CryptoRatesBySymbol = Record<string, CryptoFiatRates | undefined>;

export const cryptoRateSymbol = (balance: CryptoBalance) => balance.crypto_symbol.trim().toUpperCase();

export function cryptoValueInFiat(balance: CryptoBalance, currency: BalanceCurrency, rates: CryptoRatesBySymbol): number | null {
  const quantity = Number(balance.quantity);
  if (!Number.isFinite(quantity) || quantity < 0) return null;
  if (quantity === 0) return 0;
  const rate = rates[cryptoRateSymbol(balance)]?.[currency];
  if (rate === undefined || !Number.isFinite(rate) || rate <= 0) return null;
  const value = quantity * rate;
  return Number.isFinite(value) ? value : null;
}

export function totalCryptoValueInFiat(balances: CryptoBalance[], currency: BalanceCurrency, rates: CryptoRatesBySymbol): number | null {
  let total = 0;
  for (const balance of balances) {
    const value = cryptoValueInFiat(balance, currency, rates);
    // A partial portfolio total would understate the customer's holdings.
    if (value === null) return null;
    total += value;
  }
  return Number.isFinite(total) ? total : null;
}
