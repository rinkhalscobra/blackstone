import { Wallet, ArrowUpRight, ArrowDownRight, Coins, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency } from '@/lib/utils';
import { BALANCE_CURRENCIES, normalizeBalanceCurrency } from '@/lib/balances';
import { CurrencyIcon } from '@/components/dashboard/CurrencyIcon';
import { formatCryptoQuantity, type CryptoBalance, type CryptoBalanceAdjustment } from '@/lib/cryptoBalances';
import { useCryptoValuation } from '@/hooks/useCryptoValuation';
import { useCryptoValuationContent } from '@/i18n/cryptoValuation';
import { cryptoValueInFiat } from '@/lib/cryptoValuation';
import { Skeleton } from '@/components/ui/skeleton';

interface BalanceCardProps {
  displayCurrency?: string;
  cryptoBalances?: CryptoBalance[];
  cryptoBalanceAdjustments?: CryptoBalanceAdjustment[];
}

export const BalanceCard = ({ displayCurrency = 'EUR', cryptoBalances = [], cryptoBalanceAdjustments = [] }: BalanceCardProps) => {
  const { language, t } = useLanguage();
  const p = useCryptoValuationContent();
  const valuation = useCryptoValuation(cryptoBalances);
  const currencyForEstimate = normalizeBalanceCurrency(displayCurrency);

  return (
    <Card className="h-full border-primary/20" data-primary-balances="crypto">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <CardTitle className="text-lg font-semibold text-foreground">
          {t('balance.cryptoBalances')}
        </CardTitle>
        <Coins className="h-5 w-5 text-primary" />
      </CardHeader>
      <CardContent className="space-y-5">
        {cryptoBalances.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {cryptoBalances.map((balance) => {
              const latestDescription = cryptoBalanceAdjustments.find(
                (adjustment) => adjustment.crypto_id.toLowerCase() === balance.crypto_id.toLowerCase(),
              )?.reason;
              const estimatedValue = cryptoValueInFiat(balance, currencyForEstimate, valuation.rates);

              return (
                <div key={balance.id} className="min-w-0 rounded-xl border border-primary/15 bg-accent/40 p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between gap-3 text-sm font-medium">
                    <span className="min-w-0 break-words">{balance.crypto_name}</span>
                    <span className="shrink-0 rounded-md bg-background px-2 py-1 text-xs font-semibold text-primary">{balance.crypto_symbol.toUpperCase()}</span>
                  </div>
                  <p className="break-words text-2xl font-semibold tracking-tight text-primary tabular-nums sm:text-3xl">
                    {formatCryptoQuantity(Number(balance.quantity), balance.crypto_symbol, language)}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground" data-crypto-fiat-value={balance.id}>
                    {estimatedValue !== null ? `≈ ${formatCurrency(estimatedValue, currencyForEstimate, language)}` : valuation.isLoading ? p('loading') : p('unavailableValue')}
                  </p>
                  {latestDescription && (
                    <p className="mt-4 break-words border-t border-border/70 pt-3 text-sm leading-relaxed text-muted-foreground">
                      {latestDescription}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 px-5 py-8 text-center">
            <Coins className="mx-auto mb-3 h-7 w-7 text-primary" aria-hidden="true" />
            <p className="font-medium">{t('balance.noCryptoBalances')}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t('balance.cryptoBalancesHint')}</p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button asChild size="sm" className="flex-1">
            <Link to="/dashboard/deposit">
              <ArrowDownRight className="mr-2 h-4 w-4" />
              {t('balance.deposit')}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="flex-1">
            <Link to="/dashboard/withdraw">
              <ArrowUpRight className="mr-2 h-4 w-4" />
              {t('balance.withdraw')}
            </Link>
          </Button>
        </div>
        <section className="border-t border-border pt-4" aria-label={p('title')} data-fiat-balances data-fiat-equivalents>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 py-1 text-sm font-medium text-foreground"><Wallet className="h-4 w-4" aria-hidden="true" />{p('title')}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{p('description')}</p>
            </div>
            <Button type="button" size="icon" variant="ghost" aria-label={p('refresh')} disabled={valuation.isFetching || !cryptoBalances.some(balance => Number(balance.quantity) > 0)} onClick={() => { void valuation.refresh(); }}>
              <RefreshCw className={`h-4 w-4 ${valuation.isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
            </Button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {BALANCE_CURRENCIES.map((currency) => (
              <div key={currency} className="min-w-0 rounded-lg border border-border bg-background p-3" data-fiat-currency={currency}>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <CurrencyIcon currency={currency} /> {currency}
                </div>
                <div className="break-words font-medium text-foreground tabular-nums" aria-live="polite" data-fiat-value>
                  {valuation.totals[currency] !== null ? formatCurrency(valuation.totals[currency], currency, language)
                    : valuation.isLoading ? <Skeleton className="h-6 w-28 max-w-full" aria-label={p('loading')} /> : p('unavailableValue')}
                </div>
              </div>
            ))}
          </div>
          {cryptoBalances.some(balance => Number(balance.quantity) > 0) && <div role="status" className="mt-3 space-y-1 text-xs text-muted-foreground">
            <p>{valuation.isLoading ? p('loading') : valuation.hasUnavailableRates ? p('unavailable') : valuation.isUsingLastRates ? p('lastRates') : p('refreshInterval')}</p>
            {valuation.updatedAt !== null && <p>{p('updated')} <time dateTime={new Date(valuation.updatedAt).toISOString()}>{new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(valuation.updatedAt))}</time></p>}
          </div>}
        </section>
      </CardContent>
    </Card>
  );
};
