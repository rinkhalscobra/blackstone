import { useLanguage } from '@/contexts/LanguageContext';

export const LocalizedText = ({ message }: { message: string }) => {
  const { t } = useLanguage();
  return <>{t(message)}</>;
};
