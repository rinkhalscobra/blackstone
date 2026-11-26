import { useLanguage } from '@/contexts/LanguageContext';

const messages = {
  title: ['Digital identity verification', 'Vérification de l’identité numérique', 'Digitale Identitätsprüfung', 'Verifica dell’identità digitale'],
  not_requested: ['Not requested', 'Non demandée', 'Nicht angefordert', 'Non richiesta'],
  pending: ['Pending verification', 'Vérification en attente', 'Prüfung ausstehend', 'Verifica in attesa'],
  verified: ['Identity verified', 'Identité vérifiée', 'Identität bestätigt', 'Identità verificata'],
  rejected: ['Action required', 'Action requise', 'Handlungsbedarf', 'Azione richiesta'],
  intro: [
    'Your first withdrawal request starts a manual identity review. Verification must be completed before a withdrawal can be approved or processed.',
    'Votre première demande de retrait déclenche une vérification manuelle de votre identité. Elle doit être terminée avant l’approbation ou le traitement d’un retrait.',
    'Ihr erster Auszahlungsantrag startet eine manuelle Identitätsprüfung. Diese muss vor der Genehmigung oder Bearbeitung einer Auszahlung abgeschlossen sein.',
    'La prima richiesta di prelievo avvia una verifica manuale dell’identità. La verifica deve essere completata prima di approvare o elaborare un prelievo.',
  ],
  pendingDescription: [
    'Your withdrawal is awaiting identity verification. Your case team is reviewing your account and will contact you if further information is needed. No withdrawal will be processed until verification is complete.',
    'Votre retrait est en attente de vérification d’identité. Votre équipe examine votre compte et vous contactera si des informations sont nécessaires. Aucun retrait ne sera traité avant la fin de la vérification.',
    'Ihre Auszahlung wartet auf die Identitätsprüfung. Ihr Betreuungsteam prüft Ihr Konto und meldet sich bei weiterem Informationsbedarf. Bis zum Abschluss wird keine Auszahlung bearbeitet.',
    'Il prelievo è in attesa della verifica dell’identità. Il team sta esaminando il tuo account e ti contatterà se servono altre informazioni. Nessun prelievo verrà elaborato prima del completamento della verifica.',
  ],
  verifiedDescription: [
    'Your case team has verified your identity. Withdrawal requests remain subject to a separate payment review and approval.',
    'Votre équipe a vérifié votre identité. Les demandes de retrait restent soumises à un examen et une approbation distincts.',
    'Ihr Betreuungsteam hat Ihre Identität bestätigt. Auszahlungsanträge werden weiterhin gesondert geprüft und genehmigt.',
    'Il team ha verificato la tua identità. Le richieste di prelievo restano soggette a una revisione e approvazione separate.',
  ],
  rejectedDescription: [
    'Your identity review requires further information. Follow your case team’s instructions below or contact them through Messages. Withdrawals remain on hold until your identity is verified.',
    'Des informations supplémentaires sont nécessaires. Suivez les instructions de votre équipe ci-dessous ou contactez-la via Messages. Les retraits restent suspendus jusqu’à la vérification de votre identité.',
    'Für Ihre Identitätsprüfung werden weitere Informationen benötigt. Folgen Sie den Hinweisen unten oder kontaktieren Sie Ihr Team über Nachrichten. Auszahlungen bleiben bis zur Bestätigung gesperrt.',
    'Servono ulteriori informazioni per la verifica dell’identità. Segui le istruzioni del team qui sotto o contattalo tramite Messaggi. I prelievi restano sospesi fino alla verifica dell’identità.',
  ],
  teamMessage: ['Message from your case team', 'Message de votre équipe', 'Nachricht Ihres Betreuungsteams', 'Messaggio del team'],
  contact: ['Contact your case team', 'Contacter votre équipe', 'Betreuungsteam kontaktieren', 'Contatta il team'],
  requestedAt: ['Review requested', 'Vérification demandée', 'Prüfung angefordert', 'Verifica richiesta'],
  reviewedAt: ['Last reviewed', 'Dernier examen', 'Zuletzt geprüft', 'Ultima revisione'],
  manualReview: ['Manual review · managed in CRM', 'Vérification manuelle · gérée dans le CRM', 'Manuelle Prüfung · im CRM verwaltet', 'Verifica manuale · gestita nel CRM'],
  crmNotRequested: [
    'No identity review has been requested for this client. A withdrawal request starts one automatically, or you can start a review here.',
    'Aucune vérification n’a été demandée pour ce client. Une demande de retrait la déclenche automatiquement, ou vous pouvez la démarrer ici.',
    'Für diesen Kunden wurde noch keine Identitätsprüfung angefordert. Ein Auszahlungsantrag startet sie automatisch; Sie können sie auch hier starten.',
    'Non è stata richiesta una verifica per questo cliente. Una richiesta di prelievo la avvia automaticamente, oppure puoi avviarla qui.',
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
    'Explain what the client needs to correct. This message appears at the top of their dashboard. Withdrawals remain on hold.',
    'Expliquez les corrections nécessaires. Ce message s’affiche en haut du tableau de bord du client. Les retraits restent suspendus.',
    'Erklären Sie die erforderlichen Korrekturen. Diese Nachricht erscheint oben im Kunden-Dashboard. Auszahlungen bleiben gesperrt.',
    'Spiega quali correzioni deve apportare il cliente. Il messaggio appare in alto nella sua dashboard. I prelievi restano sospesi.',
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
