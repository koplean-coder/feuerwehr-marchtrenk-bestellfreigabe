## Offener Punkt (zurückgestellt, nach Rollen-/Funktionstests)
- **Funktionen durchklicken (Browser-Test):** Für Funktionen mit Sonderrechten je ein QA-Testkonto anlegen und die Seiten wirklich durchklicken:
  - Kommandomitglied (Abstimmungen, Umlaufbeschlüsse)
  - Kassier-Stv (Freigaben, Verpflegungsgeld, Beträge bestätigen)
  - Schriftführer-Stv (Sitzungen, Protokoll, Beschluss-Register)
  - Erweitertes Kommando (Sitzungen, Freigaben, Formulare)
  - Lieferanten erfassen (Lieferant anlegen/bearbeiten)
  - Modul-Funktion z. B. Gruppenkommandant (Bestellungen, Formulare, Freigaben)
  - Reine Sitzungsfunktionen (Atemschutzwart, Zeugwart, Zugskommandant, Jugendwart) brauchen keinen eigenen Durchklick.

## Offener Punkt (DB-Lücke, noch nicht entschieden)
- **Insert-Regel für Kommandoabstimmungen (`command_decisions`)** auf Datenbankebene auf denselben Kreis wie im UI einschränken: Kommandomitglied (Funktion), Kommandant, Kdt-Stv, Erweitertes Kommando, Admin. Aktuell erlaubt die Policy mehr Rollen als die Oberfläche.

## Erledigt
- [x] Bestellungen: Button „Klärung ausständig“ bei Status „Warten auf KDT“ (nur Kommandant, Kdt-Stv, Admin; Notizen mit Name/Datum, Verlauf, strikt nur für diesen Kreis sichtbar)
- [x] Beschlussregister: „Stornieren“ für Kommandant, Kdt-Stv, Admin mit Pflichtgrund, Verlauf, Wasserzeichen „STORNIERT“ im Dokument; stornierte Einträge unter „Alle Status“ sichtbar
- [x] Kommandoabstimmung: Vorschau folgt automatisch dem Beschlusspunkt, in dem gerade geschrieben wird

## Offener Punkt (Veranstaltungen Teil B – nach Freigabe der Migration)
- **Oberfläche zu Teil B:** Stellvertretung pro Bereich, Vertraulichkeit, „am Aushang zeigen“, Bereichsmitglieder anfragen/bestätigen, Telefonnummern mit Zustimmung, Verlauf mit Bereichsbezug, Übersicht über `event_bereich_uebersicht`.
- **Vorlagen kopieren / „Als Vorlage speichern“:** das neue Feld `confidential` mit übernehmen (Kassa und Sponsoring sind in den Vorlagen bereits vertraulich).
- **Bereichs-Stellvertretung in der Bereichsverwaltung** auswählbar machen.
