import { useLanguage } from '@/contexts/LanguageContext';

const messages = {
  title: ['Personal information', 'Informations personnelles', 'Persönliche Angaben', 'Dati personali'],
  description: ['Complete the four fields below so our team can review your request.', 'Remplissez les quatre champs ci-dessous pour permettre à notre équipe d’examiner votre demande.', 'Füllen Sie die vier Felder aus, damit unser Team Ihren Antrag prüfen kann.', 'Compila i quattro campi seguenti per consentire al team di esaminare la tua richiesta.'],
  full_name: ['Full name', 'Nom et prénom', 'Vor- und Nachname', 'Nome e cognome'],
  phone_number: ['Phone number', 'Numéro de téléphone', 'Telefonnummer', 'Numero di telefono'],
  address: ['Full address', 'Adresse complète', 'Vollständige Anschrift', 'Indirizzo completo'],
  codice_fiscale: ['Codice fiscale', 'Code fiscal italien', 'Italienische Steuernummer', 'Codice fiscale'],
  namePlaceholder: ['First name and surname', 'Prénom et nom de famille', 'Vorname und Nachname', 'Nome e cognome'],
  phonePlaceholder: ['Include the country calling code', 'Incluez l’indicatif du pays', 'Mit internationaler Vorwahl', 'Includi il prefisso internazionale'],
  addressPlaceholder: ['Street, city, postal code, country', 'Rue, ville, code postal, pays', 'Straße, Ort, Postleitzahl, Land', 'Via, città, CAP, Paese'],
  taxPlaceholder: ['Enter your codice fiscale', 'Saisissez votre code fiscal italien', 'Italienische Steuernummer eingeben', 'Inserisci il tuo codice fiscale'],
  required: ['Complete all four personal information fields.', 'Remplissez les quatre champs d’informations personnelles.', 'Füllen Sie alle vier Felder mit Ihren persönlichen Angaben aus.', 'Compila tutti e quattro i campi dei dati personali.'],
  review: ['Your request will be submitted with Pending status. Our support team will review your information and contact you if further details are needed.', 'Votre demande sera soumise avec le statut En attente. Notre équipe examinera vos informations et vous contactera si des précisions sont nécessaires.', 'Ihr Antrag wird mit dem Status Ausstehend eingereicht. Unser Supportteam prüft Ihre Angaben und kontaktiert Sie bei Rückfragen.', 'La richiesta verrà inviata con stato In attesa. Il team di assistenza esaminerà i tuoi dati e ti contatterà se saranno necessarie ulteriori informazioni.'],
  withdrawalDetails: ['Withdrawal request details', 'Détails de la demande de retrait', 'Details zum Auszahlungsantrag', 'Dettagli della richiesta di prelievo'],
  submittedInformation: ['Personal information submitted', 'Informations personnelles transmises', 'Übermittelte persönliche Angaben', 'Dati personali inviati'],
} as const;

export function usePersonalDetailsContent() {
  const { language } = useLanguage();
  const index = { en: 0, fr: 1, de: 2, it: 3 }[language];
  return (key: keyof typeof messages): string => messages[key][index];
}
