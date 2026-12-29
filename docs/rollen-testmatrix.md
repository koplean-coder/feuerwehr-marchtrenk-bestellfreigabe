# Rollen-Testmatrix – FF Marchtrenk Portal

Ziel: Für jede Rolle wird die gesamte App geprüft – welche Module sichtbar/erreichbar sind,
ob jede freigegebene Funktion tatsächlich funktioniert und ob nichts fälschlich gesperrt oder offen ist.
Jeder Testfall wird pro Rolle mit einem eigenen Testkonto durchgeführt (ein QA-Lauf = ein Konto).

## Testkonten (je Rolle ein Konto)
| Rolle | Funktionen | Zweck |
|---|---|---|
| nutzer | – | Standardrechte aus Modul-Berechtigungen |
| mitglied | – | Standardrechte + Mitglieder-Sonderrechte |
| mitglied | kdt_stellvertreter | Vertretung Kommandant (Genehmigungen, Freigaben) |
| mitglied | schriftfuehrer | Sitzungen, Protokolle, Beschlüsse |
| mitglied | kassier | Freigaben, Auszahlungen, Kassier-Übersicht |
| admin | – | Vollzugriff, Einstellungen, Benutzerverwaltung |

## 1. Rolle „nutzer" (Standardrechte: Aufgaben, Ausgabenabrechnung, Beschlüsse, Formulare, Ideen-Pool, Teilnahme Veranstaltung)
Sichtbar/erreichbar: Dashboard, Bestellungen (nur wenn Modul bestellungen), Lieferanten (nur wenn Modul lieferanten), Formulare, Übersicht Freigaben (nur wenn Modul freigaben), Aufgaben, Beschlüsse (Kommandobeschlüsse), Beschluss-Register (nur wenn Rolle in beschluss_register_view_roles), Ideen-Pool, Sitzungen (nur wenn eingeladen/Rolle in sitzungen_view_roles), Anleitung.
Nicht sichtbar: Benutzer, Einstellungen, Online, Dokumentation.
Tests:
1. Dashboard lädt ohne Fehler; alle sichtbaren Menüpunkte öffnen ohne Fehlermeldung.
2. Aufgabe anlegen, erledigen, löschen.
3. Veranstaltungsteilnahme als Entwurf anlegen, bearbeiten, einreichen, zurückziehen.
4. Auszahlungsanweisung als Entwurf anlegen und einreichen (nur eigene sichtbar).
5. Idee einreichen und in der Liste sehen.
6. Bestellung anlegen (nur wenn Modul bestellungen) und in Detailansicht öffnen.
7. Direkte URL auf gesperrte Seiten (/benutzer, /einstellungen, /online, /dokumentation) leitet auf Dashboard um.
8. Keine fremden Anträge/Bestellungen sichtbar (RLS).

## 2. Rolle „mitglied" (ohne Zusatzfunktionen)
Sichtbar/erreichbar: wie nutzer, zusätzlich Formulare nur mit Freigabe (approved, Funktion, Admin/Kommandant oder Eintrag in antragsformulare_view_users), Übersicht Freigaben nur mit Freigabe, Beschluss-Register gemäß Setting, Sitzungen gemäß Setting/Einladung.
Tests:
1. Dashboard + alle sichtbaren Menüpunkte öffnen.
2. Formulare: je nach Freigabe sichtbar/gesperrt; Antrag anlegen/einreichen/zurückziehen funktioniert.
3. Aufgaben anlegen/erledigen.
4. Ideen-Pool gemäß Freigabe.
5. Gesperrte Seiten per URL nicht erreichbar.
6. Eigene Anträge/Bestellungen sichtbar, fremde nicht.

## 3. Funktion „Kdt-Stv" (mitglied + kdt_stellvertreter)
Sichtbar/erreichbar: zusätzlich Übersicht Freigaben (alle), Formulare, Genehmigen/Ablehnen von Veranstaltungsteilnahmen (nicht eigene), Auszahlungsanweisungen freigeben.
Tests:
1. Alle Freigaben sichtbar; fremde Anträge genehmigen/ablehnen.
2. Eigene Anträge können NICHT selbst genehmigt werden (Vier-Augen-Prinzip).
3. Nach Genehmigung entstehen die zwei Auszahlungsentwürfe (Kosten + Verpflegung), Dashboard-Kachel bleibt bis beide vollständig.
4. Sitzungen/Beschlüsse gemäß Setting.
5. Gesperrte Seiten (Benutzer, Einstellungen) nicht erreichbar.

## 4. Funktion „Schriftführer" (mitglied + schriftfuehrer)
Sichtbar/erreichbar: Sitzungen (Setting sitzungen_view_roles enthält schriftfuehrer), Beschluss-Register, Formulare/Freigaben gemäß Freigabe.
Tests:
1. Sitzung anlegen, Tagesordnungspunkt hinzufügen, speichern, erneut öffnen.
2. Protokoll/Beschlüsse erfassen und speichern.
3. Beschluss-Register öffnen und Einträge sehen.
4. Keine Admin-/Kassier-Aktionen möglich (Einstellungen, Auszahlungen freigeben).

## 5. Funktion „Kassier" (mitglied + kassier)
Sichtbar/erreichbar: Übersicht Freigaben (alle), Formulare, Auszahlungsanweisungen prüfen/freigeben/als bezahlt markieren, Beträge bestätigen, Verpflegungsgeld genehmigen.
Tests:
1. Freigaben-Übersicht zeigt alle Anträge/Auszahlungen.
2. Betrag bestätigen (Änderung mit Begründung), Verpflegungsgeld genehmigen/ablehnen.
3. Auszahlung als bezahlt markieren; verknüpfte Teilnahme wird aktualisiert.
4. Kein Zugriff auf Einstellungen/Benutzerverwaltung.

## 6. Rolle „admin"
Sichtbar/erreichbar: alle Module inkl. Benutzer, Einstellungen, Online, Dokumentation, Sitzungen, Beschlüsse, Ideen-Pool, Leihgeräte.
Tests:
1. Alle Menüpunkte sichtbar und jede Seite lädt ohne Fehler.
2. Benutzerverwaltung: Rolle/Funktionen ändern (Guard greift).
3. Einstellungen: alle Bereiche öffnen (Zugriffsrechte, Modul-Berechtigungen, Verpflegung, Problemberichte).
4. Übungsplan: Quartal JJJJ_Qx öffnen, Termin speichern, kein Duplikat.
5. Veranstaltungsteilnahme: anlegen, einreichen, zurückziehen, genehmigen (fremde), Auszahlungen entstehen.
6. Leihgerät anlegen/löschen, Sitzung anlegen, Problembericht melden und in Liste sehen.

## Querschnitt (alle Rollen)
- Menü-Sichtbarkeit = Seitenzugriff (RouteGuard) = DB-Policy.
- Keine Fehlermeldung in der Konsole beim Öffnen sichtbarer Seiten.
- Gesperrte Seiten per direkter URL → Redirect auf Dashboard.
- Eigene Daten sichtbar, fremde nur mit entsprechender Berechtigung.
