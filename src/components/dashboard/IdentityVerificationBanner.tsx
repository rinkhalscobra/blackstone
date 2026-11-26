import { Link } from 'react-router-dom';
import { Clock3, ShieldCheck, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCustomerData } from '@/hooks/useCustomerData';
import { useLanguage } from '@/contexts/LanguageContext';
import { useIdentityVerificationContent } from '@/i18n/identityVerification';
import { identityVerificationStatus } from '@/lib/identityVerification';
import { cn } from '@/lib/utils';

export function IdentityVerificationBanner() {
  const { profile } = useCustomerData();
  const { language } = useLanguage();
  const p = useIdentityVerificationContent();
  const status = identityVerificationStatus(profile);
  if (status === 'not_requested') return null;
  const Icon = status === 'verified' ? ShieldCheck : status === 'pending' ? Clock3 : ShieldAlert;
  const timestamp = status === 'pending' ? profile?.identity_verification_requested_at : profile?.identity_verification_reviewed_at;

  return (
    <section aria-label={p('title')} role="status" className={cn(
      'mb-6 rounded-xl border p-4 sm:p-5',
      status === 'verified' ? 'border-primary/25 bg-accent/60' : status === 'pending' ? 'border-amber-200 bg-amber-50/70' : 'border-red-200 bg-red-50/60',
    )}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
          status === 'verified' ? 'bg-primary/10 text-primary' : status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700')}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">{p('title')}</h2>
            <Badge variant="outline" className="border-current/20 text-inherit">{p(status)}</Badge>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p(`${status}Description`)}</p>
          {profile?.identity_verification_message && (
            <div className="mt-3 rounded-lg border border-border/70 bg-background/80 p-3 text-sm">
              <p className="font-medium">{p('teamMessage')}</p>
              <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{profile.identity_verification_message}</p>
            </div>
          )}
          {timestamp && !Number.isNaN(Date.parse(timestamp)) && (
            <p className="mt-3 text-xs text-muted-foreground">{p(status === 'pending' ? 'requestedAt' : 'reviewedAt')}: {new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp))}</p>
          )}
        </div>
        {status !== 'verified' && <Button asChild variant="outline" size="sm" className="h-auto min-h-10 whitespace-normal"><Link to="/dashboard/messages">{p('contact')}</Link></Button>}
      </div>
    </section>
  );
}
