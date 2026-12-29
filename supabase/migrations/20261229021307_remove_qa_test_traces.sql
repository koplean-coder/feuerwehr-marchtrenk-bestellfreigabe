-- QA-Testspuren entfernen: alle Daten der QA-Testkonten (qa-*@example.com) und die Testkonten selbst
DO $$
DECLARE
  r record;
  qa_ids uuid[];
BEGIN
  SELECT array_agg(id) INTO qa_ids FROM public.profiles WHERE email ILIKE 'qa-%@example.com';
  IF qa_ids IS NULL THEN
    RETURN;
  END IF;

  -- 1) Zeilen, die über profiles auf die QA-Konten verweisen
  FOR r IN
    SELECT con.conrelid::regclass::text AS tbl, a.attname AS col
    FROM pg_constraint con
    JOIN pg_namespace n ON n.oid = con.connamespace
    JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = ANY(con.conkey)
    WHERE con.contype = 'f' AND n.nspname = 'public' AND con.confrelid = 'public.profiles'::regclass
  LOOP
    EXECUTE format('DELETE FROM %s WHERE %I = ANY($1)', r.tbl, r.col) USING qa_ids;
  END LOOP;

  -- 2) Zeilen, die direkt auf die QA-Auth-Benutzer verweisen (inkl. profiles)
  FOR r IN
    SELECT con.conrelid::regclass::text AS tbl, a.attname AS col
    FROM pg_constraint con
    JOIN pg_namespace n ON n.oid = con.connamespace
    JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = ANY(con.conkey)
    WHERE con.contype = 'f' AND n.nspname = 'public' AND con.confrelid = 'auth.users'::regclass
  LOOP
    EXECUTE format('DELETE FROM %s WHERE %I = ANY($1)', r.tbl, r.col) USING qa_ids;
  END LOOP;

  -- 3) Testkonten selbst löschen
  DELETE FROM public.profiles WHERE id = ANY(qa_ids);
  DELETE FROM auth.users WHERE id = ANY(qa_ids);
END $$;