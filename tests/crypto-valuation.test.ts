import { expect, it } from 'vitest';
import { cryptoValueInFiat, totalCryptoValueInFiat } from '@/lib/cryptoValuation';
import type { CryptoBalance } from '@/lib/cryptoBalances';

const btc: CryptoBalance = { id: 'btc', crypto_id: 'btc', crypto_symbol: 'BTC', crypto_name: 'Bitcoin', quantity: 15, purchase_price: 1 };
const rates = {
  BTC: { EUR: 100_000, USD: 110_000, CAD: 150_000 },
  ETH: { EUR: 3_000, USD: 3_300, CAD: 4_500 },
  USDT: { EUR: 0.9, USD: 1, CAD: 1.35 },
};

it('values 15 BTC using the current EUR rate and recalculates when the quantity changes', () => {
  expect(cryptoValueInFiat(btc, 'EUR', rates)).toBe(1_500_000);
  expect(cryptoValueInFiat({ ...btc, quantity: 16 }, 'EUR', rates)).toBe(1_600_000);
  expect(cryptoValueInFiat(btc, 'EUR', { BTC: { EUR: 105_000 } })).toBe(1_575_000);
});

it('sums the current value of all assets independently in each fiat currency', () => {
  const balances = [btc,
    { ...btc, id: 'eth', crypto_symbol: 'ETH', quantity: 2 },
    { ...btc, id: 'usdt', crypto_symbol: 'USDT', quantity: 560 },
  ];
  expect(totalCryptoValueInFiat(balances, 'EUR', rates)).toBe(1_506_504);
  expect(totalCryptoValueInFiat(balances, 'USD', rates)).toBe(1_657_160);
  expect(totalCryptoValueInFiat(balances, 'CAD', rates)).toBe(2_259_756);
});

it('uses market prices for stablecoins too and combines multiple lots of the same asset', () => {
  expect(cryptoValueInFiat({ ...btc, crypto_symbol: 'USDT', quantity: 100 }, 'EUR', rates)).toBe(90);
  expect(totalCryptoValueInFiat([btc, { ...btc, id: 'lot-2', crypto_symbol: ' btc ', quantity: 1 }], 'EUR', rates)).toBe(1_600_000);
});

it('never shows a partial portfolio total as the complete fiat value', () => {
  const missing = { ...btc, id: 'other', crypto_symbol: 'UNKNOWN', quantity: 1 };
  expect(totalCryptoValueInFiat([btc, missing], 'EUR', rates)).toBeNull();
  expect(totalCryptoValueInFiat([btc], 'CAD', { BTC: { EUR: 100_000 } })).toBeNull();
});

it('values empty and zero holdings at zero without needing market rates', () => {
  expect(totalCryptoValueInFiat([], 'EUR', {})).toBe(0);
  expect(totalCryptoValueInFiat([{ ...btc, quantity: 0 }], 'EUR', {})).toBe(0);
});

it('rejects invalid quantities, rates and overflowing totals', () => {
  expect(cryptoValueInFiat({ ...btc, quantity: -1 }, 'EUR', rates)).toBeNull();
  expect(cryptoValueInFiat({ ...btc, quantity: NaN }, 'EUR', rates)).toBeNull();
  expect(cryptoValueInFiat(btc, 'EUR', { BTC: { EUR: 0 } })).toBeNull();
  expect(cryptoValueInFiat(btc, 'EUR', { BTC: { EUR: Infinity } })).toBeNull();
  expect(cryptoValueInFiat({ ...btc, quantity: Number.MAX_VALUE }, 'EUR', rates)).toBeNull();
});
