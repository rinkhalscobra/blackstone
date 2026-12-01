import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useAuth } from '@/hooks/useAuth';
import { useSupportContent } from '@/i18n/support';

const MessagesPage = () => {
  const { user } = useAuth();
  const p = useSupportContent();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{p('title')}</h1>
          <p className="text-muted-foreground">{p('subtitle')}</p>
        </div>
        {user && <ChatWindow
          key={user.id}
          conversationId={user.id}
          recipientId={null}
          recipientName={p('team')}
          className="h-[calc(100vh-240px)] min-h-[500px]"
        />}
      </div>
    </DashboardLayout>
  );
};

export default MessagesPage;
