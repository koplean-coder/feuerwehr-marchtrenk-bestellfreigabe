/**
 * ⚠️ ROUTING RULES:
 * - Define all routes here using <Routes> and <Route>
 * - NEVER use useRoutes() - not supported
 * - NEVER use React.lazy() - static imports only
 * - <BrowserRouter> is in main.tsx - don't add another one
 */
import { Routes, Route, Navigate, useParams } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';

import Login from '@/pages/Login';
import AushangAnmeldung from '@/pages/AushangAnmeldung';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import AuthCallback from '@/pages/AuthCallback';
import Index from '@/pages/Index';
import Orders from '@/pages/Orders';
import NewOrder from '@/pages/NewOrder';
import OrderDetail from '@/pages/OrderDetail';
import Suppliers from '@/pages/Suppliers';
import SettingsNew from '@/pages/SettingsNew';
import Notifications from '@/pages/Notifications';
import UserManagement from '@/pages/UserManagement';
import OnlineUsers from '@/pages/OnlineUsers';
import Tasks from '@/pages/Tasks';
import KassierOverview from '@/pages/KassierOverview';
import VotingDemo from '@/pages/VotingDemo';
import Anleitung from '@/pages/Anleitung';
import Antragsformulare from '@/pages/Antragsformulare';
import MenuDemo from '@/pages/MenuDemo';
import IdeasPool from '@/pages/IdeasPool';
import DashboardDemo from '@/pages/DashboardDemo';
import Kommandobeschluesse from '@/pages/Kommandobeschluesse';
import Sitzungen from '@/pages/Sitzungen';
import SitzungDetail from '@/pages/SitzungDetail';
import Dokumentation from '@/pages/Dokumentation';
import Beschluesse from '@/pages/Beschluesse';
import MockupPreview from '@/pages/MockupPreview';
import SettingsMockup from '@/pages/SettingsMockup';
import TrainingPlan from '@/pages/TrainingPlan';
import Veranstaltungen from '@/pages/Veranstaltungen';
import VeranstaltungDetailPage from '@/pages/VeranstaltungDetail';
import { RouteGuard } from '@/components/RouteGuard';


// Redirect component for old /order/:id links
function RedirectToBestellung() {
  const { id } = useParams();
  return <Navigate to={`/bestellungen/${id}`} replace />;
}

function ProtectedRoute({ children }: {children: React.ReactNode;}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div data-ev-id="ev_14f4998d1b" className="min-h-screen flex items-center justify-center bg-background">
        <div data-ev-id="ev_fcf4110d73" className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>);

  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Route that requires full access (not limited users)
function FullAccessRoute({ children }: {children: React.ReactNode;}) {
  const { user, loading, hasLimitedAccess } = useAuth();

  if (loading) {
    return (
      <div data-ev-id="ev_4e83015417" className="min-h-screen flex items-center justify-center bg-background">
        <div data-ev-id="ev_7893a60f5d" className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>);

  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Limited access users cannot access this route
  if (hasLimitedAccess) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div data-ev-id="ev_bca7178952" className="min-h-screen flex items-center justify-center bg-background">
        <div data-ev-id="ev_4ebd9cf81d" className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>);

  }

  // Persönliche Startseite des Benutzers oder Standard
  const homePage = profile?.home_page || '/';

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homePage} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={homePage} replace /> : <Register />} />
      <Route path="/registrieren" element={user ? <Navigate to={homePage} replace /> : <Register />} />
      <Route path="/passwort-vergessen" element={user ? <Navigate to={homePage} replace /> : <ForgotPassword />} />
      <Route path="/passwort-zuruecksetzen" element={<ResetPassword />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/hilfe/anmeldung" element={<AushangAnmeldung />} />
      <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
      {/* Routes requiring full access */}
      <Route path="/bestellungen" element={<FullAccessRoute><RouteGuard module="bestellungen"><Orders /></RouteGuard></FullAccessRoute>} />
      <Route path="/bestellungen/neu" element={<FullAccessRoute><RouteGuard module="bestellungen"><NewOrder /></RouteGuard></FullAccessRoute>} />
      <Route path="/bestellungen/:id" element={<FullAccessRoute><RouteGuard module="bestellungen"><OrderDetail /></RouteGuard></FullAccessRoute>} />
      {/* Redirect old /order/:id links to /bestellungen/:id */}
      <Route path="/order/:id" element={<RedirectToBestellung />} />
      <Route path="/lieferanten" element={<FullAccessRoute><RouteGuard module="lieferanten"><Suppliers /></RouteGuard></FullAccessRoute>} />
      <Route path="/aufgaben" element={<FullAccessRoute><RouteGuard module="aufgaben"><Tasks /></RouteGuard></FullAccessRoute>} />
      <Route path="/veranstaltungen" element={<ProtectedRoute><Veranstaltungen /></ProtectedRoute>} />
      <Route path="/veranstaltungen/:id" element={<ProtectedRoute><VeranstaltungDetailPage /></ProtectedRoute>} />
      <Route path="/einstellungen" element={<FullAccessRoute><RouteGuard module="einstellungen"><SettingsNew /></RouteGuard></FullAccessRoute>} />
      <Route path="/benachrichtigungen" element={<FullAccessRoute><Notifications /></FullAccessRoute>} />
      <Route path="/benutzer" element={<FullAccessRoute><RouteGuard module="benutzer"><UserManagement /></RouteGuard></FullAccessRoute>} />
      <Route path="/online-benutzer" element={<FullAccessRoute><RouteGuard module="online"><OnlineUsers /></RouteGuard></FullAccessRoute>} />
      <Route path="/kassier" element={<FullAccessRoute><RouteGuard module="kassier"><KassierOverview /></RouteGuard></FullAccessRoute>} />
      <Route path="/kommandobeschluesse" element={<FullAccessRoute><RouteGuard module="kommandobeschluesse"><Kommandobeschluesse /></RouteGuard></FullAccessRoute>} />
      <Route path="/beschluesse" element={<ProtectedRoute><RouteGuard module="beschluesse"><Beschluesse /></RouteGuard></ProtectedRoute>} />
      <Route path="/sitzungen" element={<FullAccessRoute><RouteGuard module="sitzungen"><Sitzungen /></RouteGuard></FullAccessRoute>} />
      <Route path="/sitzungen/:id" element={<FullAccessRoute><RouteGuard module="sitzungen"><SitzungDetail /></RouteGuard></FullAccessRoute>} />
      <Route path="/voting-demo" element={<FullAccessRoute><VotingDemo /></FullAccessRoute>} />
      <Route path="/menu-demo" element={<FullAccessRoute><MenuDemo /></FullAccessRoute>} />
      <Route path="/dashboard-demo" element={<FullAccessRoute><DashboardDemo /></FullAccessRoute>} />
      {/* Routes accessible for all users (including limited access) */}
      <Route path="/antragsformulare" element={<ProtectedRoute><RouteGuard module="antragsformulare"><Antragsformulare /></RouteGuard></ProtectedRoute>} />
      <Route path="/anleitung" element={<ProtectedRoute><Anleitung /></ProtectedRoute>} />
      <Route path="/ideen" element={<ProtectedRoute><RouteGuard module="ideen"><IdeasPool /></RouteGuard></ProtectedRoute>} />
      <Route path="/dokumentation" element={<ProtectedRoute><RouteGuard module="dokumentation"><Dokumentation /></RouteGuard></ProtectedRoute>} />
      <Route path="/mockup-preview" element={<ProtectedRoute><MockupPreview /></ProtectedRoute>} />
      <Route path="/settings-mockup" element={<ProtectedRoute><SettingsMockup /></ProtectedRoute>} />
      <Route path="/uebungsplan" element={<ProtectedRoute><TrainingPlan /></ProtectedRoute>} />
    </Routes>);

}