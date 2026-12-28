-- ============ 1) HILFSFUNKTIONEN (nur boolean, SECURITY DEFINER, search_path fixiert) ============
CREATE OR REPLACE FUNCTION public.is_in_setting_users(p_key text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v text; arr jsonb;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RETURN false; END IF;
  SELECT s.value INTO v FROM public.settings s WHERE s.key = p_key;
  IF v IS NULL OR v = '' THEN RETURN false; END IF;
  BEGIN arr := v::jsonb; EXCEPTION WHEN others THEN RETURN false; END;
  IF jsonb_typeof(arr) <> 'array' THEN RETURN false; END IF;
  RETURN arr ? (SELECT auth.uid())::text;
END $$;

CREATE OR REPLACE FUNCTION public.is_role_in_setting(p_key text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v text; arr jsonb; r text; fns text[];
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RETURN false; END IF;
  SELECT s.value INTO v FROM public.settings s WHERE s.key = p_key;
  IF v IS NULL OR v = '' THEN RETURN false; END IF;
  BEGIN arr := v::jsonb; EXCEPTION WHEN others THEN RETURN false; END;
  IF jsonb_typeof(arr) <> 'array' THEN RETURN false; END IF;
  SELECT p.role::text, p.functions INTO r, fns FROM public.profiles p WHERE p.id = (SELECT auth.uid());
  IF r IS NOT NULL AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(arr) e WHERE lower(e) = lower(r)) THEN RETURN true; END IF;
  IF fns IS NOT NULL AND EXISTS (SELECT 1 FROM unnest(fns) fn WHERE EXISTS (SELECT 1 FROM jsonb_array_elements_text(arr) e WHERE lower(e) = lower(fn))) THEN RETURN true; END IF;
  RETURN false;
END $$;

CREATE OR REPLACE FUNCTION public.ist_rental_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.ist_kommandant_oder_admin() OR public.is_in_setting_users('rental_items_admin_users');
$$;

CREATE OR REPLACE FUNCTION public.ist_orders_viewer()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant') OR p.functions && ARRAY['kassier','kassier_stv','kommandomitglied']))
    OR public.is_in_setting_users('all_orders_view_users');
$$;

CREATE OR REPLACE FUNCTION public.ist_freigaben_viewer()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant') OR p.functions && ARRAY['kassier','kassier_stv']))
    OR public.is_in_setting_users('freigaben_view_users');
$$;

CREATE OR REPLACE FUNCTION public.ist_antragsformulare_viewer()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant') OR p.functions && ARRAY['kassier','kassier_stv']))
    OR public.is_in_setting_users('antragsformulare_view_users');
$$;

CREATE OR REPLACE FUNCTION public.ist_ideas_pool_viewer()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','kommandant'))
    OR public.is_in_setting_users('ideas_pool_view_users');
$$;

CREATE OR REPLACE FUNCTION public.ist_sitzungen_viewer()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.is_role_in_setting('sitzungen_view_roles') OR public.can_view_meetings();
$$;

CREATE OR REPLACE FUNCTION public.ist_beschluss_register_viewer()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.is_role_in_setting('beschluss_register_view_roles') OR public.ist_beschluss_kommando();
$$;

GRANT EXECUTE ON FUNCTION public.is_in_setting_users(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_role_in_setting(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_rental_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_orders_viewer() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_freigaben_viewer() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_antragsformulare_viewer() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_ideas_pool_viewer() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_sitzungen_viewer() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_beschluss_register_viewer() TO authenticated;

-- ============ 2) PROFILES: Schutz privilegierter Felder ============
CREATE OR REPLACE FUNCTION public.profiles_guard_privileged()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_privileged boolean;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RETURN NEW; END IF;
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','kommandant')) INTO v_privileged;
  IF v_privileged THEN RETURN NEW; END IF;
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.functions IS DISTINCT FROM OLD.functions
     OR NEW.access_level IS DISTINCT FROM OLD.access_level
     OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Keine Berechtigung: Rolle, Funktionen, Zugriffsstufe oder Aktivstatus dürfen nur von Admin oder Kommandant geändert werden';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS profiles_guard_privileged ON public.profiles;
CREATE TRIGGER profiles_guard_privileged BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_privileged();

-- ============ 3) ZAHLUNGSANWEISUNGEN ============
DROP POLICY IF EXISTS "payment_orders_update" ON public.payment_orders;
CREATE POLICY "payment_orders_update" ON public.payment_orders FOR UPDATE TO authenticated
USING (
  (created_by = (SELECT auth.uid()) AND status IN ('draft','submitted','rejected'))
  OR public.ist_antrag_genehmiger() OR public.ist_freigaben_viewer()
)
WITH CHECK (
  (created_by = (SELECT auth.uid()) AND status IN ('draft','submitted','rejected'))
  OR public.ist_antrag_genehmiger() OR public.ist_freigaben_viewer()
);
DROP POLICY IF EXISTS "payment_orders_select" ON public.payment_orders;
CREATE POLICY "payment_orders_select" ON public.payment_orders FOR SELECT TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_antrag_genehmiger() OR public.ist_freigaben_viewer() OR public.ist_orders_viewer());

-- ============ 4) ABRECHNUNGEN ============
DROP POLICY IF EXISTS "Benutzer können alle Abrechnungen sehen" ON public.expense_reports;
CREATE POLICY "Benutzer können alle Abrechnungen sehen" ON public.expense_reports FOR SELECT TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_freigaben_viewer() OR public.ist_antrag_genehmiger());
DROP POLICY IF EXISTS "Benutzer können alle Positionen sehen" ON public.expense_report_items;
CREATE POLICY "Benutzer können alle Positionen sehen" ON public.expense_report_items FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.expense_reports er WHERE er.id = expense_report_items.expense_report_id));
DROP POLICY IF EXISTS "Benutzer können alle Verknüpfungen sehen" ON public.expense_report_payment_orders;
CREATE POLICY "Benutzer können alle Verknüpfungen sehen" ON public.expense_report_payment_orders FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.expense_reports er WHERE er.id = expense_report_payment_orders.expense_report_id));

-- ============ 5) VERLEIH (Artikel + Verträge) ============
DROP POLICY IF EXISTS "rental_items_select_authenticated" ON public.rental_items;
DROP POLICY IF EXISTS "rental_items_insert_authenticated" ON public.rental_items;
DROP POLICY IF EXISTS "rental_items_update_authenticated" ON public.rental_items;
DROP POLICY IF EXISTS "rental_items_delete_authenticated" ON public.rental_items;
CREATE POLICY "rental_items_select_authenticated" ON public.rental_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "rental_items_insert_authenticated" ON public.rental_items FOR INSERT TO authenticated WITH CHECK (public.ist_rental_admin());
CREATE POLICY "rental_items_update_authenticated" ON public.rental_items FOR UPDATE TO authenticated USING (public.ist_rental_admin()) WITH CHECK (public.ist_rental_admin());
CREATE POLICY "rental_items_delete_authenticated" ON public.rental_items FOR DELETE TO authenticated USING (public.ist_rental_admin());

DROP POLICY IF EXISTS "Authenticated users can view all rental contracts" ON public.rental_contracts;
DROP POLICY IF EXISTS "rental_contracts_select_authenticated" ON public.rental_contracts;
DROP POLICY IF EXISTS "Authenticated users can create rental contracts" ON public.rental_contracts;
DROP POLICY IF EXISTS "rental_contracts_insert_authenticated" ON public.rental_contracts;
DROP POLICY IF EXISTS "Authenticated users can update rental contracts" ON public.rental_contracts;
DROP POLICY IF EXISTS "rental_contracts_update_authenticated" ON public.rental_contracts;
CREATE POLICY "rental_contracts_select_authenticated" ON public.rental_contracts FOR SELECT TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_rental_admin());
CREATE POLICY "rental_contracts_insert_authenticated" ON public.rental_contracts FOR INSERT TO authenticated
WITH CHECK (created_by = (SELECT auth.uid()) OR public.ist_rental_admin());
CREATE POLICY "rental_contracts_update_authenticated" ON public.rental_contracts FOR UPDATE TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_rental_admin())
WITH CHECK (created_by = (SELECT auth.uid()) OR public.ist_rental_admin());

-- ============ 6) SITZUNGEN: TAGESORDNUNGSPUNKTE ============
DROP POLICY IF EXISTS "Authenticated users can insert agenda items" ON public.meeting_agenda_items;
DROP POLICY IF EXISTS "Authenticated users can update agenda items" ON public.meeting_agenda_items;
DROP POLICY IF EXISTS "Authenticated users can delete agenda items" ON public.meeting_agenda_items;
CREATE POLICY "Authenticated users can insert agenda items" ON public.meeting_agenda_items FOR INSERT TO authenticated
WITH CHECK (public.can_manage_meetings() OR submitted_by = (SELECT auth.uid()));
CREATE POLICY "Authenticated users can update agenda items" ON public.meeting_agenda_items FOR UPDATE TO authenticated
USING (public.can_manage_meetings() OR submitted_by = (SELECT auth.uid()))
WITH CHECK (public.can_manage_meetings() OR submitted_by = (SELECT auth.uid()));
CREATE POLICY "Authenticated users can delete agenda items" ON public.meeting_agenda_items FOR DELETE TO authenticated
USING (public.can_manage_meetings() OR submitted_by = (SELECT auth.uid()));

-- ============ 7) KOMMANDOBESCHLÜSSE: SICHTBARKEIT ============
DROP POLICY IF EXISTS "command_decisions_select" ON public.command_decisions;
CREATE POLICY "command_decisions_select" ON public.command_decisions FOR SELECT TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_beschluss_register_viewer());
DROP POLICY IF EXISTS "command_decision_items_select" ON public.command_decision_items;
CREATE POLICY "command_decision_items_select" ON public.command_decision_items FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.command_decisions cd WHERE cd.id = command_decision_items.decision_id));
DROP POLICY IF EXISTS "command_decision_votes_select" ON public.command_decision_votes;
CREATE POLICY "command_decision_votes_select" ON public.command_decision_votes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.command_decisions cd WHERE cd.id = command_decision_votes.decision_id));
DROP POLICY IF EXISTS "command_decision_vote_history_select" ON public.command_decision_vote_history;
CREATE POLICY "command_decision_vote_history_select" ON public.command_decision_vote_history FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.command_decisions cd WHERE cd.id = command_decision_vote_history.decision_id));
DROP POLICY IF EXISTS "command_decision_item_votes_select" ON public.command_decision_item_votes;
CREATE POLICY "command_decision_item_votes_select" ON public.command_decision_item_votes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.command_decision_items i JOIN public.command_decisions cd ON cd.id = i.decision_id WHERE i.id = command_decision_item_votes.item_id));
DROP POLICY IF EXISTS "command_decision_item_vote_history_select" ON public.command_decision_item_vote_history;
CREATE POLICY "command_decision_item_vote_history_select" ON public.command_decision_item_vote_history FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.command_decision_items i JOIN public.command_decisions cd ON cd.id = i.decision_id WHERE i.id = command_decision_item_vote_history.item_id));

-- ============ 8) VOTE-HISTORIE: SCHREIBEN NUR FÜR EIGENE STIMME ============
DROP POLICY IF EXISTS "command_decision_vote_history_insert" ON public.command_decision_vote_history;
CREATE POLICY "command_decision_vote_history_insert" ON public.command_decision_vote_history FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "command_decision_item_vote_history_insert" ON public.command_decision_item_vote_history;
CREATE POLICY "command_decision_item_vote_history_insert" ON public.command_decision_item_vote_history FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

-- ============ 9) PUSH-ABOS ============
DROP POLICY IF EXISTS "Service role can read all subscriptions" ON public.push_subscriptions;

-- ============ 10) LIEFERANTEN ============
DROP POLICY IF EXISTS "Lieferanten erstellbar für alle authentifizierten Benutzer" ON public.suppliers;
CREATE POLICY "Lieferanten erstellbar für alle authentifizierten Benutzer" ON public.suppliers FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','bereichsleiter','kommandant')));
DROP POLICY IF EXISTS "Authenticated users can insert supplier contacts" ON public.supplier_contacts;
CREATE POLICY "Authenticated users can insert supplier contacts" ON public.supplier_contacts FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','bereichsleiter','kommandant')));
DROP POLICY IF EXISTS "Authenticated users can update supplier contacts" ON public.supplier_contacts;
CREATE POLICY "Authenticated users can update supplier contacts" ON public.supplier_contacts FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','bereichsleiter','kommandant')))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','bereichsleiter','kommandant')));
DROP POLICY IF EXISTS "Authenticated users can delete supplier contacts" ON public.supplier_contacts;
CREATE POLICY "Authenticated users can delete supplier contacts" ON public.supplier_contacts FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','bereichsleiter','kommandant')));
DROP POLICY IF EXISTS "Managers can create supplier documents" ON public.supplier_documents;
CREATE POLICY "Managers can create supplier documents" ON public.supplier_documents FOR INSERT TO authenticated
WITH CHECK (uploaded_by = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin','bereichsleiter','kommandant')));

-- ============ 11) BENACHRICHTIGUNGEN ============
DROP POLICY IF EXISTS "Benachrichtigungen erstellbar für authentifizierte Benutzer" ON public.notifications;
DROP POLICY IF EXISTS "Users can send notifications to others" ON public.notifications;
CREATE POLICY "Users can send notifications to others" ON public.notifications FOR INSERT TO authenticated
WITH CHECK (sender_id = (SELECT auth.uid()) OR sender_id IS NULL);

-- ============ 12) AUFGABEN & PROBLEMMELDUNGEN ============
DROP POLICY IF EXISTS "Authenticated users can insert tasks" ON public.todo_tasks;
CREATE POLICY "Authenticated users can insert tasks" ON public.todo_tasks FOR INSERT TO authenticated
WITH CHECK (created_by = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users can create problem reports" ON public.problem_reports;
CREATE POLICY "Users can create problem reports" ON public.problem_reports FOR INSERT TO authenticated
WITH CHECK (created_by = (SELECT auth.uid()));

-- ============ 13) BESTELLUNGEN ============
DROP POLICY IF EXISTS "Bestellungen lesbar für authentifizierte Benutzer" ON public.orders;
CREATE POLICY "Bestellungen lesbar für authentifizierte Benutzer" ON public.orders FOR SELECT TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_orders_viewer() OR public.ist_antrag_genehmiger());
DROP POLICY IF EXISTS "Authenticated users can view attachments" ON public.order_attachments;
CREATE POLICY "Authenticated users can view attachments" ON public.order_attachments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_attachments.order_id));
DROP POLICY IF EXISTS "History lesbar für authentifizierte Benutzer" ON public.order_history;
CREATE POLICY "History lesbar für authentifizierte Benutzer" ON public.order_history FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_history.order_id));
DROP POLICY IF EXISTS "Users can view all votes" ON public.order_votes;
CREATE POLICY "Users can view all votes" ON public.order_votes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_votes.order_id));
DROP POLICY IF EXISTS "min_order_value_requests_select" ON public.min_order_value_requests;
CREATE POLICY "min_order_value_requests_select" ON public.min_order_value_requests FOR SELECT TO authenticated
USING (requested_by = (SELECT auth.uid()) OR public.ist_orders_viewer() OR public.ist_antrag_genehmiger());

-- ============ 14) IDEEN-POOL ============
DROP POLICY IF EXISTS "Anyone can view ideas" ON public.ideas;
CREATE POLICY "Anyone can view ideas" ON public.ideas FOR SELECT TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_ideas_pool_viewer());
DROP POLICY IF EXISTS "Anyone can view comments" ON public.idea_comments;
DROP POLICY IF EXISTS "Users can view all comments" ON public.idea_comments;
CREATE POLICY "Users can view all comments" ON public.idea_comments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.ideas i WHERE i.id = idea_comments.idea_id));
DROP POLICY IF EXISTS "Anyone can view idea images" ON public.idea_images;
CREATE POLICY "Anyone can view idea images" ON public.idea_images FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.ideas i WHERE i.id = idea_images.idea_id));
DROP POLICY IF EXISTS "Authenticated users can view polls" ON public.idea_polls;
CREATE POLICY "Authenticated users can view polls" ON public.idea_polls FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.ideas i WHERE i.id = idea_polls.idea_id));
DROP POLICY IF EXISTS "Anyone can view votes" ON public.idea_votes;
DROP POLICY IF EXISTS "Users can view all votes" ON public.idea_votes;
CREATE POLICY "Users can view all votes" ON public.idea_votes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.ideas i WHERE i.id = idea_votes.idea_id));
DROP POLICY IF EXISTS "Authenticated users can view vote logs" ON public.idea_vote_logs;
CREATE POLICY "Authenticated users can view vote logs" ON public.idea_vote_logs FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.ideas i WHERE i.id = idea_vote_logs.idea_id));
DROP POLICY IF EXISTS "Authenticated users can view image votes" ON public.idea_image_votes;
CREATE POLICY "Authenticated users can view image votes" ON public.idea_image_votes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.idea_images im JOIN public.ideas i ON i.id = im.idea_id WHERE im.id = idea_image_votes.image_id));
DROP POLICY IF EXISTS "Authenticated users can view poll votes" ON public.idea_poll_votes;
CREATE POLICY "Authenticated users can view poll votes" ON public.idea_poll_votes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.idea_polls ip JOIN public.ideas i ON i.id = ip.idea_id WHERE ip.id = idea_poll_votes.poll_id));
