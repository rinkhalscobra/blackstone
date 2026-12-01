import { useLanguage } from '@/contexts/LanguageContext';

const messages = {
  title: ['Fiat equivalent', 'Équivalent en devises', 'Gegenwert in Fiatwährungen', 'Controvalore in valuta'],
  description: ['Estimated market value of all your crypto holdings.', 'Valeur de marché estimée de tous vos cryptoactifs.', 'Geschätzter Marktwert Ihrer gesamten Kryptobestände.', 'Valore di mercato stimato di tutte le tue criptovalute.'],
  loading: ['Updating market rates…', 'Actualisation des taux…', 'Marktkurse werden aktualisiert…', 'Aggiornamento delle quotazioni…'],
  unavailable: ['Market rates are temporarily unavailable.', 'Les taux sont temporairement indisponibles.', 'Marktkurse sind vorübergehend nicht verfügbar.', 'Le quotazioni sono temporaneamente non disponibili.'],
  unavailableValue: ['Unavailable', 'Indisponible', 'Nicht verfügbar', 'Non disponibile'],
  lastRates: ['Showing the last available rates. Retrying automatically.', 'Affichage des derniers taux disponibles. Nouvelle tentative automatique.', 'Die letzten verfügbaren Kurse werden angezeigt. Automatischer Neuversuch.', 'Sono mostrate le ultime quotazioni disponibili. Il sistema riproverà automaticamente.'],
  refreshInterval: ['Rates refresh every 15 seconds.', 'Les taux sont actualisés toutes les 15 secondes.', 'Die Kurse werden alle 15 Sekunden aktualisiert.', 'Le quotazioni si aggiornano ogni 15 secondi.'],
  updated: ['Updated', 'Mis à jour', 'Aktualisiert', 'Aggiornato'],
  refresh: ['Refresh market values', 'Actualiser les valeurs de marché', 'Marktwerte aktualisieren', 'Aggiorna i valori di mercato'],
} as const;

export function useCryptoValuationContent() {
  const { language } = useLanguage();
  const index = { en: 0, fr: 1, de: 2, it: 3 }[language];
  return (key: keyof typeof messages): string => messages[key][index];
}
