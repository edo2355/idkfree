import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Maintenance from './pages/Maintenance';
import Catalog from './pages/Catalog';
import Login from './pages/Login';
import Register from './pages/Register'; // Asumiendo que existe

function App() {
  return (
    <Router>
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<Navigate to="/catalog" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* El único módulo activo */}
        <Route path="/catalog" element={<Catalog />} />

        {/* Todo lo demás está en mantenimiento */}
        <Route path="/ticketera" element={<Maintenance />} />
        <Route path="/venues" element={<Maintenance />} />
        <Route path="/feed" element={<Maintenance />} />
        <Route path="/wallet" element={<Maintenance />} />
        <Route path="/profile" element={<Maintenance />} />
        
        {/* 404 */}
        <Route path="*" element={<Maintenance />} />
      </Routes>
    </Router>
  );
}

export default App;
