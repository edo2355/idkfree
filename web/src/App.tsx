import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import WebLayout from './layouts/WebLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Páginas
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Catalog from './pages/Catalog';
import Ticketera from './pages/Ticketera';
import Venues from './pages/Venues';
import Wallet from './pages/Wallet';
import Profile from './pages/Profile';
// Importa aquí las demás páginas si las tienes (Feed, Shop, etc.)
// import Feed from './pages/Feed';
// import Shop from './pages/Shop';

function App() {
  return (
    <Router>
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />

        {/* Rutas Protegidas (Requieren Login) con el Layout (Navigator) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<WebLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/ticketera" element={<Ticketera />} />
            <Route path="/venues" element={<Venues />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/profile" element={<Profile />} />
            
            {/* Descomenta si tienes estas rutas */}
            {/* <Route path="/feed" element={<Feed />} /> */}
            {/* <Route path="/shop" element={<Shop />} /> */}
          </Route>
        </Route>

        {/* Cualquier otra ruta redirige al dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
