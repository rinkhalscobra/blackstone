import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowUpRight, Building2, Loader2, Send, ShieldCheck, Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { useCustomerData } from "@/hooks/useCustomerData";
import { useToast } from "@/hooks/use-toast";
import { cn, formatCurrency } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { getCryptoPrices } from "@/services/cryptoApi";
import { BALANCE_CURRENCIES, balanceForCurrency, normalizeBalanceCurrency } from "@/lib/balances";
import { identityVerificationStatus } from "@/lib/identityVerification";
import { useIdentityVerificationContent } from "@/i18n/identityVerification";
import { TransactionPersonalDetailsFields } from '@/components/dashboard/TransactionPersonalDetailsFields';
import { emptyPersonalDetails, hasCompletePersonalDetails, serializePersonalDetails, type PersonalDetailKey } from '@/lib/transactionPersonalDetails';
import { usePersonalDetailsContent } from '@/i18n/transactionPersonalDetails';

type WithdrawMethod = "bank_transfer" | "crypto_wallet" | "wire_transfer";

const SUPPORTED_CRYPTOS = [
  { id: "btc", symbol: "BTC", name: "Bitcoin", networks: ["Bitcoin"] },
  { id: "eth", symbol: "ETH", name: "Ethereum", networks: ["Ethereum (ERC-20)"] },
  { id: "usdt", symbol: "USDT", name: "Tether", networks: ["Ethereum (ERC-20)", "Tron (TRC-20)"] },
  { id: "sol", symbol: "SOL", name: "Solana", networks: ["Solana"] },
  { id: "xrp", symbol: "XRP", name: "XRP", networks: ["XRP Ledger"] },
] as const;

interface HoldingRow {
  crypto_id: string;
  quantity: number;
}

type TransactionRequestInsert = Database["public"]["Tables"]["transaction_requests"]["Insert"];

export const WithdrawForm = () => {
  const { user } = useAuth();
  const { balances, profile, refetch, isLoading } = useCustomerData();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const p = useIdentityVerificationContent();
  const personal = usePersonalDetailsContent();
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("");
  const [method, setMethod] = useState<WithdrawMethod>("bank_transfer");
  const [personalDetails, setPersonalDetails] = useState(emptyPersonalDetails);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRequestingVerification, setIsRequestingVerification] = useState(false);
  const [cryptoId, setCryptoId] = useState("btc");
  const [quantity, setQuantity] = useState("");
  const [unitPrice, setUnitPrice] = useState(0);
  const [priceLoading, setPriceLoading] = useState(false);
  const [holdings, setHoldings] = useState<HoldingRow[]>([]);
  const verificationStatus = identityVerificationStatus(profile);
  const verificationReady = !isLoading && !!user && profile?.id === user.id;
  const identityVerified = verificationReady && verificationStatus === "verified";

  const requestVerification = async () => {
    if (!user || !verificationReady || verificationStatus !== "not_requested" || isRequestingVerification) return;
    setIsRequestingVerification(true);
    try {
      const { error } = await supabase.from("profiles")
        .update({ identity_verification_status: "pending", identity_verification_message: null })
        .eq("id", user.id)
        .eq("identity_verification_status", "not_requested");
      if (error) throw error;
      await refetch();
    } catch (error: unknown) {
      toast({
        title: p("requestFailed"),
        description: error && typeof error === "object" && "message" in error ? String(error.message) : t("common.error"),
        variant: "destructive",
      });
    } finally {
      setIsRequestingVerification(false);
    }
  };

  const withdrawMethods = [
    { id: "bank_transfer" as const, label: t("withdraw.bankTransfer"), description: t("Domestic bank account"), icon: Building2 },
    { id: "crypto_wallet" as const, label: t("withdraw.cryptoWallet"), description: t("Blockchain wallet address"), icon: Wallet },
    { id: "wire_transfer" as const, label: t("withdraw.wireTransfer"), description: t("International bank wire"), icon: Send },
  ];

  const balanceCurrency = currency || normalizeBalanceCurrency(profile?.preferred_currency || profile?.display_currency);
  const availableBalance = balanceForCurrency(balances, balanceCurrency);
  const requestedAmount = Number(amount) || 0;
  const selectedCrypto = SUPPORTED_CRYPTOS.find((crypto) => crypto.id === cryptoId) || SUPPORTED_CRYPTOS[0];
  const heldQty = holdings.find((holding) => holding.crypto_id === cryptoId)?.quantity || 0;
  const requestedQty = Number(quantity) || 0;
  const insufficientFunds = method !== "crypto_wallet" && requestedAmount > availableBalance;
  const insufficientCrypto = method === "crypto_wallet" && requestedQty > heldQty;
  const transactionCurrency = method === "crypto_wallet" ? "USD" : balanceCurrency;

  const availableCryptoIds = useMemo(
    () => new Set(holdings.filter((holding) => holding.quantity > 0).map((holding) => holding.crypto_id)),
    [holdings],
  );

  useEffect(() => {
    if (!user) return;
    supabase
      .from("portfolio_items")
      .select("crypto_id, quantity")
      .eq("user_id", user.id)
      .then(({ data }) => {
        const rows = (data as HoldingRow[]) || [];
        setHoldings(rows);
        const firstAvailable = SUPPORTED_CRYPTOS.find((crypto) => rows.some((holding) => holding.crypto_id === crypto.id && holding.quantity > 0));
        if (firstAvailable) setCryptoId(firstAvailable.id);
      });
  }, [user]);

  useEffect(() => {
    if (method !== "crypto_wallet" || !cryptoId) return;
    let cancelled = false;
    setPriceLoading(true);
    getCryptoPrices([cryptoId])
      .then((prices) => {
        if (!cancelled) setUnitPrice(prices[cryptoId]?.current_price || 0);
      })
      .finally(() => {
        if (!cancelled) setPriceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [method, cryptoId]);

  useEffect(() => {
    if (method !== "crypto_wallet") return;
    setAmount(requestedQty > 0 && unitPrice > 0 ? (requestedQty * unitPrice).toFixed(2) : "");
  }, [method, requestedQty, unitPrice]);

  const updatePersonalDetail = (key: PersonalDetailKey, value: string) => {
    setPersonalDetails(current => ({ ...current, [key]: value }));
  };

  const validate = (): string | null => {
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) return t("Enter a valid withdrawal amount.");
    if (insufficientFunds) return t("The requested amount exceeds your available cash balance.");

    if (method === "crypto_wallet") {
      if (!Number.isFinite(requestedQty) || requestedQty <= 0) return t("Enter a valid crypto quantity.");
      if (insufficientCrypto) return t('You only hold {quantity} {symbol}.', { quantity: heldQty.toLocaleString(language), symbol: selectedCrypto.symbol });
      if (!unitPrice) return t("The current asset price is unavailable. Please wait and try again.");
    }

    if (!hasCompletePersonalDetails(personalDetails)) return personal('required');
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || isSubmitting) return;
    if (!identityVerified) {
      toast({ title: p("required"), description: p("intro"), variant: "destructive" });
      return;
    }

    const validationError = validate();
    if (validationError) {
      toast({ title: t("Complete the withdrawal form"), description: validationError, variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const paymentDetails = serializePersonalDetails(personalDetails);

      const payload: TransactionRequestInsert = {
        customer_id: user.id,
        type: "withdraw",
        amount: requestedAmount,
        method,
        notes: notes.trim() || null,
        currency: transactionCurrency,
        status: "pending",
        payment_details: paymentDetails as Json,
      };

      if (method === "crypto_wallet") {
        payload.crypto_id = selectedCrypto.id;
        payload.crypto_symbol = selectedCrypto.symbol;
        payload.crypto_name = selectedCrypto.name;
        payload.quantity = requestedQty;
        payload.unit_price = unitPrice;
      }

      const { error } = await supabase.from("transaction_requests").insert(payload);
      if (error) throw error;

      await refetch();
      toast({ title: t("withdraw.requestSubmitted"), description: t("withdraw.requestPending") });
      navigate("/dashboard/transactions");
    } catch (error: unknown) {
      console.error("Error submitting withdrawal:", error);
      toast({
        title: t("withdraw.error"),
        description: error instanceof Error ? error.message : t("withdraw.failedToSubmit"),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-destructive/10">
            <ArrowUpRight className="h-6 w-6 text-destructive" />
          </div>
          <div>
            <CardTitle>{t("withdraw.title")}</CardTitle>
            <CardDescription>{t("withdraw.availableBalance")}: {formatCurrency(availableBalance, balanceCurrency, language)}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Label htmlFor="amount">{method === "crypto_wallet" ? t("Estimated value (USD)") : t('Amount ({currency})', { currency: balanceCurrency })}</Label>
              {method !== "crypto_wallet" && (
                <div className="w-32 space-y-1">
                  <Label className="text-xs text-muted-foreground">{t("Balance")}</Label>
                  <Select value={balanceCurrency} onValueChange={(value) => { setCurrency(value); setAmount(""); }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {BALANCE_CURRENCIES.map((supportedCurrency) => (
                        <SelectItem key={supportedCurrency} value={supportedCurrency}>{supportedCurrency}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{transactionCurrency}</span>
              <Input
                id="amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max={method === "crypto_wallet" ? undefined : availableBalance}
                placeholder="0.00"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                readOnly={method === "crypto_wallet"}
                className={cn("pl-14 text-lg", method === "crypto_wallet" && "cursor-default bg-muted/30", insufficientFunds && "border-destructive")}
                required
              />
            </div>
            {method === "crypto_wallet" && <p className="text-xs text-muted-foreground">{t("Calculated from the selected quantity at the latest available USD market price.")}</p>}
            {insufficientFunds && (
              <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{t("The request exceeds your available balance of")} {formatCurrency(availableBalance, balanceCurrency, language)}.</AlertDescription></Alert>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t("withdraw.withdrawalMethod")}</Label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {withdrawMethods.map((withdrawMethod) => {
                const Icon = withdrawMethod.icon;
                const selected = method === withdrawMethod.id;
                return (
                  <button key={withdrawMethod.id} type="button" onClick={() => { setMethod(withdrawMethod.id); setAmount(""); }} className={cn("rounded-lg border-2 p-4 text-left transition-colors", selected ? "border-primary bg-primary/5" : "border-border hover:border-primary/50")}>
                    <Icon className={cn("mb-3 h-6 w-6", selected ? "text-primary" : "text-muted-foreground")} />
                    <div className="text-sm font-medium text-foreground">{withdrawMethod.label}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{withdrawMethod.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {method === "crypto_wallet" && (
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>{t("Asset")}</Label>
                  <Select value={cryptoId} onValueChange={setCryptoId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_CRYPTOS.map((crypto) => <SelectItem key={crypto.id} value={crypto.id} disabled={!availableCryptoIds.has(crypto.id)}>{crypto.symbol} - {crypto.name}{!availableCryptoIds.has(crypto.id) ? " (no holdings)" : ""}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="crypto-quantity">{t("Quantity")}</Label>
                  <Input id="crypto-quantity" type="number" inputMode="decimal" step="0.00000001" min="0.00000001" max={heldQty || undefined} placeholder="0.00" value={quantity} onChange={(event) => setQuantity(event.target.value)} className={cn(insufficientCrypto && "border-destructive")} required />
                  <p className="text-xs text-muted-foreground">{t("Available:")} {heldQty} {selectedCrypto.symbol}</p>
                </div>
            </div>
          )}

          <TransactionPersonalDetailsFields value={personalDetails} onChange={updatePersonalDetail} />

          <div className="space-y-2">
            <Label htmlFor="notes">{t("withdraw.notesLabel")}</Label>
            <Textarea id="notes" placeholder={t("withdraw.notesPlaceholder")} value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={1000} />
          </div>

          {!identityVerified && (
            <section role="status" aria-label={p("required")} className="space-y-3 rounded-lg border border-amber-300 bg-amber-50/60 p-4">
              <h4 className="flex items-center gap-2 font-medium text-foreground"><ShieldCheck className="h-5 w-5 shrink-0" />{p(isLoading ? "checking" : !verificationReady ? "unavailable" : verificationStatus === "not_requested" ? "required" : verificationStatus)}</h4>
              {verificationReady && <>
                <p className="text-sm text-muted-foreground">{p(verificationStatus === "not_requested" ? "intro" : verificationStatus === "pending" ? "pendingDescription" : "rejectedDescription")}</p>
                {profile?.identity_verification_message && <p className="whitespace-pre-wrap break-words text-sm">{profile.identity_verification_message}</p>}
                <div className="flex flex-wrap gap-3">
                  {verificationStatus === "not_requested" && <Button type="button" className="h-auto min-h-10 whitespace-normal" onClick={requestVerification} disabled={isRequestingVerification}>
                    {isRequestingVerification && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{p("request")}
                  </Button>}
                  <Button type="button" variant="outline" className="h-auto min-h-10 whitespace-normal" onClick={() => navigate("/dashboard/messages")}>{p("contact")}</Button>
                </div>
              </>}
            </section>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button type="button" variant="outline" onClick={() => navigate("/dashboard")} className="flex-1">{t("withdraw.cancel")}</Button>
            <Button type="submit" disabled={!identityVerified || isSubmitting || insufficientFunds || insufficientCrypto || priceLoading || (method === "crypto_wallet" && !unitPrice)} className="h-auto min-h-10 flex-1 whitespace-normal">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {!identityVerified ? p("required") : isSubmitting ? t("withdraw.submitting") : t("withdraw.submitRequest")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
