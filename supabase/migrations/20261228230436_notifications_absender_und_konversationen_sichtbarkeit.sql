-- 1) Benachrichtigungen: nur noch mit eigenem Absender einfügbar
DROP POLICY IF EXISTS "Users can send notifications to others" ON public.notifications;
CREATE POLICY "Users can send notifications to others" ON public.notifications FOR INSERT TO authenticated
WITH CHECK (sender_id = (SELECT auth.uid()));

-- 2) Konversationen: nur Ersteller oder Teilnehmer (Teilnehmer stehen im Schlüssel "Betreff::id1,id2")
DROP POLICY IF EXISTS "Users can view conversations" ON public.conversations;
CREATE POLICY "Users can view conversations" ON public.conversations FOR SELECT TO authenticated
USING (
  created_by = (SELECT auth.uid())
  OR conversation_key LIKE '%' || (SELECT auth.uid())::text || '%'
);
