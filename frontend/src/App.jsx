import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import LoginPage from './pages/LoginPage';
import BookingPage from './pages/BookingPage';
import OwnerDashboard from './pages/OwnerDashboard';
import OwnerClientProfile from './pages/OwnerClientProfile';
import BarberPortal from './pages/BarberPortal';

function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'owner') return <Navigate to="/owner" replace />;
  return <Navigate to="/barber" replace />;
}

function ProtectedRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'owner' ? '/owner' : '/barber'} replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RoleRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/book" element={<BookingPage />} />
      <Route
        path="/owner"
        element={<ProtectedRoute role="owner"><OwnerDashboard /></ProtectedRoute>}
      />
      <Route
        path="/owner/clients/:id"
        element={<ProtectedRoute role="owner"><OwnerClientProfile /></ProtectedRoute>}
      />
      <Route
        path="/barber"
        element={<ProtectedRoute role="barber"><BarberPortal /></ProtectedRoute>}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}
