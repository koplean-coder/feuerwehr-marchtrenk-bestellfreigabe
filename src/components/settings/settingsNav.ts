import {
  Euro,
  Clock,
  Bell,
  FileText,
  Mail,
  Globe,
  Shield,
  Users,
  Briefcase,
  Palette,
  Package,
  AlertTriangle,
  Settings,
  CheckSquare,
  ListChecks,
  FileSignature,
  Tags,
  CalendarDays } from
'lucide-react';
import type { SettingsSection } from './settingsTypes';

export type SettingsCategory = 'benutzer' | 'system' | 'kommunikation' | 'module';

export interface SettingsNavItem {
  id: SettingsSection;
  label: string;
  description: string;
  keywords: string;
  icon: React.ComponentType<{className?: string;}>;
  category: SettingsCategory;
}

export const settingsNavItems: SettingsNavItem[] = [
// Benutzer & Rechte
{ id: 'mitglieder', label: 'Mitglieder', description: 'Personen anlegen, Rollen, Vertretungen und Abwesenheiten', keywords: 'benutzer person rolle passwort vertretung abwesend', icon: Users, category: 'benutzer' },
{ id: 'funktionen', label: 'Funktionen', description: 'Funktionen wie Kassier oder Kommandant-Stv. zuweisen', keywords: 'kassier schriftführer stellvertreter funktion', icon: Briefcase, category: 'benutzer' },
{ id: 'zugriffsrechte', label: 'Zugriffsrechte', description: 'Wer darf was sehen und bearbeiten – als Übersicht oder pro Person', keywords: 'rechte berechtigung zugriff matrix freigabe', icon: Shield, category: 'benutzer' },
{ id: 'modul-berechtigungen', label: 'Modul-Zugriffe', description: 'Welche Module im Menü für wen sichtbar sind', keywords: 'modul menü sichtbar zugriff', icon: Settings, category: 'benutzer' },

// System
{ id: 'freigaben', label: 'Freigabebeträge', description: 'Betragsgrenzen für Genehmigungen festlegen', keywords: 'betrag grenze euro genehmigung limit', icon: Euro, category: 'system' },
{ id: 'eskalation', label: 'Eskalation', description: 'Was passiert, wenn niemand reagiert', keywords: 'frist eskalation zeit überfällig', icon: Clock, category: 'system' },
{ id: 'erinnerungen', label: 'Erinnerungen', description: 'Automatische Erinnerungen und Intervalle', keywords: 'erinnerung intervall benachrichtigung', icon: Bell, category: 'system' },
{ id: 'pdf', label: 'PDF-Einstellungen', description: 'Logo, Kopfzeile und Layout der Dokumente', keywords: 'pdf logo dokument druck kopfzeile', icon: FileText, category: 'system' },
{ id: 'system', label: 'Allgemein', description: 'Grundeinstellungen des Portals', keywords: 'allgemein system name portal', icon: Globe, category: 'system' },

// Kommunikation
{ id: 'email-empfaenger', label: 'E-Mail-Empfänger', description: 'Wer welche Benachrichtigungen bekommt', keywords: 'email mail empfänger benachrichtigung', icon: Mail, category: 'kommunikation' },
{ id: 'email-vorlagen', label: 'E-Mail-Vorlagen', description: 'Texte der automatischen E-Mails', keywords: 'email vorlage text template', icon: FileSignature, category: 'kommunikation' },
{ id: 'email-design', label: 'E-Mail-Design', description: 'Farben und Aussehen der E-Mails', keywords: 'email design farbe layout', icon: Palette, category: 'kommunikation' },

// Module
{ id: 'leihgeraete', label: 'Leihgeräte', description: 'Geräte für den Verleih verwalten', keywords: 'leihgerät verleih gerät', icon: Package, category: 'module' },
{ id: 'leihvertraege', label: 'Leihverträge', description: 'Vorlagen und Einstellungen für Leihverträge', keywords: 'leihvertrag vertrag verleih', icon: FileText, category: 'module' },
{ id: 'probleme', label: 'Problemberichte', description: 'Gemeldete Probleme bearbeiten', keywords: 'problem fehler bug meldung', icon: AlertTriangle, category: 'module' },
{ id: 'aufgaben', label: 'Aufgaben', description: 'Einstellungen für das Aufgaben-Modul', keywords: 'aufgabe todo liste', icon: CheckSquare, category: 'module' },
{ id: 'tagesordnung', label: 'Tagesordnung', description: 'Standardpunkte für Sitzungen', keywords: 'tagesordnung sitzung punkte protokoll', icon: ListChecks, category: 'module' },
{ id: 'beschluss-kategorien', label: 'Beschluss-Kategorien', description: 'Kategorien, Filter und Vorschläge im Beschlussregister', keywords: 'beschluss kategorie register filter aufnahme personal', icon: Tags, category: 'module' },
{ id: 'verpflegung', label: 'Verpflegungsgeld', description: 'Sätze für Ansuchen Verpflegungsgeld', keywords: 'verpflegung geld sätze veranstaltung', icon: Euro, category: 'module' },
{ id: 'veranstaltungen', label: 'Veranstaltungen', description: 'Vorlagen, Freischaltungen und Sichtbarkeit des Moduls Veranstaltungen', keywords: 'veranstaltung vorlagen rechte modul sichtbar freischalten', icon: CalendarDays, category: 'module' }];


export const categoryMeta: Record<SettingsCategory, {label: string;accent: string;}> = {
  benutzer: { label: 'Benutzer & Rechte', accent: 'bg-red-50 text-red-700' },
  system: { label: 'System & Abläufe', accent: 'bg-blue-50 text-blue-700' },
  kommunikation: { label: 'Kommunikation', accent: 'bg-amber-50 text-amber-700' },
  module: { label: 'Module', accent: 'bg-emerald-50 text-emerald-700' }
};

export const categoryOrder: SettingsCategory[] = ['benutzer', 'system', 'kommunikation', 'module'];

export function matchesSearch(item: SettingsNavItem, q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return `${item.label} ${item.description} ${item.keywords}`.toLowerCase().includes(s);
}

export function getVisibleSettingsItems(canAccessSettings: boolean, canAdminRentalItems: boolean): SettingsNavItem[] {
  if (canAccessSettings) return settingsNavItems;
  if (canAdminRentalItems) return settingsNavItems.filter((item) => item.id === 'leihgeraete');
  return [];
}
