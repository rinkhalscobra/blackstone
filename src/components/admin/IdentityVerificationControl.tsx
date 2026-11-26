import { useState } from 'react';
import { Clock3, Loader2, ShieldCheck, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/contexts/LanguageContext';
import { useIdentityVerificationContent } from '@/i18n/identityVerification';
import { useToast } from '@/hooks/use-toast';
import { identityVerificationStatus, type IdentityVerificationFields, type IdentityVerificationStatus } from '@/lib/identityVerification';
import { supabase } from '@/integrations/supabase/client';

export function IdentityVerificationControl({ customerId, profile, onUpdated }: {
  customerId: string;
  profile: IdentityVerificationFields;
  onUpdated: () => void | Promise<void>;
}) {
  const { t, language } = useLanguage();
  const p = useIdentityVerificationContent();
  const { toast } = useToast();
  const status = identityVerificationStatus(profile);
  const [action, setAction] = useState<Exclude<IdentityVerificationStatus, 'not_requested'> | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const label = action === 'verified' ? p('approve') : action === 'rejected' ? p('reject') : status === 'not_requested' ? p('start') : p('reopen');
  const openReview = (next: typeof action) => { setAction(next); setMessage(''); setError(''); };

  const save = async () => {
    if (!action || saving) return;
    if (action === 'rejected' && !message.trim()) { setError(p('messageRequired')); return; }
    setSaving(true);
    setError('');
    try {
      const { error: reviewError } = await supabase.rpc('review_identity_verification', {
        p_customer_id: customerId, p_status: action, p_expected_status: status, p_message: message.trim() || undefined,
      });
      if (reviewError) throw reviewError;
      await onUpdated();
      setAction(null);
      toast({ title: p('updated'), description: p('savedDescription') });
    } catch (failure: unknown) {
      setError(failure && typeof failure === 'object' && 'message' in failure ? String(failure.message) : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="mb-6" data-identity-verification-control>
      <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-5 w-5 text-primary" />{p('title')}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{p('manualReview')}</p>
        </div>
        <Badge variant="outline" className="w-fit">{p(status)}</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{p(status === 'not_requested' ? 'crmNotRequested' : status === 'pending' ? 'crmPending' : status === 'verified' ? 'crmVerified' : 'crmRejected')}</p>
        {profile.identity_verification_message && <p className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3 text-sm"><span className="mb-1 block font-medium">{p('messageLabel')}</span>{profile.identity_verification_message}</p>}
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
          {(['requested_at', 'reviewed_at'] as const).map(field => {
            const value = profile[`identity_verification_${field}`];
            return value && !Number.isNaN(Date.parse(value)) ? <span key={field}>{p(field === 'requested_at' ? 'requestedAt' : 'reviewedAt')}: {new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))}</span> : null;
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          {status === 'pending' ? <>
            <Button size="sm" className="h-auto min-h-9 whitespace-normal" onClick={() => openReview('verified')}><ShieldCheck className="h-4 w-4" />{p('approve')}</Button>
            <Button size="sm" variant="outline" className="h-auto min-h-9 whitespace-normal" onClick={() => openReview('rejected')}><ShieldAlert className="h-4 w-4" />{p('reject')}</Button>
          </> : <Button size="sm" variant="outline" className="h-auto min-h-9 whitespace-normal" onClick={() => openReview('pending')}><Clock3 className="h-4 w-4" />{p(status === 'not_requested' ? 'start' : 'reopen')}</Button>}
        </div>
      </CardContent>
      <Dialog open={action !== null} onOpenChange={open => { if (!open && !saving) setAction(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>{p(action === 'verified' ? 'approveDescription' : action === 'rejected' ? 'rejectDescription' : 'reopenDescription')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`identity-message-${customerId}`}>{p('messageLabel')}{action === 'rejected' ? ' *' : ''}</Label>
            <Textarea id={`identity-message-${customerId}`} placeholder={p('messagePlaceholder')} rows={4} maxLength={1000} value={message} onChange={event => setMessage(event.target.value)} disabled={saving} aria-required={action === 'rejected'} />
            <p className="text-right text-xs text-muted-foreground">{message.length}/1000</p>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" disabled={saving} onClick={() => setAction(null)}>{t('common.cancel')}</Button>
            <Button className="h-auto min-h-10 whitespace-normal" disabled={saving} onClick={save}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}{p('confirm')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
