import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import WebLayout from './layouts/WebLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Páginas Públicas
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Mensajeria from './pages/Mensajeria';
import Reservas from './pages/Reservas';
import EventCreator from './pages/EventCreator';
import Deportes from './pages/Deportes';
import AuthCallback from './pages/AuthCallback';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';

// Páginas Protegidas (dentro del Dashboard)
import Dashboard from './pages/Dashboard';
import Catalog from './pages/Catalog';
import Ticketera from './pages/Ticketera';
import Venues from './pages/Venues';
import Wallet from './pages/Wallet';
import OrganizerLive from './pages/OrganizerLive';
import OrderStatus from './pages/OrderStatus';
import ScanTickets from './pages/ScanTickets';
import Profile from './pages/Profile';
import SponsorsDashboard from './pages/SponsorsDashboard';
import NotFound from './pages/NotFound';
import Contact from './pages/Contact';
import TermsOfService from './pages/TermsOfService';
import PrivacyPolicy from './pages/PrivacyPolicy';
import OrganizerWizard from './pages/OrganizerWizard';
import KycPage from './pages/KycPage';
import Integrations from './pages/Integrations';
import DeveloperHub from './pages/DeveloperHub';
import Messages from './pages/Messages';
import EventBuzz from './pages/EventBuzz';
import Feed from './pages/Feed';

function App() {
  return (
    <Router>
      <Routes>
        {/* 1. Landing Page (Pública) */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:id" element={<EventDetail />} />

        {/* 2. Rutas Protegidas (Requieren Login y tienen el Menú Lateral) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<WebLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/ticketera" element={<Ticketera />} />
            <Route path="/venues" element={<Venues />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/mensajeria" element={<Mensajeria />} />
            <Route path="/reservas" element={<Reservas />} />
            <Route path="/event-creator" element={<EventCreator />} />
            <Route path="/deportes" element={<Deportes />} />

            <Route path="/feed" element={<Feed />} />
            <Route path="/buzz" element={<EventBuzz />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/developer" element={<DeveloperHub />} />
            <Route path="/integrations" element={<Integrations />} />
            <Route path="/kyc" element={<KycPage />} />
            <Route path="/organizer/sponsors/:eventId?" element={<SponsorsDashboard />} />
            <Route path="/my-tickets" element={<Navigate to="/wallet" replace />} />
            <Route path="/organizer/live/:eventId" element={<OrganizerLive />} />
        <Route path="/organizer/wizard/:eventId/:layoutId" element={<OrganizerWizard />} />
            <Route path="/organizer/wizard/:eventId" element={<OrganizerWizard />} />
            <Route path="/organizer/wizard" element={<OrganizerWizard />} />
          </Route>
        </Route>

        {/* 3. Cualquier ruta desconocida vuelve al inicio */}
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/order/:id/status" element={<OrderStatus />} />
        <Route path="/tickets/scan" element={<ScanTickets />} />
        <Route path="/tickets/scan/:eventId" element={<ScanTickets />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;
