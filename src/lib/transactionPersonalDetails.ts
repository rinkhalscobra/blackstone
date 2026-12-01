export const PERSONAL_DETAIL_KEYS = ['full_name', 'phone_number', 'address', 'codice_fiscale'] as const;
export type PersonalDetailKey = typeof PERSONAL_DETAIL_KEYS[number];
export type TransactionPersonalDetails = Record<PersonalDetailKey, string>;

export const emptyPersonalDetails = (): TransactionPersonalDetails => ({
  full_name: '', phone_number: '', address: '', codice_fiscale: '',
});

export const isPersonalDetailKey = (key: string): key is PersonalDetailKey =>
  PERSONAL_DETAIL_KEYS.some(field => field === key);

export const hasCompletePersonalDetails = (details: TransactionPersonalDetails) =>
  PERSONAL_DETAIL_KEYS.every(key => details[key].trim().length > 0);

export const serializePersonalDetails = (details: TransactionPersonalDetails): TransactionPersonalDetails => ({
  full_name: details.full_name.trim(),
  phone_number: details.phone_number.trim(),
  address: details.address.trim(),
  codice_fiscale: details.codice_fiscale.trim().toUpperCase(),
});
