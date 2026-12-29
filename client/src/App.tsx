import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './features/auth/context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { brandConfig } from './config/brand.config';

// Layouts
import { AdminLayout } from './components/layout/AdminLayout/AdminLayout';

// Páginas Públicas
import { Home } from './pages/Home/Home';
import { PropertyDetail } from './pages/PropertyDetail/PropertyDetail';
import { PropertyPrint } from './pages/PropertyPrint/PropertyPrint';

// Páginas Privadas (Admin)
import { AdminLogin } from './pages/AdminLogin/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard/AdminDashboard';
import { AdminPropertyCreate } from './pages/AdminPropertyCreate/AdminPropertyCreate';
import { AdminPropertyEdit } from './pages/AdminPropertyEdit/AdminPropertyEdit';

import { FloatingWhatsApp } from './components/ui/FloatingWhatsApp';

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
};

export const App: React.FC = () => {
  useEffect(() => {
    document.title = `${brandConfig.name} | ${brandConfig.slogan}`;
  }, []);
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Rutas Públicas */}
          <Route path="/" element={<Home />} />
          <Route path="/propiedad/:id" element={<PropertyDetail />} />

          {/* Autenticación Panel Moya */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Rutas Protegidas del Panel de Administración */}
          <Route element={<ProtectedRoute />}>
            <Route path="/admin/imprimir/:id" element={<PropertyPrint />} />
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/nueva" element={<AdminPropertyCreate />} />
              <Route path="/admin/editar/:id" element={<AdminPropertyEdit />} />
            </Route>
          </Route>

          {/* Redirección por defecto */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* Botón Flotante de WhatsApp para visitantes (se oculta en panel admin) */}
        <FloatingWhatsApp />
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
