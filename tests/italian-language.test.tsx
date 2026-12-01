import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { translations } from '@/i18n/translations';
import { italianMessages } from '@/i18n/interfaceMessages';
import { translate } from '@/i18n/translate';
import { roleLabel, statusLabel, paymentMethodLabel } from '@/i18n/labels';
import { validateTranslations } from '@/utils/validateTranslations';
import { formatCurrency } from '@/lib/utils';
import { usePublicContent } from '@/i18n/publicSite';
import { renderHook, flush } from './renderHook';

const mock = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'staff' } }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mock.toast }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => {
    const query = { select: () => query, eq: () => query, order: () => query,
      then: (resolve: (value: unknown) => void) => Promise.resolve({ data: [], error: null }).then(resolve) };
    return query;
  },
} }));

import { RecoveryInvestigationPanel } from '@/components/dashboard/RecoveryInvestigationPanel';
import { CasePhaseUpdater } from '@/components/admin/CasePhaseUpdater';
import { ClientPaymentDetailsCard } from '@/components/admin/ClientPaymentDetailsCard';
import { CreateIPWhitelistDialog } from '@/components/admin/CreateIPWhitelistDialog';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = 'en';
});

describe('Italian translation coverage', () => {
  it('has every English translation key, including password reset workflows', () => {
    expect(validateTranslations().find(result => result.language === 'it')?.missingKeys).toEqual([]);
    expect(translate('it', 'customerDetail.requestPasswordReset')).toBe('Richiedi reimpostazione password');
    expect(translate('it', 'customerDetail.directPasswordReset')).toBe('Reimposta subito la password');
  });

  it('resolves every literal translation key used by the app', () => {
    const knownKeys = new Set<string>(Object.keys(italianMessages));
    const collect = (value: object, prefix = '') => {
      for (const [key, entry] of Object.entries(value)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        if (typeof entry === 'string') { knownKeys.add(fullKey); knownKeys.add(entry); }
        else collect(entry, fullKey);
      }
    };
    collect(translations.en);
    const missing: string[] = [];
    const translatedValues: string[] = [];
    for (const rel of readdirSync('src', { recursive: true }) as string[]) {
      if (!/\.tsx?$/.test(rel)) continue;
      const file = path.join('src', rel);
      const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
      const visit = (node: ts.Node) => {
        if (ts.isCallExpression(node) && node.expression.getText(source) === 't' && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
          if (!knownKeys.has(node.arguments[0].text)) missing.push(`${rel}: ${node.arguments[0].text}`);
        }
        if (ts.isJsxAttribute(node) && node.name.getText(source) === 'value' && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression && ts.isCallExpression(node.initializer.expression) && node.initializer.expression.expression.getText(source) === 't') {
          translatedValues.push(`${rel}: ${node.getText(source)}`);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    expect(missing).toEqual([]);
    expect(translatedValues).toEqual([]);
  });

  it('preserves placeholders and treats client values literally', () => {
    for (const [source, italian] of Object.entries(italianMessages)) {
      expect(italian.match(/\{\w+\}/g)?.sort() ?? [], source).toEqual(source.match(/\{\w+\}/g)?.sort() ?? []);
    }
    expect(translate('it', '{amount} is now available to the client.', { amount: '$& 1.234,50 €' }))
      .toBe('$& 1.234,50 € è ora disponibile per il cliente.');
    expect(translate('en', 'Located Funds')).toBe('Located Funds');
    expect(translate('fr', 'common.cancel')).toBe('Annuler');
    expect(translate('de', 'common.cancel')).toBe('Abbrechen');
  });

  it('localizes enum labels and amounts without changing stored values', () => {
    const t = (key: string) => translate('it', key);
    expect(roleLabel('group_admin', t)).toBe('Amministratore del gruppo');
    expect(statusLabel('invalid_language', t)).toBe('Lingua non valida');
    expect(paymentMethodLabel('bank_transfer', t)).toBe('Bonifico Bancario');
    expect(formatCurrency(1234.5, 'EUR', 'it')).toBe(new Intl.NumberFormat('it', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(1234.5));
  });
});

describe('language selection across customer and CRM screens', () => {
  function mount() {
    return renderHook(() => ({ ...useLanguage(), publicCopy: usePublicContent(), navigate: useNavigate() }), children => (
      <LanguageProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          {children}
          <Routes>
            <Route path="/" element={<RecoveryInvestigationPanel phase="completed" resultType="bank_transaction" resultDetails={{ amount: '1234.5', currency: 'EUR', bank_name: 'Client Bank', transaction_reference: 'REF-123' }} />} />
            <Route path="/crm" element={<CasePhaseUpdater customerId="client" currentPhase="submitted" onUpdate={() => undefined} />} />
            <Route path="/payment" element={<ClientPaymentDetailsCard customerId="client" />} />
            <Route path="/ip" element={<CreateIPWhitelistDialog onSuccess={() => undefined} />} />
          </Routes>
        </MemoryRouter>
      </LanguageProvider>
    ));
  }

  it('restores Italian on reload and keeps it when navigating into the CRM', async () => {
    localStorage.setItem('language', 'it');
    const result = mount();
    expect(document.documentElement.lang).toBe('it');
    expect(result.current.publicCopy('funds')).toBe('Fondi individuati');
    expect(document.body.textContent).toContain('Risultati pubblicati');
    expect(document.body.textContent).toContain('Istituto finanziario');
    expect(document.body.textContent).toContain('Client Bank');
    expect(document.body.textContent).not.toContain('Financial institution');
    act(() => result.current.navigate('/crm'));
    expect(document.body.textContent).toContain('Gestisci l’indagine di recupero visibile al cliente.');
    act(() => result.current.navigate('/payment'));
    await flush();
    expect(document.body.textContent).toContain('Istruzioni di deposito del cliente');
    expect(document.body.textContent).toContain('Wallet di criptovalute');
    expect(document.body.textContent).toContain('Indirizzo del wallet di destinazione');
    const wallet = document.querySelector<HTMLInputElement>('#crypto_wallet-wallet_address')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(wallet, 'client-wallet-123');
      wallet.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => result.current.setLanguage('en'));
    expect(wallet.value).toBe('client-wallet-123');
    expect(result.current.publicCopy('funds')).toBe('Located funds');
    expect(document.body.textContent).toContain('Client deposit instructions');
    expect(document.body.textContent).toContain('Destination wallet address');
    expect(localStorage.getItem('language')).toBe('en');
    act(() => result.current.setLanguage('it'));
    expect(document.body.textContent).toContain('Indirizzo del wallet di destinazione');
    expect(localStorage.getItem('language')).toBe('it');
  });

  it('keeps IP rule values stable while translating dialog labels', async () => {
    localStorage.setItem('language', 'it');
    const result = mount();
    act(() => result.current.navigate('/ip'));
    act(() => document.querySelector<HTMLButtonElement>('button')!.click());
    await flush();
    expect(document.body.textContent).toContain('CONSENTI');
    const values = Array.from(document.querySelectorAll('option')).map(option => option.value);
    expect(values).toContain('ALLOW');
    expect(values).toContain('DENY');
    expect(values).not.toContain('CONSENTI');
    expect(document.querySelector('[data-state="open"]')?.textContent).not.toContain('Global Rule');
  });
});
