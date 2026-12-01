import { act } from 'react';
import { beforeEach, expect, it } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { TransactionPaymentDetailsDialog } from '@/components/admin/TransactionPaymentDetailsDialog';
import { renderHook } from './renderHook';

beforeEach(() => localStorage.clear());

it('shows the four submitted personal details with professional Italian labels in the CRM', () => {
  localStorage.setItem('language', 'it');
  renderHook(() => null, () => <LanguageProvider><TransactionPaymentDetailsDialog transactionType="withdraw" method="bank_transfer" paymentDetails={{ full_name: 'Mario Rossi', phone_number: '+39 333 1234567', address: 'Via Roma 10, Roma', codice_fiscale: 'RSSMRA80A01H501U' }} instructionSnapshot={null} /></LanguageProvider>);
  act(() => document.querySelector<HTMLButtonElement>('button')!.click());
  for (const label of ['Nome e cognome', 'Numero di telefono', 'Indirizzo completo', 'Codice fiscale']) {
    expect(document.body.textContent).toContain(label);
  }
  expect(document.body.textContent).toContain('Dettagli della richiesta di prelievo');
  expect(document.body.textContent).toContain('Mario Rossi');
  expect(document.body.textContent).toContain('RSSMRA80A01H501U');
});

it('keeps historical bank destination information readable', () => {
  renderHook(() => null, () => <LanguageProvider><TransactionPaymentDetailsDialog transactionType="withdraw" method="bank_transfer" paymentDetails={{ account_holder_name: 'Past Client', iban: 'DE001234567890' }} instructionSnapshot={null} /></LanguageProvider>);
  act(() => document.querySelector<HTMLButtonElement>('button')!.click());
  expect(document.body.textContent).toContain('Account holder / beneficiary');
  expect(document.body.textContent).toContain('DE001234567890');
});
