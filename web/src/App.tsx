import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Maintenance from './pages/Maintenance';
import Catalog from './pages/Catalog';
import Login from './pages/Login';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/catalog" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/catalog" element={<Catalog />} />
        
        {/* Todo lo demás en mantenimiento */}
        <Route path="/ticketera" element={<Maintenance />} />
        <Route path="*" element={<Maintenance />} />
      </Routes>
    </Router>
  );
}

export default App;
