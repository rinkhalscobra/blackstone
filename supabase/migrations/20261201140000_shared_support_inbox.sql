-- A null recipient represents the shared support inbox, not a particular agent.
ALTER TABLE public.messages ALTER COLUMN recipient_id DROP NOT NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime'
                     AND schemaname = 'public' AND tablename = 'messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END;
$$;

CREATE FUNCTION public.can_manage_support_conversation(p_customer_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.profiles customer
    WHERE customer.id = p_customer_id AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR ((public.has_role(auth.uid(), 'group_admin'::public.app_role)
           OR public.has_role(auth.uid(), 'supervisor'::public.app_role))
          AND public.is_same_group(auth.uid(), customer.id))
      OR (public.has_role(auth.uid(), 'agent'::public.app_role)
          AND customer.assigned_to = auth.uid())
    )
  );
$$;

CREATE FUNCTION public.can_read_support_conversation(p_customer_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    auth.uid() = p_customer_id
    OR public.can_manage_support_conversation(p_customer_id)
  );
$$;

REVOKE ALL ON FUNCTION public.can_manage_support_conversation(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_read_support_conversation(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_support_conversation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_support_conversation(uuid) TO authenticated;

-- Replace participant-based access: a former agent must lose access after reassignment.
DROP POLICY IF EXISTS "Users can view their own messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
DROP POLICY IF EXISTS "Users can update read status" ON public.messages;
DROP POLICY IF EXISTS "Staff can view messages" ON public.messages;
DROP POLICY IF EXISTS "Staff can send messages" ON public.messages;
DROP POLICY IF EXISTS "Admins can view all messages" ON public.messages;
DROP POLICY IF EXISTS "Supervisors can view group messages" ON public.messages;
DROP POLICY IF EXISTS "Agents can view assigned customer messages" ON public.messages;
DROP POLICY IF EXISTS "Admins can send messages" ON public.messages;
DROP POLICY IF EXISTS "Supervisors can send messages to group members" ON public.messages;
DROP POLICY IF EXISTS "Agents can send messages to assigned customers" ON public.messages;
DROP POLICY IF EXISTS "Group Admins can view group messages" ON public.messages;
DROP POLICY IF EXISTS "Group Admins can send messages to group members" ON public.messages;

CREATE POLICY "Support conversations follow the customer hierarchy"
ON public.messages FOR SELECT TO authenticated
USING (public.can_read_support_conversation(conversation_id));

CREATE POLICY "Customers contact support and authorized staff reply"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid() AND is_read IS NOT TRUE AND (
    (conversation_id = auth.uid() AND recipient_id IS NULL)
    OR (public.can_manage_support_conversation(conversation_id)
        AND recipient_id = conversation_id)
  )
);

CREATE POLICY "Participants mark incoming support messages as read"
ON public.messages FOR UPDATE TO authenticated
USING (
  (conversation_id = auth.uid() AND recipient_id = auth.uid() AND sender_id <> auth.uid())
  OR (public.can_manage_support_conversation(conversation_id) AND sender_id = conversation_id)
)
WITH CHECK (
  (conversation_id = auth.uid() AND recipient_id = auth.uid() AND sender_id <> auth.uid())
  OR (public.can_manage_support_conversation(conversation_id) AND sender_id = conversation_id)
);

CREATE FUNCTION public.protect_support_message_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF (to_jsonb(NEW) - 'is_read') IS DISTINCT FROM (to_jsonb(OLD) - 'is_read')
     OR NEW.is_read IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Only marking incoming messages as read is allowed' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_support_message_update_trg
BEFORE UPDATE ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.protect_support_message_update();

CREATE INDEX messages_support_unread_idx ON public.messages(conversation_id)
WHERE is_read = false AND sender_id = conversation_id;

CREATE FUNCTION public.get_support_inbox()
RETURNS TABLE (
  conversation_id uuid, first_name text, last_name text, email text,
  last_message text, last_message_at timestamptz, unread_count bigint
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  WITH latest AS (
    SELECT DISTINCT ON (message.conversation_id)
      message.conversation_id, message.content, message.created_at
    FROM public.messages message
    WHERE public.can_manage_support_conversation(message.conversation_id)
    ORDER BY message.conversation_id, message.created_at DESC, message.id DESC
  ), unread AS (
    SELECT message.conversation_id, count(*) AS total
    FROM public.messages message
    WHERE message.is_read = false AND message.sender_id = message.conversation_id
      AND public.can_manage_support_conversation(message.conversation_id)
    GROUP BY message.conversation_id
  )
  SELECT latest.conversation_id, customer.first_name, customer.last_name, customer.email,
    latest.content, latest.created_at, coalesce(unread.total, 0)
  FROM latest JOIN public.profiles customer ON customer.id = latest.conversation_id
  LEFT JOIN unread ON unread.conversation_id = latest.conversation_id
  ORDER BY latest.created_at DESC, latest.conversation_id;
$$;
REVOKE ALL ON FUNCTION public.get_support_inbox() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_support_inbox() TO authenticated;

-- Attachments inherit conversation access, including staff replies to clients.
CREATE FUNCTION public.message_has_attachment(p_attachment text, p_path text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
BEGIN
  IF p_attachment = p_path THEN RETURN true; END IF;
  RETURN coalesce(jsonb_typeof(p_attachment::jsonb) = 'array' AND p_attachment::jsonb ? p_path, false);
EXCEPTION WHEN invalid_text_representation THEN
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.message_has_attachment(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.message_has_attachment(text, text) TO authenticated;

DROP POLICY IF EXISTS "Users can view attachments they sent or received" ON storage.objects;
CREATE POLICY "Support attachments follow conversation access"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'chat-attachments' AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1 FROM public.messages message
      WHERE public.can_read_support_conversation(message.conversation_id)
        AND public.message_has_attachment(message.attachment_url, name)
    )
  )
);
DROP POLICY IF EXISTS "Users can upload their own attachments" ON storage.objects;
CREATE POLICY "Users upload support attachments in their own folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'chat-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

NOTIFY pgrst, 'reload schema';
