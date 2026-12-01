import { useLanguage } from '@/contexts/LanguageContext';
import { useState, type ReactNode } from "react";
import { Check, Loader2, MessageSquareText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useIdentityVerificationContent } from '@/i18n/identityVerification';
import type { TranslationParams } from '@/i18n/translate';

type ReviewAction = "approved" | "rejected";

type SupabaseErrorLike = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

interface ReviewTransaction {
  id: string;
  customer_id: string;
  type: "deposit" | "withdraw";
  amount: number;
  currency: string;
}

const formatAmount = (transaction: ReviewTransaction, language: string) =>
  new Intl.NumberFormat(language, {
    style: "currency",
    currency: transaction.currency || "USD",
  }).format(transaction.amount);

const defaultMessage = (transaction: ReviewTransaction, action: ReviewAction, language: string, t: (key: string, params?: TranslationParams) => string) => {
  const params = { type: t(transaction.type === 'withdraw' ? 'withdrawal' : 'deposit'), amount: formatAmount(transaction, language) };
  return action === "approved"
    ? t('Your {type} request for {amount} has been approved.', params)
    : t('Your {type} request for {amount} was not approved. Please contact your case specialist if you need more information.', params);
};

const errorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const value = error as SupabaseErrorLike;
    return [value.message, value.details, value.hint].filter(Boolean).join(" ") || "Please try again.";
  }
  return "Please try again.";
};

const isMissingReviewMessageColumn = (error: unknown) => {
  if (!error || typeof error !== "object") return false;
  const value = error as SupabaseErrorLike;
  const description = [value.message, value.details, value.hint].filter(Boolean).join(" ").toLowerCase();
  return description.includes("review_message") && (value.code === "PGRST204" || value.code === "42703" || description.includes("does not exist"));
};

export const TransactionReviewDialog = ({
  transaction,
  action,
  onReviewed,
  children,
}: {
  transaction: ReviewTransaction;
  action: ReviewAction;
  onReviewed?: () => void | Promise<void>;
  children: ReactNode;
}) => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const p = useIdentityVerificationContent();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isApproval = action === "approved";

  const handleReview = async () => {
    if (!user) return;
    setSubmitting(true);
    const clientMessage = message.trim() || defaultMessage(transaction, action, language, t);

    try {
      if (isApproval && transaction.type === 'withdraw') {
        const { data: verification, error: verificationError } = await supabase.from('profiles')
          .select('identity_verification_status').eq('id', transaction.customer_id).single();
        if (verificationError) throw verificationError;
        if (verification?.identity_verification_status !== 'verified') throw new Error(p('approvalBlocked'));
      }
      const reviewFields = {
        status: action,
        processed_by: user.id,
        processed_at: new Date().toISOString(),
      };

      let { data, error } = await supabase
        .from("transaction_requests")
        .update({
          ...reviewFields,
          review_message: clientMessage,
        })
        .eq("id", transaction.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      // Keep approvals working while the review-message migration is rolling out.
      // The message is still delivered through the notification created below.
      if (error && isMissingReviewMessageColumn(error)) {
        console.warn("review_message is not available in the database yet; retrying the review without it.", error);
        const fallback = await supabase
          .from("transaction_requests")
          .update(reviewFields)
          .eq("id", transaction.id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        data = fallback.data;
        error = fallback.error;
      }

      if (error) throw error;
      if (!data) throw new Error(t("This request has already been reviewed."));

      const { error: notificationError } = await supabase.from("notifications").insert({
        user_id: transaction.customer_id,
        type: isApproval ? "success" : "error",
        title: `${transaction.type === "withdraw" ? t("Withdrawal") : t("Deposit")} ${isApproval ? t("Approved") : t("Rejected")}`,
        message: clientMessage,
      });

      if (notificationError) console.error("Unable to create transaction notification:", notificationError);

      toast({
        title: t(isApproval ? "Request approved" : "Request rejected"),
        description: t("The decision and message are now visible to the client."),
      });
      setOpen(false);
      setMessage("");
      await onReviewed?.();
    } catch (error: unknown) {
      console.error("Unable to review transaction request:", error);
      toast({
        title: t("Unable to review request"),
        description: errorMessage(error),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !submitting && setOpen(nextOpen)}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className={cn("mb-2 flex h-11 w-11 items-center justify-center rounded-full", isApproval ? "bg-green-500/10 text-green-700" : "bg-red-500/10 text-red-700")}>
            {isApproval ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
          </div>
          <DialogTitle>{t('{action} {type} request', { action: t(isApproval ? "Approve" : "Reject"), type: t(transaction.type === 'withdraw' ? "withdrawal" : "deposit") })}</DialogTitle>
          <DialogDescription>
            {t('{amount} will be marked as {status}. The message below will appear in the client’s transaction history and notifications.', { amount: formatAmount(transaction, language), status: t(isApproval ? "Approved" : "Rejected") })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          <Label htmlFor={`review-message-${transaction.id}-${action}`} className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4" />{t("Message to client")}</Label>
          <Textarea
            id={`review-message-${transaction.id}-${action}`}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={isApproval ? t("Add processing or payout information...") : t("For example: Funds are currently on hold and cannot be withdrawn.")}
            rows={5}
            maxLength={2000}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{t("If left empty, a professional default message will be sent.")}</span>
            <span>{message.length}/2000</span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>{t("Cancel")}</Button>
          <Button
            onClick={handleReview}
            disabled={submitting}
            className={cn(isApproval ? "bg-success text-success-foreground hover:bg-success/90" : "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
          >
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isApproval ? <Check className="mr-2 h-4 w-4" /> : <X className="mr-2 h-4 w-4" />}
            {t(isApproval ? "Confirm approval" : "Confirm rejection")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
