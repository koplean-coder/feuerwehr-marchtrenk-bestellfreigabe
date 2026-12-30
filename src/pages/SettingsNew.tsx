import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/hooks/useSettings';
import { useProfiles, type UserRole } from '@/hooks/useProfiles';
import { useFunctions } from '@/hooks/useFunctions';
import { useRentalItems } from '@/hooks/useRentalItems';
import { useTodoSettings } from '@/hooks/useTodoSettings';
import { useSimulation } from '@/contexts/SimulationContext';
import { Layout } from '@/components/Layout';
import { Navigate, useSearchParams } from 'react-router';
import { Settings as SettingsIcon } from 'lucide-react';

import { SettingsSidebar } from '@/components/settings/SettingsSidebar';
import { ZugriffsrechteSection } from '@/components/settings/sections/ZugriffsrechteSection';
import { UebersichtSection } from '@/components/settings/sections/UebersichtSection';
import { settingsNavItems, getVisibleSettingsItems } from '@/components/settings/settingsNav';
import { ArrowLeft } from 'lucide-react';
import type { SettingsSection } from '@/components/settings/settingsTypes';

// Import existing components
import { ProblemReportsAdmin } from '@/components/ProblemReportsAdmin';
import { EmailTemplateEditor, DEFAULT_EMAIL_DESIGN, type EmailTemplateDesign } from '@/components/EmailTemplateEditor';

// Section Components (will be created)
import { FreigabenSection } from '@/components/settings/sections/FreigabenSection';
import { EskalationSection } from '@/components/settings/sections/EskalationSection';
import { ErinnerungenSection } from '@/components/settings/sections/ErinnerungenSection';
import { PdfSection } from '@/components/settings/sections/PdfSection';
import { EmailEmpfaengerSection } from '@/components/settings/sections/EmailEmpfaengerSection';
import { SystemSection } from '@/components/settings/sections/SystemSection';
import { MitgliederSection } from '@/components/settings/sections/MitgliederSection';
import { FunktionenSection } from '@/components/settings/sections/FunktionenSection';
import { EmailVorlagenSection } from '@/components/settings/sections/EmailVorlagenSection';
import { LeihgeraeteSection } from '@/components/settings/sections/LeihgeraeteSection';
import { LeihvertraegeSection } from '@/components/settings/sections/LeihvertraegeSection';
import { AufgabenSection } from '@/components/settings/sections/AufgabenSection';
import { ModulBerechtigungenSection } from '@/components/settings/sections/ModulBerechtigungenSection';
import { TagesordnungSection } from '@/components/settings/sections/TagesordnungSection';
import { VerpflegungSettings } from '@/components/settings/VerpflegungSettings';
import { VeranstaltungenSettings } from '@/components/settings/VeranstaltungenSettings';
import { BeschlussKategorienSection } from '@/components/settings/sections/BeschlussKategorienSection';

function EmailDesignSettings({ design, save }: { design: EmailTemplateDesign; save: (d: EmailTemplateDesign) => Promise<{ error: unknown }> }) {
  const [draft, setDraft] = useState<EmailTemplateDesign>(design);
  useEffect(() => { setDraft(design); }, [design]);
  return (
    <EmailTemplateEditor
      design={draft}
      onChange={setDraft}
      onSave={async () => {
        const { error } = await save(draft);
        if (error) alert('Fehler beim Speichern des E-Mail-Designs');
      }}
      onReset={() => setDraft(DEFAULT_EMAIL_DESIGN)} />
  );
}

export default function SettingsNew() {
  const { profile: currentProfile, createUser, refetchProfile, user } = useAuth();
  const { isSimulationActive, effectiveIsAdmin, effectiveIsKommandant, canAccessSettings: simCanAccessSettings, effectiveUserId } = useSimulation();
  const settings = useSettings();
  const { items: rentalItems, loading: rentalItemsLoading, createItem: createRentalItem, updateItem: updateRentalItem, deleteItem: deleteRentalItem, toggleActive: toggleRentalItemActive } = useRentalItems();
  const { profiles, updateRole, updateProfile, updateDefaultBereichsleiter, updateSubstitute, setAbsence, resetPassword, loading: profilesLoading, refetch: refetchProfiles } = useProfiles();
  const { functions, loading: functionsLoading, addFunction, updateFunction, deleteFunction } = useFunctions();
  const todoSettings = useTodoSettings();

  // Use simulated permissions
  const isAdmin = effectiveIsAdmin;
  const isKommandant = effectiveIsKommandant;
  const canAccessSettings = simCanAccessSettings;
  const effectiveUser = isSimulationActive ? effectiveUserId : user?.id;

  // Check if user can administer rental items
  const canAdminRentalItems = isAdmin || isKommandant || effectiveUser && settings.rentalItemsAdminUsers.includes(effectiveUser);

  // Default section based on permissions
  const getDefaultSection = (): SettingsSection => {
    if (!canAccessSettings && canAdminRentalItems) return 'leihgeraete';
    return 'uebersicht';
  };

  const [activeSection, setActiveSection] = useState<SettingsSection>(getDefaultSection());
  const [searchParams, setSearchParams] = useSearchParams();

  // Handle URL parameter for direct section navigation (e.g., /einstellungen?section=probleme)
  useEffect(() => {
    const sectionParam = searchParams.get('section');
    const validSections: SettingsSection[] = ['uebersicht', 'freigaben', 'eskalation', 'erinnerungen', 'pdf', 'email-empfaenger', 'system', 'zugriffsrechte', 'mitglieder', 'funktionen', 'email-vorlagen', 'email-design', 'leihgeraete', 'leihvertraege', 'probleme', 'aufgaben', 'modul-berechtigungen', 'tagesordnung', 'verpflegung', 'veranstaltungen'];
    if (sectionParam && validSections.includes(sectionParam as SettingsSection)) {
      setActiveSection(sectionParam as SettingsSection);
      // Clear only the section param, keep other params (e.g., problemId)
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('section');
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Loading state
  if (settings.loading && !canAccessSettings) {
    return (
      <Layout>
        <div data-ev-id="ev_a2b3c0aead" className="flex items-center justify-center min-h-[50vh]">
          <div data-ev-id="ev_ea3ea463ad" className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </Layout>);

  }

  // Redirect if not authorized
  if (!settings.loading && !canAccessSettings && !canAdminRentalItems) {
    return <Navigate to="/" replace />;
  }

  // Render the active section content
  const renderContent = () => {
    // Wenn Benutzer nur Leihgeräte-Admin ist, nur diese Section erlauben
    if (!canAccessSettings && canAdminRentalItems) {
      if (activeSection !== 'leihgeraete') {
        // Automatisch zur Leihgeräte-Section wechseln
        setActiveSection('leihgeraete');
        return null;
      }
      return (
        <LeihgeraeteSection
          rentalItems={rentalItems}
          loading={rentalItemsLoading}
          createItem={createRentalItem}
          updateItem={updateRentalItem}
          deleteItem={deleteRentalItem}
          toggleActive={toggleRentalItemActive} />);
    }

    switch (activeSection) {
      case 'freigaben':
        return (
          <FreigabenSection
            freigabebetragKdt={settings.freigabebetragKdt}
            freigabebetragKommandomitglied={settings.freigabebetragKommandomitglied}
            updateFreigabebetragKdt={settings.updateFreigabebetragKdt}
            updateFreigabebetragKommandomitglied={settings.updateFreigabebetragKommandomitglied} />);



      case 'eskalation':
        return (
          <EskalationSection
            escalationTimeoutHours={settings.escalationTimeoutHours}
            updateEscalationTimeoutHours={settings.updateEscalationTimeoutHours} />);



      case 'erinnerungen':
        return (
          <ErinnerungenSection
            approvalReminderEnabled={settings.approvalReminderEnabled}
            approvalReminderTime={settings.approvalReminderTime}
            updateApprovalReminderEnabled={settings.updateApprovalReminderEnabled}
            updateApprovalReminderTime={settings.updateApprovalReminderTime}
            triggerApprovalReminder={async () => {
              const res = await settings.triggerApprovalReminder();
              return { error: res.success ? null : new Error(res.error || 'Erinnerung konnte nicht gesendet werden') };
            }}
            currentProfile={currentProfile}
            profiles={profiles}
            updateSubstitute={updateSubstitute}
            setAbsence={setAbsence}
            refetchProfile={refetchProfile} />);



      case 'pdf':
        return (
          <PdfSection
            pdfBackgroundUrl={settings.pdfBackgroundUrl}
            pdfBackgroundOpacity={settings.pdfBackgroundOpacity}
            commanderSignatureUrl={settings.commanderSignatureUrl}
            commanderStampUrl={settings.commanderStampUrl}
            updatePdfBackgroundUrl={settings.updatePdfBackgroundUrl}
            updatePdfBackgroundOpacity={settings.updatePdfBackgroundOpacity}
            updateCommanderSignatureUrl={settings.updateCommanderSignatureUrl}
            updateCommanderStampUrl={settings.updateCommanderStampUrl} />);



      case 'email-empfaenger':
        return (
          <EmailEmpfaengerSection
            key={`${settings.notificationEmail}|${settings.schriftfuehrerEmail}|${settings.kassierEmail}`}
            profiles={profiles}
            notificationEmail={settings.notificationEmail}
            schriftfuehrerEmail={settings.schriftfuehrerEmail}
            kassierEmail={settings.kassierEmail}
            updateNotificationEmail={settings.updateNotificationEmail}
            updateSchriftfuehrerEmail={settings.updateSchriftfuehrerEmail}
            updateKassierEmail={settings.updateKassierEmail} />);



      case 'system':
        return (
          <SystemSection
            systemHomepageUrl={settings.systemHomepageUrl}
            updateSystemHomepageUrl={settings.updateSystemHomepageUrl} />);



      case 'zugriffsrechte':
        return (
          <ZugriffsrechteSection
            profiles={profiles}
            onlineViewUsers={settings.onlineViewUsers}
            updateOnlineViewUsers={settings.updateOnlineViewUsers}
            freigabenViewUsers={settings.freigabenViewUsers}
            updateFreigabenViewUsers={settings.updateFreigabenViewUsers}
            messageCardUsers={settings.messageCardUsers}
            updateMessageCardUsers={settings.updateMessageCardUsers}
            allOrdersViewUsers={settings.allOrdersViewUsers}
            updateAllOrdersViewUsers={settings.updateAllOrdersViewUsers}
            readyToOrderViewUsers={settings.readyToOrderViewUsers}
            updateReadyToOrderViewUsers={settings.updateReadyToOrderViewUsers}
            orderedViewUsers={settings.orderedViewUsers}
            updateOrderedViewUsers={settings.updateOrderedViewUsers}
            sammelbestellungenUsers={settings.sammelbestellungenUsers}
            updateSammelbestellungenUsers={settings.updateSammelbestellungenUsers}
            antragsformulareViewUsers={settings.antragsformulareViewUsers}
            updateAntragsformulareViewUsers={settings.updateAntragsformulareViewUsers}
            ideasPoolViewUsers={settings.ideasPoolViewUsers}
            updateIdeasPoolViewUsers={settings.updateIdeasPoolViewUsers}
            rentalItemsAdminUsers={settings.rentalItemsAdminUsers}
            updateRentalItemsAdminUsers={settings.updateRentalItemsAdminUsers}
            todoAdminUsers={todoSettings.adminUsers}
            updateTodoAdminUsers={async (users: string[]) => {
              const success = await todoSettings.updateGlobalSettings({ adminUsers: users });
              return { error: success ? null : new Error('Fehler beim Speichern') };
            }}
            trainingPlanAdminUsers={settings.trainingPlanAdminUsers}
            updateTrainingPlanAdminUsers={settings.updateTrainingPlanAdminUsers} />);



      case 'uebersicht':
        return <UebersichtSection items={getVisibleSettingsItems(canAccessSettings, !!canAdminRentalItems)} onOpen={setActiveSection} />;

      case 'mitglieder':
        return (
          <MitgliederSection
            profiles={profiles}
            currentProfile={currentProfile}
            updateRole={updateRole}
            updateProfile={updateProfile}
            updateDefaultBereichsleiter={updateDefaultBereichsleiter}
            createUser={(email, password, fullName) => createUser(email, password, fullName, 'mitglied')}
            resetPassword={resetPassword}
            refetchProfiles={refetchProfiles}
            functions={functions}
            isAdmin={isAdmin}
            isKommandant={isKommandant} />);



      case 'funktionen':
        return (
          <FunktionenSection
            functions={functions}
            profiles={profiles}
            updateProfile={updateProfile}
            refetchProfiles={refetchProfiles}
            addFunction={addFunction}
            updateFunction={updateFunction}
            deleteFunction={deleteFunction}
            loading={functionsLoading} />);



      case 'email-vorlagen':
        return (
          <EmailVorlagenSection
            emailTemplates={Object.fromEntries(settings.emailTemplates.map((t) => [t.id, { subject: t.subject, body: t.body }]))}
            updateEmailTemplate={(key, t) => settings.updateEmailTemplate(key, t.subject, t.body)}
            invitationEmailSubject={settings.invitationEmailSubject}
            invitationEmailBody={settings.invitationEmailBody}
            updateInvitationEmailSubject={settings.updateInvitationEmailSubject}
            updateInvitationEmailBody={settings.updateInvitationEmailBody} />);



      case 'email-design':
        return (
          <div data-ev-id="ev_b73f761569" className="max-w-4xl">
            <EmailDesignSettings design={settings.emailDesign} save={settings.updateEmailDesign} />

          </div>);


      case 'leihgeraete':
        return (
          <LeihgeraeteSection
            rentalItems={rentalItems}
            loading={rentalItemsLoading}
            createItem={createRentalItem}
            updateItem={updateRentalItem}
            deleteItem={deleteRentalItem}
            toggleActive={toggleRentalItemActive}
            canAccessSettings={canAccessSettings} />);

      case 'leihvertraege':
        return (
          <LeihvertraegeSection
            rentalContractHeader={settings.rentalContractHeader}
            updateRentalContractHeader={settings.updateRentalContractHeader}
            rentalContractClauses={settings.rentalContractClauses}
            updateRentalContractClauses={settings.updateRentalContractClauses}
            rentalOverduePerDay={settings.rentalOverduePerDay}
            updateRentalOverduePerDay={settings.updateRentalOverduePerDay} />);

      case 'probleme':
        return <ProblemReportsAdmin />;

      case 'aufgaben':
        return <AufgabenSection profiles={profiles} />;

      case 'modul-berechtigungen':
        return <ModulBerechtigungenSection />;

      case 'tagesordnung':
        return <TagesordnungSection />;

      case 'beschluss-kategorien':
        return <BeschlussKategorienSection />;

      case 'verpflegung':
        return <VerpflegungSettings />;

      case 'veranstaltungen':
        return <VeranstaltungenSettings />;

      default:
        return <div data-ev-id="ev_d090542645">Bereich nicht gefunden</div>;
    }
  };

  return (
    <Layout>
      <div data-ev-id="ev_cc58caeb4a" className="flex h-[calc(100vh-64px)] -m-4 sm:-m-6">
        {/* Sidebar */}
        <SettingsSidebar
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          canAccessSettings={canAccessSettings}
          canAdminRentalItems={!!canAdminRentalItems}
          isAdmin={isAdmin}
          isKommandant={isKommandant} />

        
        {/* Main Content */}
        <main data-ev-id="ev_ff9fe751c9" className="flex-1 overflow-y-auto bg-muted/30">
          <div data-ev-id="ev_ae0550f6c6" className="p-4 sm:p-6">
            {canAccessSettings && activeSection !== 'uebersicht' &&
            <div data-ev-id="ev_d6645342f6" className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
              <button data-ev-id="ev_5e5e4ced0f" onClick={() => setActiveSection('uebersicht')} className="flex items-center gap-1 hover:text-primary"><ArrowLeft className="w-4 h-4" /> Einstellungen</button>
              <span data-ev-id="ev_76d9d8c80d">/</span>
              <span data-ev-id="ev_66bbb9ec16" className="text-foreground font-medium">{settingsNavItems.find((i) => i.id === activeSection)?.label}</span>
            </div>
            }
            {renderContent()}
          </div>
        </main>
      </div>
    </Layout>);

}