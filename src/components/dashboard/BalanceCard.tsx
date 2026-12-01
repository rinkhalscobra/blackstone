import { Wallet, ArrowUpRight, ArrowDownRight, Coins } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency } from '@/lib/utils';
import { BALANCE_CURRENCIES, balanceForCurrency, type CurrencyBalance } from '@/lib/balances';
import { CurrencyIcon } from '@/components/dashboard/CurrencyIcon';
import { formatCryptoQuantity, type CryptoBalance, type CryptoBalanceAdjustment } from '@/lib/cryptoBalances';

interface BalanceCardProps {
  balances: CurrencyBalance[];
  cryptoBalances?: CryptoBalance[];
  cryptoBalanceAdjustments?: CryptoBalanceAdjustment[];
}

export const BalanceCard = ({ balances, cryptoBalances = [], cryptoBalanceAdjustments = [] }: BalanceCardProps) => {
  const { language, t } = useLanguage();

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

              return (
                <div key={balance.id} className="min-w-0 rounded-xl border border-primary/15 bg-accent/40 p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between gap-3 text-sm font-medium">
                    <span className="min-w-0 break-words">{balance.crypto_name}</span>
                    <span className="shrink-0 rounded-md bg-background px-2 py-1 text-xs font-semibold text-primary">{balance.crypto_symbol.toUpperCase()}</span>
                  </div>
                  <p className="break-words text-2xl font-semibold tracking-tight text-primary tabular-nums sm:text-3xl">
                    {formatCryptoQuantity(Number(balance.quantity), balance.crypto_symbol, language)}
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
        <section className="border-t border-border pt-4" aria-label={t('balance.fiatBalances')} data-fiat-balances>
          <h3 className="flex items-center gap-2 py-1 text-sm font-medium text-muted-foreground">
            <Wallet className="h-4 w-4" aria-hidden="true" />
            {t('balance.fiatBalances')}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {BALANCE_CURRENCIES.map((currency) => (
              <div key={currency} className="min-w-0 rounded-lg border border-border bg-background p-3">
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <CurrencyIcon currency={currency} /> {currency}
                </div>
                <p className="break-words font-medium text-foreground tabular-nums">
                  {formatCurrency(balanceForCurrency(balances, currency), currency, language)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </CardContent>
    </Card>
  );
};
