type Translator = (key: string) => string;

const roleMessages: Record<string, string> = {
  user: 'User', agent: 'Agent', supervisor: 'Supervisor', group_admin: 'Group Admin', admin: 'Admin',
};
const methodKeys: Record<string, string> = {
  bank_transfer: 'deposit.bankTransfer', crypto_wallet: 'deposit.cryptoWallet',
  credit_card: 'deposit.creditCard', wire_transfer: 'deposit.wireTransfer',
};

export const roleLabel = (role: string, t: Translator) => t(roleMessages[role] ?? role);
export const statusLabel = (status: string, t: Translator) =>
  t(`common.${status === 'invalid_language' ? 'invalidLanguage' : status}`);
export const paymentMethodLabel = (method: string, t: Translator) =>
  methodKeys[method] ? t(methodKeys[method]) : method.replace(/_/g, ' ');
