import { useLanguage } from '@/contexts/LanguageContext';

const messages = {
  deleteSelected: ['Delete selected', 'Supprimer la sélection', 'Auswahl löschen', 'Elimina selezionati'],
  selected: ['{count} selected', '{count} sélectionné(s)', '{count} ausgewählt', '{count} selezionati'],
  selectPage: ['Select users on this page', 'Sélectionner les utilisateurs de cette page', 'Benutzer auf dieser Seite auswählen', 'Seleziona utenti in questa pagina'],
  selectUser: ['Select {name}', 'Sélectionner {name}', '{name} auswählen', 'Seleziona {name}'],
  selectAll: ['Select all {count} matching users', 'Sélectionner les {count} utilisateurs correspondants', 'Alle {count} passenden Benutzer auswählen', 'Seleziona tutti i {count} utenti corrispondenti'],
  clear: ['Clear selection', 'Effacer la sélection', 'Auswahl aufheben', 'Annulla selezione'],
  title: ['Delete {count} users permanently?', 'Supprimer définitivement {count} utilisateurs ?', '{count} Benutzer endgültig löschen?', 'Eliminare definitivamente {count} utenti?'],
  description: [
    'The accounts listed below and all their associated data will be permanently deleted. This action cannot be undone.',
    'Les comptes ci-dessous et toutes leurs données associées seront définitivement supprimés. Cette action est irréversible.',
    'Die unten aufgeführten Konten und alle zugehörigen Daten werden endgültig gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.',
    'Gli account elencati e tutti i dati associati saranno eliminati definitivamente. Questa operazione è irreversibile.',
  ],
  confirm: ['Delete permanently ({count})', 'Supprimer définitivement ({count})', 'Endgültig löschen ({count})', 'Elimina definitivamente ({count})'],
  progress: ['Deleting users: {completed} of {count}', 'Suppression : {completed} sur {count}', 'Benutzer werden gelöscht: {completed} von {count}', 'Eliminazione utenti: {completed} di {count}'],
  success: ['{count} users deleted', '{count} utilisateurs supprimés', '{count} Benutzer gelöscht', '{count} utenti eliminati'],
  failed: [
    '{count} users could not be deleted. They remain selected. Review the errors below and retry.',
    '{count} utilisateurs n’ont pas pu être supprimés et restent sélectionnés. Consultez les erreurs ci-dessous et réessayez.',
    '{count} Benutzer konnten nicht gelöscht werden und bleiben ausgewählt. Prüfen Sie die Fehler und versuchen Sie es erneut.',
    'Impossibile eliminare {count} utenti. Rimangono selezionati. Controlla gli errori e riprova.',
  ],
} as const;

export function useBulkDeleteContent() {
  const { language } = useLanguage();
  const index = { en: 0, fr: 1, de: 2, it: 3 }[language];
  return (key: keyof typeof messages, values: Record<string, string | number> = {}) =>
    messages[key][index].replace(/\{(\w+)\}/g, (placeholder, name: string) => String(values[name] ?? placeholder));
}
