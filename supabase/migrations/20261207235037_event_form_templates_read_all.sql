-- Gespeicherte Formular-Vorlagen sind für alle angemeldeten Benutzer lesbar (Bearbeiten/Löschen bleibt beim Ersteller bzw. Admin/Kommandant)
CREATE POLICY "Authenticated users can view all templates"
ON public.event_form_templates
FOR SELECT
TO authenticated
USING (true);