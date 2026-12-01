import { useQueries } from '@tanstack/react-query';
import { BALANCE_CURRENCIES, type BalanceCurrency } from '@/lib/balances';
import type { CryptoBalance } from '@/lib/cryptoBalances';
import { cryptoRateSymbol, totalCryptoValueInFiat, type CryptoRatesBySymbol } from '@/lib/cryptoValuation';
import { fetchLiveCryptoRates, LIVE_CRYPTO_REFRESH_MS } from '@/services/liveCryptoRates';

export function useCryptoValuation(balances: CryptoBalance[]) {
  const symbols = [...new Set(balances.filter(balance => Number(balance.quantity) > 0).map(cryptoRateSymbol))].sort();
  const queries = useQueries({
    queries: symbols.map(symbol => ({
      queryKey: ['live-crypto-fiat-rates', symbol],
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchLiveCryptoRates(symbol, signal),
      staleTime: 10_000,
      gcTime: 60_000,
      refetchInterval: LIVE_CRYPTO_REFRESH_MS,
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: 'always' as const,
      refetchOnReconnect: 'always' as const,
      retry: 1,
    })),
  });
  const rates: CryptoRatesBySymbol = Object.fromEntries(symbols.map((symbol, index) => [symbol, queries[index].data]));
  const totals = Object.fromEntries(BALANCE_CURRENCIES.map(currency => [currency, totalCryptoValueInFiat(balances, currency, rates)])) as Record<BalanceCurrency, number | null>;
  const timestamps = queries.filter(query => query.data).map(query => query.dataUpdatedAt);
  return {
    rates,
    totals,
    isLoading: queries.some(query => query.isPending && query.fetchStatus !== 'paused'),
    isFetching: queries.some(query => query.isFetching),
    hasUnavailableRates: BALANCE_CURRENCIES.some(currency => totals[currency] === null),
    isUsingLastRates: queries.some(query => !!query.data && (query.isError || query.fetchStatus === 'paused')),
    updatedAt: timestamps.length ? Math.min(...timestamps) : null,
    refresh: () => Promise.all(queries.map(query => query.refetch())),
  };
}
