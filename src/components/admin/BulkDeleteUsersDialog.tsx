import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBulkDeleteContent } from '@/i18n/bulkDelete';
import { useToast } from '@/hooks/use-toast';
import { deleteUsers, type UserDeletionFailure } from '@/services/deleteUsers';

interface DeletableUser {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
}

interface BulkDeleteUsersDialogProps {
  users: DeletableUser[];
  callerId: string;
  onDeleted: (userIds: string[]) => void;
}

export function BulkDeleteUsersDialog({ users, callerId, onDeleted }: BulkDeleteUsersDialogProps) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [failures, setFailures] = useState<UserDeletionFailure[]>([]);
  const { t } = useLanguage();
  const p = useBulkDeleteContent();
  const { toast } = useToast();

  const handleDelete = async () => {
    if (isDeleting || users.length === 0) return;
    const targets = users.map(user => user.id);
    setIsDeleting(true);
    setFailures([]);
    setProgress({ completed: 0, total: targets.length });
    try {
      const result = await deleteUsers(targets, callerId, completed => setProgress({ completed, total: targets.length }));
      setFailures(result.failures);
      if (result.deletedIds.length) {
        toast({ title: p('success', { count: result.deletedIds.length }) });
        onDeleted(result.deletedIds);
      }
      if (result.failures.length === 0) setOpen(false);
    } catch (error: unknown) {
      toast({ title: t('common.error'), description: error instanceof Error ? error.message : t('common.error'), variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={next => {
      if (isDeleting) return;
      setOpen(next);
      if (!next) setFailures([]);
    }}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm" disabled={users.length === 0}>
          <Trash2 className="h-4 w-4" />{p('deleteSelected')} ({users.length})
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{p('title', { count: users.length })}</AlertDialogTitle>
          <AlertDialogDescription>{p('description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="max-h-60 space-y-3 overflow-y-auto rounded-lg border border-border p-3 text-sm">
          {users.map(user => (
            <li key={user.id} className="min-w-0 break-words">
              <p className="font-medium">{`${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || user.id}</p>
              {user.email && <p className="text-muted-foreground">{user.email}</p>}
              {failures.find(failure => failure.userId === user.id) && (
                <p className="mt-1 text-destructive">{failures.find(failure => failure.userId === user.id)?.message}</p>
              )}
            </li>
          ))}
        </ul>
        {failures.length > 0 && <p role="alert" className="text-sm text-destructive">{p('failed', { count: failures.length })}</p>}
        {isDeleting && <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{p('progress', { completed: progress.completed, count: progress.total })}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>{t('common.cancel')}</AlertDialogCancel>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting || users.length === 0}>
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isDeleting ? p('progress', { completed: progress.completed, count: progress.total }) : p('confirm', { count: users.length })}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
