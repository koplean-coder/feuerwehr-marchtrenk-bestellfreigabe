-- ============ 1) Problemmeldungen: Status "Im Test" + Rückmeldung des Melders ============
ALTER TABLE public.problem_reports DROP CONSTRAINT IF EXISTS problem_reports_status_check;
ALTER TABLE public.problem_reports ADD CONSTRAINT problem_reports_status_check
  CHECK (status = ANY (ARRAY['open','in_progress','testing','resolved','wont_fix']));

ALTER TABLE public.problem_reports
  ADD COLUMN IF NOT EXISTS tester_feedback TEXT,
  ADD COLUMN IF NOT EXISTS tester_feedback_result TEXT CHECK (tester_feedback_result IN ('works','not_yet')),
  ADD COLUMN IF NOT EXISTS tester_feedback_at TIMESTAMPTZ;

-- Melder darf NUR auf eine Meldung "Im Test" antworten (-> Behoben oder Offen)
CREATE POLICY "Reporter can respond to testing reports"
ON public.problem_reports FOR UPDATE TO authenticated
USING (created_by = (SELECT auth.uid()) AND status = 'testing')
WITH CHECK (created_by = (SELECT auth.uid()) AND status IN ('resolved','open'));

-- Schutz: Nicht-Admins dürfen dabei keine anderen Felder verändern
CREATE OR REPLACE FUNCTION public.guard_problem_report_reporter_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','kommandant')) THEN
    RETURN NEW;
  END IF;
  IF OLD.status <> 'testing' OR NEW.status NOT IN ('resolved','open') THEN
    RAISE EXCEPTION 'Rückmeldung nur für Meldungen im Status "Im Test" möglich';
  END IF;
  IF NEW.title IS DISTINCT FROM OLD.title
     OR NEW.description IS DISTINCT FROM OLD.description
     OR NEW.priority IS DISTINCT FROM OLD.priority
     OR NEW.admin_notes IS DISTINCT FROM OLD.admin_notes
     OR NEW.screenshot_url IS DISTINCT FROM OLD.screenshot_url
     OR NEW.page_url IS DISTINCT FROM OLD.page_url
     OR NEW.browser_info IS DISTINCT FROM OLD.browser_info
     OR NEW.console_logs IS DISTINCT FROM OLD.console_logs
     OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Als Melder kann nur die Test-Rückmeldung gespeichert werden';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_problem_report_reporter_update ON public.problem_reports;
CREATE TRIGGER trg_guard_problem_report_reporter_update
BEFORE UPDATE ON public.problem_reports
FOR EACH ROW EXECUTE FUNCTION public.guard_problem_report_reporter_update();

-- ============ 2) Auszahlungsanweisungen: Vorschuss-Kennzeichen + Erinnerung ============
ALTER TABLE public.payment_orders
  ADD COLUMN IF NOT EXISTS is_advance BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS advance_reminder_sent_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_payment_orders_open_advances
  ON public.payment_orders (status, paid_at) WHERE is_advance = true;