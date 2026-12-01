import { useLanguage } from '@/contexts/LanguageContext';

const messages = {
  title: ['Messages to support', 'Messages au support', 'Nachrichten an den Support', 'Messaggi all’assistenza'],
  subtitle: ['Send a message to our support team. You can contact us even before a specialist is assigned.', 'Envoyez un message à notre équipe, même si aucun spécialiste ne vous a encore été attribué.', 'Schreiben Sie unserem Supportteam, auch wenn Ihnen noch kein Betreuer zugewiesen wurde.', 'Invia un messaggio al team di assistenza, anche prima dell’assegnazione di uno specialista.'],
  team: ['Support', 'Support', 'Support', 'Assistenza'],
  send: ['Send message', 'Envoyer le message', 'Nachricht senden', 'Invia messaggio'],
  attach: ['Attach files', 'Joindre des fichiers', 'Dateien anhängen', 'Allega file'],
  empty: ['Send a message or attach documents. Your support team will reply here.', 'Envoyez un message ou joignez des documents. Notre équipe vous répondra ici.', 'Senden Sie eine Nachricht oder hängen Sie Dokumente an. Unser Supportteam antwortet hier.', 'Invia un messaggio o allega documenti. Il team di assistenza risponderà qui.'],
  inbox: ['Support inbox', 'Boîte de réception du support', 'Support-Posteingang', 'Posta in arrivo dell’assistenza'],
  noConversations: ['No support conversations yet.', 'Aucune conversation pour le moment.', 'Noch keine Supportgespräche.', 'Nessuna conversazione di assistenza.'],
  selectConversation: ['Select a conversation to read and reply.', 'Sélectionnez une conversation pour lire et répondre.', 'Wählen Sie ein Gespräch, um es zu lesen und zu antworten.', 'Seleziona una conversazione per leggere e rispondere.'],
  loadError: ['Unable to load support messages. Please try again.', 'Impossible de charger les messages. Veuillez réessayer.', 'Supportnachrichten konnten nicht geladen werden. Bitte versuchen Sie es erneut.', 'Impossibile caricare i messaggi. Riprova.'],
  customer: ['Client', 'Client', 'Kunde', 'Cliente'],
} as const;

export function useSupportContent() {
  const { language } = useLanguage();
  const index = { en: 0, fr: 1, de: 2, it: 3 }[language];
  return (key: keyof typeof messages): string => messages[key][index];
}
