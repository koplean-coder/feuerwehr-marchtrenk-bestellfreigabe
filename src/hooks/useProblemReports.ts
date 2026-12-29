import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSimulation } from '@/contexts/SimulationContext';

export interface ProblemReport {
  id: string;
  created_by: string | null;
  title: string;
  description: string;
  screenshot_url: string | null;
  page_url: string | null;
  browser_info: string | null;
  console_logs: string | null;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'testing' | 'resolved' | 'wont_fix';
  admin_notes: string | null;
  tester_feedback: string | null;
  tester_feedback_result: 'works' | 'not_yet' | null;
  tester_feedback_at: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  assigned_to?: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  creator_name?: string;
  resolver_name?: string;
}

export interface CreateProblemReportData {
  title: string;
  description: string;
  screenshot_url?: string;
  page_url?: string;
  browser_info?: string;
  console_logs?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

export function useProblemReports() {
  const { user } = useAuth();
  const { effectiveIsAdmin, effectiveIsKommandant, effectiveIsKdtStv } = useSimulation();
  const isAdmin = effectiveIsAdmin;
  const isKommandant = effectiveIsKommandant || effectiveIsKdtStv;
  const [reports, setReports] = useState<ProblemReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canManageReports = isAdmin || isKommandant;

  const fetchReports = useCallback(async (silent = false) => {
    if (!supabase || !user) return;

    if (!silent) setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('problem_reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      // Lade Profile separat für Creator/Resolver Namen
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name');
      
      const profilesMap = new Map((profilesData || []).map(p => [p.id, p.full_name]));

      const formattedReports: ProblemReport[] = (data || []).map((report) => ({
        ...report,
        status: report.status as ProblemReport['status'],
        priority: report.priority as ProblemReport['priority'],
        tester_feedback_result: report.tester_feedback_result as ProblemReport['tester_feedback_result'],
        creator_name: profilesMap.get(report.created_by || '') || 'Unbekannt',
        resolver_name: report.resolved_by ? profilesMap.get(report.resolved_by) || undefined : undefined,
      }));

      setReports(formattedReports);
    } catch (err) {
      console.error('Error fetching problem reports:', err);
      setError('Fehler beim Laden der Problemmeldungen');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const createReport = async (data: CreateProblemReportData): Promise<{ success: boolean; error?: string }> => {
    if (!supabase || !user) {
      return { success: false, error: 'Nicht angemeldet' };
    }

    try {
      const { error: insertError } = await supabase
        .from('problem_reports')
        .insert({
          created_by: user.id,
          title: data.title,
          description: data.description,
          screenshot_url: data.screenshot_url || null,
          page_url: data.page_url || window.location.href,
          browser_info: data.browser_info || getBrowserInfo(),
          console_logs: data.console_logs || null,
          priority: data.priority || 'medium',
          status: 'open',
        });

      if (insertError) throw insertError;

      await fetchReports(true);
      return { success: true };
    } catch (err) {
      console.error('Error creating problem report:', err);
      return { success: false, error: 'Fehler beim Erstellen der Meldung' };
    }
  };

  const updateReport = async (
    reportId: string,
    updates: Partial<Pick<ProblemReport, 'status' | 'admin_notes' | 'priority' | 'assigned_to'>>
  ): Promise<{ success: boolean; error?: string }> => {
    if (!supabase || !user || !canManageReports) {
      return { success: false, error: 'Keine Berechtigung' };
    }

    try {
      // Get the report first to know the creator
      const { data: existingReport } = await supabase
        .from('problem_reports')
        .select('created_by, title, status')
        .eq('id', reportId)
        .single();

      const updateData: Record<string, unknown> = { ...updates };

      // If marking as resolved, set resolver info
      if (updates.status === 'resolved' || updates.status === 'wont_fix') {
        updateData.resolved_by = user.id;
        updateData.resolved_at = new Date().toISOString();
      } else if (updates.status === 'open' || updates.status === 'in_progress' || updates.status === 'testing') {
        updateData.resolved_by = null;
        updateData.resolved_at = null;
      }

      const { error: updateError } = await supabase
        .from('problem_reports')
        .update(updateData)
        .eq('id', reportId);

      if (updateError) throw updateError;

      // Send notification to creator when status changes to resolved
      if ((updates.status === 'resolved' || updates.status === 'wont_fix') && existingReport?.created_by && existingReport.status !== updates.status) {
        const statusText = updates.status === 'resolved' ? 'behoben' : 'nicht behoben';
        const message = `Deine Problemmeldung "${existingReport.title}" wurde als ${statusText} markiert.`;
        
        // Mark associated tasks as completed in BOTH tables (old and new task systems)
        const taskTitlePattern = `%Problem: ${existingReport.title}%`;
        
        // Update todo_tasks (new system)
        const { error: todoTaskError } = await supabase
          .from('todo_tasks')
          .update({ 
            is_completed: true,
            completed_at: new Date().toISOString()
          })
          .ilike('title', taskTitlePattern);
        
        if (todoTaskError) {
          console.warn('Could not update associated todo_task:', todoTaskError);
        }
        
        // Update tasks (old system) - mark as completed
        const { error: oldTaskError } = await supabase
          .from('tasks')
          .update({ 
            status: 'completed',
            progress: 100
          })
          .ilike('title', taskTitlePattern);
        
        if (oldTaskError) {
          console.warn('Could not update associated task:', oldTaskError);
        }
        
        // Create in-app notification
        await supabase
          .from('notifications')
          .insert({
            user_id: existingReport.created_by,
            message,
            notification_type: 'problem_report',
            is_read: false,
          });

        // Try to send push notification
        try {
          await supabase.functions.invoke('send-push', {
            body: {
              userId: existingReport.created_by,
              title: updates.status === 'resolved' ? 'Problemmeldung behoben' : 'Problemmeldung geschlossen',
              body: message,
              data: { type: 'problem_report', reportId },
            },
          });
        } catch (pushErr) {
          // Push is optional, don't fail the whole operation
          console.warn('Push notification failed:', pushErr);
        }
      }

      // Status "Im Test": Melder bitten, die Behebung zu prüfen
      if (updates.status === 'testing' && existingReport?.created_by && existingReport.status !== 'testing') {
        const message = `Bitte testen: Deine Problemmeldung "${existingReport.title}" wurde bearbeitet. Funktioniert es jetzt? Antworte direkt am Dashboard.`;
        await supabase.from('notifications').insert({
          user_id: existingReport.created_by,
          sender_id: user.id,
          message,
          subject: 'Problemmeldung bitte testen',
          notification_type: 'problem_test',
          is_read: false,
        });
        try {
          await supabase.functions.invoke('send-push', {
            body: {
              userId: existingReport.created_by,
              title: 'Bitte testen',
              body: message,
              data: { type: 'problem_test', reportId, url: '/' },
            },
          });
        } catch (pushErr) {
          console.warn('Push notification failed:', pushErr);
        }
      }

      await fetchReports(true);
      return { success: true };
    } catch (err) {
      console.error('Error updating problem report:', err);
      return { success: false, error: 'Fehler beim Aktualisieren' };
    }
  };

  /** Rückmeldung des Melders auf "Im Test": Funktioniert -> Behoben, Noch nicht -> Offen (mit Kommentar) */
  const respondToTest = async (
    report: ProblemReport,
    works: boolean,
    comment?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!supabase || !user) return { success: false, error: 'Nicht angemeldet' };
    if (!works && !comment?.trim()) return { success: false, error: 'Bitte kurz beschreiben, was noch nicht funktioniert.' };

    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('problem_reports')
      .update({
        status: works ? 'resolved' : 'open',
        tester_feedback: comment?.trim() || null,
        tester_feedback_result: works ? 'works' : 'not_yet',
        tester_feedback_at: now,
        resolved_by: works ? user.id : null,
        resolved_at: works ? now : null,
      })
      .eq('id', report.id);

    if (updateError) {
      console.error('Error responding to test:', updateError);
      return { success: false, error: `Speichern fehlgeschlagen: ${updateError.message}` };
    }

    // Admins/Kommandant informieren
    try {
      const { data: managers } = await supabase
        .from('profiles')
        .select('id')
        .in('role', ['admin', 'kommandant']);
      const message = works ?
        `Test bestätigt: "${report.title}" funktioniert – automatisch als behoben markiert.` :
        `Noch nicht behoben: "${report.title}" – Rückmeldung: ${comment?.trim()}`;
      const rows = (managers ?? []).map((m) => ({
        user_id: m.id,
        sender_id: user.id,
        message,
        notification_type: 'problem_report',
        is_read: false,
      }));
      if (rows.length > 0) await supabase.from('notifications').insert(rows);
    } catch (notifyErr) {
      console.warn('Notification failed:', notifyErr);
    }

    await fetchReports(true);
    return { success: true };
  };

  return {
    reports,
    loading,
    error,
    canManageReports,
    createReport,
    updateReport,
    respondToTest,
    refetch: fetchReports,
  };
}

// Helper function to get browser info
function getBrowserInfo(): string {
  const ua = navigator.userAgent;
  const screenInfo = `${window.screen.width}x${window.screen.height}`;
  const viewportInfo = `${window.innerWidth}x${window.innerHeight}`;
  
  return `UA: ${ua}\nBildschirm: ${screenInfo}\nViewport: ${viewportInfo}`;
}
