import { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';
import { useSimulation } from '@/contexts/SimulationContext';
import { useSettings } from '@/hooks/useSettings';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { useMeetings } from '@/hooks/useMeetings';
import { darfRegisterSehen } from '@/utils/beschlussRechte';
import { withFunctionAliases } from '@/utils/functionAliases';

export type GuardKey =
  | 'bestellungen' | 'lieferanten' | 'aufgaben' | 'einstellungen' | 'benutzer'
  | 'online' | 'kassier' | 'kommandobeschluesse' | 'beschluesse' | 'sitzungen'
  | 'ideen' | 'antragsformulare' | 'dokumentation';

/**
 * Zentrale Seiten-Rechteprüfung – spiegelt exakt die Menü-Sichtbarkeit aus Layout.tsx.
 * Verhindert, dass Seiten per direkter URL erreichbar sind, obwohl das Menü sie ausblendet.
 */
export function RouteGuard({ module, children }: { module: GuardKey; children: ReactNode }) {
  const { profile, loading: authLoading } = useAuth();
  const {
    effectiveUserId, effectiveProfile, effectiveIsAdmin, effectiveIsKommandant,
    effectiveHasKassierFunction, canManageUsers, canAccessSettings, isSimulationActive,
  } = useSimulation();
  const { hasModuleAccess, loading: permLoading } = useModulePermissions();
  const settings = useSettings();
  const { invitedMeetings } = useMeetings();

  if (authLoading || permLoading || settings.loading) {
    return (
      <div data-ev-id="ev_2d8a5856fd" className="min-h-screen flex items-center justify-center bg-background">
        <div data-ev-id="ev_9e539a3449" className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const role = effectiveProfile?.role || profile?.role || '';
  const fns = withFunctionAliases(effectiveProfile?.functions);
  const isKassier = effectiveHasKassierFunction;
  const isKdtStv = fns.some((f) => ['kommandant_stellvertreter', 'kdt_stellvertreter'].includes(f));
  const uid = effectiveUserId;

  const canViewAllFreigaben = isKassier || effectiveIsAdmin || effectiveIsKommandant || isKdtStv
    || hasModuleAccess('extra_freigaben') || (!!uid && settings.freigabenViewUsers.includes(uid));
  const canViewIdeasPool = effectiveIsAdmin || effectiveIsKommandant
    || hasModuleAccess('extra_ideen') || (!!uid && settings.ideasPoolViewUsers.includes(uid));
  const canAdminRentalItems = effectiveIsAdmin || effectiveIsKommandant
    || hasModuleAccess('extra_rental') || (!!uid && settings.rentalItemsAdminUsers.includes(uid));
  const effectiveApproved = isSimulationActive
    ? (effectiveProfile as { approved?: boolean } | null)?.approved ?? false
    : (profile as { approved?: boolean } | null)?.approved;
  const canAccessForms = !!effectiveApproved || isKassier || effectiveIsKommandant || effectiveIsAdmin
    || hasModuleAccess('extra_antraege') || (!!uid && settings.antragsformulareViewUsers.includes(uid));

  const sitzungenRoles = settings.sitzungenViewRoles.map((r) => r.toLowerCase());
  const canViewSitzungen = effectiveIsAdmin || effectiveIsKommandant
    || (!!role && sitzungenRoles.includes(role.toLowerCase()))
    || fns.some((f) => sitzungenRoles.includes(f))
    || invitedMeetings.length > 0;
  const canViewBeschlussRegister = effectiveIsAdmin || effectiveIsKommandant
    || darfRegisterSehen(effectiveProfile || (role ? { role } : null), settings.beschlussRegisterViewRoles);
  const canViewKommandobeschluesse = effectiveIsAdmin || effectiveIsKommandant || fns.includes('kommandomitglied');

  let allowed = false;
  if (role === 'nutzer') {
    const map: Record<GuardKey, string | null> = {
      bestellungen: 'bestellungen', lieferanten: 'lieferanten', antragsformulare: 'formulare',
      kassier: 'freigaben', aufgaben: 'aufgaben', kommandobeschluesse: null,
      ideen: 'ideen_pool', beschluesse: null, sitzungen: null, benutzer: null,
      einstellungen: null, online: null, dokumentation: null,
    };
    const key = map[module];
    if (key) allowed = hasModuleAccess(key);
    else if (module === 'kommandobeschluesse') allowed = canViewKommandobeschluesse;
    else if (module === 'beschluesse') allowed = darfRegisterSehen(effectiveProfile, settings.beschlussRegisterViewRoles);
    else if (module === 'sitzungen') allowed = canViewSitzungen;
    else allowed = false;
  } else if (role === 'mitglied') {
    const moduleMap: Record<GuardKey, string | null> = {
      bestellungen: 'bestellungen', lieferanten: 'lieferanten', antragsformulare: 'formulare',
      kassier: 'freigaben', aufgaben: 'aufgaben', kommandobeschluesse: 'beschluesse',
      ideen: 'ideen_pool', beschluesse: null, sitzungen: null, benutzer: null,
      einstellungen: null, online: null, dokumentation: null,
    };
    const key = moduleMap[module];
    // Menü zeigt Formulare/Ideen-Pool für Mitglieder auch über das Standardrecht (formulare/ideen_pool)
    if (module === 'antragsformulare') allowed = canAccessForms || hasModuleAccess('formulare');
    else if (module === 'bestellungen') allowed = hasModuleAccess('bestellungen') || isKdtStv;
    else if (module === 'kassier') allowed = canViewAllFreigaben || hasModuleAccess('freigaben');
    else if (module === 'beschluesse') allowed = canViewBeschlussRegister;
    else if (module === 'sitzungen') allowed = canViewSitzungen;
    else if (module === 'kommandobeschluesse') allowed = canViewKommandobeschluesse;
    else if (module === 'ideen') allowed = canViewIdeasPool || hasModuleAccess('ideen_pool');
    else if (module === 'benutzer') allowed = canManageUsers;
    else if (module === 'einstellungen') allowed = canAccessSettings || canAdminRentalItems;
    else if (module === 'online') allowed = hasModuleAccess('extra_online');
    else if (module === 'dokumentation') allowed = effectiveIsAdmin || effectiveIsKommandant || isKassier || isKdtStv;
    else if (key) allowed = hasModuleAccess(key);
  } else {
    switch (module) {
      case 'bestellungen': case 'lieferanten': case 'aufgaben': allowed = true; break;
      case 'antragsformulare': allowed = canAccessForms; break;
      case 'kassier': allowed = true; break;
      case 'kommandobeschluesse': allowed = canViewKommandobeschluesse; break;
      case 'sitzungen': allowed = canViewSitzungen; break;
      case 'beschluesse': allowed = canViewBeschlussRegister; break;
      case 'benutzer': allowed = canManageUsers; break;
      case 'einstellungen': allowed = canAccessSettings || canAdminRentalItems; break;
      case 'ideen': allowed = canViewIdeasPool; break;
      case 'online': allowed = hasModuleAccess('extra_online') || effectiveIsAdmin || effectiveIsKommandant; break;
      case 'dokumentation': allowed = effectiveIsAdmin || effectiveIsKommandant || isKassier || isKdtStv; break;
    }
  }

  if (!allowed) return <Navigate to="/" replace />;
  return <>{children}</>;
}
