import { Navigate, useParams } from 'react-router';
import { Layout } from '@/components/Layout';
import { useVeranstaltungenRechte } from '@/hooks/use-veranstaltungen';
import { VeranstaltungDetail } from '@/components/veranstaltungen/VeranstaltungDetail';

export default function VeranstaltungDetailPage() {
  const { id } = useParams();
  const { loading, rechte } = useVeranstaltungenRechte();

  if (loading) {
    return (
      <Layout>
        <div data-ev-id="ev_adfbe3ff3a" className="flex justify-center py-16">
          <div data-ev-id="ev_5aa83ace0e" className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
        </div>
      </Layout>
    );
  }

  if (!rechte.modulSichtbar) return <Navigate to="/" replace />;
  if (!id) return <Navigate to="/veranstaltungen" replace />;

  return (
    <Layout>
      <VeranstaltungDetail id={id} />
    </Layout>
  );
}
