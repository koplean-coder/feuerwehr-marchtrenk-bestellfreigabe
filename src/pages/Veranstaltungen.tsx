import { Navigate } from 'react-router';
import { Layout } from '@/components/Layout';
import { useVeranstaltungenRechte } from '@/hooks/use-veranstaltungen';
import { VeranstaltungenListe } from '@/components/veranstaltungen/VeranstaltungenListe';

export default function Veranstaltungen() {
  const { loading, rechte, profiles, profileName, reload } = useVeranstaltungenRechte();

  if (loading) {
    return (
      <Layout>
        <div data-ev-id="ev_681950645a" className="flex justify-center py-16">
          <div data-ev-id="ev_0c5f496c4e" className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
        </div>
      </Layout>
    );
  }

  if (!rechte.modulSichtbar) return <Navigate to="/" replace />;

  return (
    <Layout>
      <VeranstaltungenListe rechte={rechte} profiles={profiles} profileName={profileName} onRechteGeaendert={reload} />
    </Layout>
  );
}
