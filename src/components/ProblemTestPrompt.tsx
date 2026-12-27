import { useState } from 'react';
import { CheckCircle, FlaskConical, Loader2, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProblemReports, type ProblemReport } from '@/hooks/useProblemReports';

/** Zeigt dem Melder seine Problemmeldungen im Status "Im Test" mit Antwortmöglichkeit. */
export function ProblemTestPrompt() {
  const { user } = useAuth();
  const { reports, respondToTest } = useProblemReports();
  const [commentFor, setCommentFor] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toTest = reports.filter((r) => r.status === 'testing' && r.created_by === user?.id);
  if (toTest.length === 0) return null;

  const submit = async (report: ProblemReport, works: boolean) => {
    setBusyId(report.id);
    setErrorMsg(null);
    const res = await respondToTest(report, works, works ? undefined : comment);
    setBusyId(null);
    if (!res.success) {
      setErrorMsg(res.error ?? 'Fehler beim Speichern');
      return;
    }
    setCommentFor(null);
    setComment('');
  };

  return (
    <div data-ev-id="ev_9584ac367a" className="mb-6 border border-purple-200 bg-purple-50 rounded-lg p-4 flex flex-col gap-3">
      <div data-ev-id="ev_c0ab05fa31" className="flex items-center gap-2 text-purple-800">
        <FlaskConical className="w-5 h-5" />
        <h2 data-ev-id="ev_6f483ac98f" className="font-semibold">Bitte testen: {toTest.length === 1 ? 'Deine Problemmeldung wurde bearbeitet' : `${toTest.length} Problemmeldungen wurden bearbeitet`}</h2>
      </div>
      {errorMsg && <p data-ev-id="ev_eb6a709681" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{errorMsg}</p>}
      {toTest.map((r) =>
      <div data-ev-id="ev_fddfebfbee" key={r.id} className="bg-card border border-border rounded-lg p-3 flex flex-col gap-2">
          <div data-ev-id="ev_47a61197cc">
            <p data-ev-id="ev_71f225811b" className="font-medium text-foreground">{r.title}</p>
            {r.admin_notes && <p data-ev-id="ev_276aeb91c2" className="text-sm text-muted-foreground whitespace-pre-wrap mt-1">{r.admin_notes}</p>}
          </div>
          {commentFor === r.id ?
        <div data-ev-id="ev_4fcbc0c586" className="flex flex-col gap-2">
              <textarea data-ev-id="ev_3b35652f78"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          autoFocus
          placeholder="Was funktioniert noch nicht? (Pflicht)"
          className="w-full px-3 py-2 border border-input rounded-lg bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary" />
              <div data-ev-id="ev_eafb4d910c" className="flex gap-2">
                <button data-ev-id="ev_3233ec8464"
            onClick={() => submit(r, false)}
            disabled={busyId === r.id || !comment.trim()}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50">
                  {busyId === r.id ? 'Senden…' : 'Rückmeldung senden'}
                </button>
                <button data-ev-id="ev_33aa18bcdb"
            onClick={() => {setCommentFor(null);setComment('');}}
            className="px-3 py-1.5 rounded-lg text-sm bg-muted text-muted-foreground hover:bg-muted/80">
                  Abbrechen
                </button>
              </div>
            </div> :

        <div data-ev-id="ev_c4b1752bc4" className="flex flex-wrap gap-2">
              <button data-ev-id="ev_2bde12a770"
          onClick={() => submit(r, true)}
          disabled={busyId === r.id}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 disabled:opacity-50">
                {busyId === r.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Funktioniert
              </button>
              <button data-ev-id="ev_36405db811"
          onClick={() => {setCommentFor(r.id);setComment('');}}
          disabled={busyId === r.id}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium border border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100 disabled:opacity-50">
                <XCircle className="w-4 h-4" />
                Noch nicht
              </button>
            </div>
        }
        </div>
      )}
    </div>);
}