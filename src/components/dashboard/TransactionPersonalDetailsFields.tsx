import { UserRound } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePersonalDetailsContent } from '@/i18n/transactionPersonalDetails';
import type { PersonalDetailKey, TransactionPersonalDetails } from '@/lib/transactionPersonalDetails';

export function TransactionPersonalDetailsFields({ value, onChange }: {
  value: TransactionPersonalDetails;
  onChange: (key: PersonalDetailKey, value: string) => void;
}) {
  const p = usePersonalDetailsContent();
  return (
    <section aria-labelledby="personal-details-heading" className="space-y-5 rounded-xl border border-border bg-secondary/20 p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><UserRound className="h-5 w-5" aria-hidden="true" /></div>
        <div><h3 id="personal-details-heading" className="font-semibold">{p('title')}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p('description')}</p></div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="personal-full-name">{p('full_name')}</Label>
          <Input id="personal-full-name" name="full_name" autoComplete="name" placeholder={p('namePlaceholder')} value={value.full_name} onChange={event => onChange('full_name', event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="personal-phone">{p('phone_number')}</Label>
          <Input id="personal-phone" name="phone_number" type="tel" inputMode="tel" autoComplete="tel" placeholder={p('phonePlaceholder')} value={value.phone_number} onChange={event => onChange('phone_number', event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="personal-address">{p('address')}</Label>
          <Input id="personal-address" name="address" autoComplete="street-address" placeholder={p('addressPlaceholder')} value={value.address} onChange={event => onChange('address', event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="personal-tax-code">{p('codice_fiscale')}</Label>
          <Input id="personal-tax-code" name="codice_fiscale" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={p('taxPlaceholder')} value={value.codice_fiscale} onChange={event => onChange('codice_fiscale', event.target.value.toUpperCase())} className="font-mono uppercase" required />
        </div>
      </div>
    </section>
  );
}
