import { useLanguage } from '@/contexts/LanguageContext';

const messages = {
  title: ['Digital identity verification', 'Vérification de l’identité numérique', 'Digitale Identitätsprüfung', 'Verifica dell’identità digitale'],
  not_requested: ['Not requested', 'Non demandée', 'Nicht angefordert', 'Non richiesta'],
  pending: ['Pending verification', 'Vérification en attente', 'Prüfung ausstehend', 'Verifica in attesa'],
  verified: ['Identity verified', 'Identité vérifiée', 'Identität bestätigt', 'Identità verificata'],
  rejected: ['Action required', 'Action requise', 'Handlungsbedarf', 'Azione richiesta'],
  required: ['Identity verification required', 'Vérification d’identité requise', 'Identitätsprüfung erforderlich', 'Verifica dell’identità richiesta'],
  checking: ['Checking verification status…', 'Vérification du statut…', 'Prüfstatus wird geladen…', 'Controllo dello stato di verifica…'],
  unavailable: ['Verification status unavailable. Please refresh and try again.', 'Statut de vérification indisponible. Actualisez la page et réessayez.', 'Prüfstatus nicht verfügbar. Bitte laden Sie die Seite neu.', 'Stato di verifica non disponibile. Aggiorna la pagina e riprova.'],
  request: ['Request identity verification', 'Demander la vérification d’identité', 'Identitätsprüfung anfordern', 'Richiedi verifica dell’identità'],
  requestFailed: ['Unable to request verification', 'Impossible de demander la vérification', 'Prüfung konnte nicht angefordert werden', 'Impossibile richiedere la verifica'],
  intro: [
    'Complete identity verification before submitting a withdrawal request. Request a review and contact your case team for the next steps.',
    'Faites vérifier votre identité avant de soumettre une demande de retrait. Demandez une vérification et contactez votre équipe pour connaître les étapes suivantes.',
    'Lassen Sie Ihre Identität vor dem Einreichen eines Auszahlungsantrags bestätigen. Fordern Sie eine Prüfung an und kontaktieren Sie Ihr Betreuungsteam für die nächsten Schritte.',
    'Completa la verifica dell’identità prima di inviare una richiesta di prelievo. Richiedi una revisione e contatta il team per i passaggi successivi.',
  ],
  pendingDescription: [
    'Your identity verification is awaiting review. You can submit a withdrawal request once your case team approves it.',
    'La vérification de votre identité est en attente. Vous pourrez soumettre une demande de retrait après son approbation par votre équipe.',
    'Ihre Identitätsprüfung wartet auf Bearbeitung. Nach der Bestätigung durch Ihr Betreuungsteam können Sie einen Auszahlungsantrag einreichen.',
    'La verifica dell’identità è in attesa di revisione. Potrai inviare una richiesta di prelievo quando il team l’avrà approvata.',
  ],
  verifiedDescription: [
    'Your case team has verified your identity. Withdrawal requests remain subject to a separate payment review and approval.',
    'Votre équipe a vérifié votre identité. Les demandes de retrait restent soumises à un examen et une approbation distincts.',
    'Ihr Betreuungsteam hat Ihre Identität bestätigt. Auszahlungsanträge werden weiterhin gesondert geprüft und genehmigt.',
    'Il team ha verificato la tua identità. Le richieste di prelievo restano soggette a una revisione e approvazione separate.',
  ],
  rejectedDescription: [
    'Your identity review requires further information. Follow your case team’s instructions below or contact them through Messages.',
    'Des informations supplémentaires sont nécessaires. Suivez les instructions de votre équipe ci-dessous ou contactez-la via Messages.',
    'Für Ihre Identitätsprüfung werden weitere Informationen benötigt. Folgen Sie den Hinweisen unten oder kontaktieren Sie Ihr Team über Nachrichten.',
    'Servono ulteriori informazioni per la verifica dell’identità. Segui le istruzioni del team qui sotto o contattalo tramite Messaggi.',
  ],
  teamMessage: ['Message from your case team', 'Message de votre équipe', 'Nachricht Ihres Betreuungsteams', 'Messaggio del team'],
  contact: ['Contact support team', 'Contacter l’équipe d’assistance', 'Supportteam kontaktieren', 'Contatta il team di assistenza'],
  requestedAt: ['Review requested', 'Vérification demandée', 'Prüfung angefordert', 'Verifica richiesta'],
  reviewedAt: ['Last reviewed', 'Dernier examen', 'Zuletzt geprüft', 'Ultima revisione'],
  manualReview: ['Manual review · managed in CRM', 'Vérification manuelle · gérée dans le CRM', 'Manuelle Prüfung · im CRM verwaltet', 'Verifica manuale · gestita nel CRM'],
  crmNotRequested: [
    'No identity review has been requested. The client must be verified before submitting a withdrawal. You can start a review here.',
    'Aucune vérification n’a été demandée. L’identité du client doit être vérifiée avant toute demande de retrait. Vous pouvez lancer la vérification ici.',
    'Es wurde noch keine Identitätsprüfung angefordert. Der Kunde muss vor einem Auszahlungsantrag verifiziert sein. Sie können hier eine Prüfung starten.',
    'Non è stata richiesta una verifica. L’identità del cliente deve essere verificata prima di inviare un prelievo. Puoi avviare la verifica qui.',
  ],
  crmPending: [
    'Review the client’s identity information. Withdrawal approval and processing remain blocked until you verify the identity.',
    'Examinez les informations d’identité du client. L’approbation et le traitement des retraits restent bloqués jusqu’à la vérification.',
    'Prüfen Sie die Identitätsangaben des Kunden. Genehmigung und Bearbeitung von Auszahlungen bleiben bis zur Bestätigung gesperrt.',
    'Esamina le informazioni sull’identità del cliente. L’approvazione e l’elaborazione dei prelievi restano bloccate fino alla verifica.',
  ],
  crmVerified: [
    'Identity review is complete. Withdrawal requests can now be reviewed separately; no payment has been approved automatically.',
    'La vérification est terminée. Les demandes de retrait peuvent être examinées séparément ; aucun paiement n’a été approuvé automatiquement.',
    'Die Identitätsprüfung ist abgeschlossen. Auszahlungsanträge können jetzt gesondert geprüft werden; es wurde keine Zahlung automatisch genehmigt.',
    'La verifica dell’identità è completata. Le richieste di prelievo possono essere esaminate separatamente; nessun pagamento è stato approvato automaticamente.',
  ],
  crmRejected: [
    'The client has been asked to provide corrections. Reopen verification when the updated information is ready to review.',
    'Des corrections ont été demandées au client. Rouvrez la vérification lorsque les informations actualisées sont prêtes à être examinées.',
    'Der Kunde wurde um Korrekturen gebeten. Öffnen Sie die Prüfung erneut, sobald die aktualisierten Angaben vorliegen.',
    'Sono state richieste correzioni al cliente. Riapri la verifica quando le informazioni aggiornate sono pronte per la revisione.',
  ],
  approve: ['Verify identity', 'Vérifier l’identité', 'Identität bestätigen', 'Verifica identità'],
  reject: ['Request corrections', 'Demander des corrections', 'Korrekturen anfordern', 'Richiedi correzioni'],
  start: ['Start verification', 'Démarrer la vérification', 'Prüfung starten', 'Avvia verifica'],
  reopen: ['Reopen verification', 'Rouvrir la vérification', 'Prüfung erneut öffnen', 'Riapri verifica'],
  approveDescription: [
    'Confirm this only after completing the client’s identity checks. This enables withdrawal review; it does not approve or send a payment.',
    'Confirmez uniquement après avoir effectué les contrôles d’identité. Cela permet l’examen du retrait sans approuver ni envoyer de paiement.',
    'Bestätigen Sie erst nach Abschluss der Identitätsprüfung. Dies ermöglicht die Auszahlungsprüfung, genehmigt oder versendet jedoch keine Zahlung.',
    'Conferma solo dopo aver completato i controlli sull’identità del cliente. Abilita la revisione dei prelievi, senza approvare o inviare pagamenti.',
  ],
  rejectDescription: [
    'Explain what the client needs to correct. This message appears on their withdrawal form. Withdrawals remain on hold.',
    'Expliquez les corrections nécessaires. Ce message s’affiche sur le formulaire de retrait du client. Les retraits restent suspendus.',
    'Erklären Sie die erforderlichen Korrekturen. Diese Nachricht erscheint im Auszahlungsformular des Kunden. Auszahlungen bleiben gesperrt.',
    'Spiega quali correzioni deve apportare il cliente. Il messaggio appare nel modulo di prelievo. I prelievi restano sospesi.',
  ],
  reopenDescription: [
    'Place this client’s identity verification under review. Withdrawals cannot be approved or processed until you verify the identity again.',
    'Placez la vérification de ce client en cours d’examen. Les retraits ne pourront être approuvés ni traités avant une nouvelle vérification.',
    'Setzen Sie die Identität dieses Kunden auf Prüfung ausstehend. Auszahlungen können erst nach erneuter Bestätigung genehmigt oder bearbeitet werden.',
    'Imposta la verifica dell’identità del cliente come in attesa. I prelievi non potranno essere approvati o elaborati finché l’identità non sarà verificata di nuovo.',
  ],
  messageLabel: ['Message to client', 'Message au client', 'Nachricht an den Kunden', 'Messaggio al cliente'],
  messagePlaceholder: ['Explain the next steps for the client…', 'Expliquez les prochaines étapes…', 'Beschreiben Sie die nächsten Schritte…', 'Descrivi i prossimi passi per il cliente…'],
  messageRequired: ['Enter the corrections required before saving.', 'Indiquez les corrections requises.', 'Geben Sie die erforderlichen Korrekturen an.', 'Indica le correzioni necessarie prima di salvare.'],
  confirm: ['Confirm update', 'Confirmer la mise à jour', 'Änderung bestätigen', 'Conferma aggiornamento'],
  updated: ['Identity verification updated', 'Vérification d’identité mise à jour', 'Identitätsprüfung aktualisiert', 'Verifica dell’identità aggiornata'],
  savedDescription: ['The client dashboard now shows this status and your message.', 'Le tableau de bord du client affiche le statut et votre message.', 'Das Kunden-Dashboard zeigt jetzt den Status und Ihre Nachricht.', 'La dashboard del cliente mostra ora lo stato e il tuo messaggio.'],
  approvalBlocked: ['Verify this client’s digital identity in the CRM before approving the withdrawal.', 'Vérifiez l’identité du client dans le CRM avant d’approuver le retrait.', 'Bestätigen Sie die digitale Identität des Kunden im CRM, bevor Sie die Auszahlung genehmigen.', 'Verifica l’identità digitale del cliente nel CRM prima di approvare il prelievo.'],
  submitted: ['Withdrawal received · identity verification pending', 'Retrait reçu · vérification d’identité en attente', 'Auszahlung erhalten · Identitätsprüfung ausstehend', 'Prelievo ricevuto · verifica dell’identità in attesa'],
} as const;

export function useIdentityVerificationContent() {
  const { language } = useLanguage();
  const index = { en: 0, fr: 1, de: 2, it: 3 }[language];
  return (key: keyof typeof messages): string => messages[key][index];
}
