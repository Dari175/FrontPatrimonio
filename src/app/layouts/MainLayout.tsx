import { Outlet, useNavigate } from 'react-router';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { Shield } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

// ─── Loading skeleton mientras se valida la sesión ────────────────────────────
function SessionLoader() {
  return (
    <div className="flex h-screen bg-gray-50 items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        {/* Ícono animado */}
        <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/30 animate-pulse">
          <Shield className="w-8 h-8 text-white" />
        </div>
        <div className="flex flex-col items-center gap-1">
          <p className="text-gray-700 font-medium text-sm">Verificando sesión…</p>
          <p className="text-gray-400 text-xs">Sistema de Gestión de Bienes</p>
        </div>
        {/* Barra de progreso */}
        <div className="w-48 h-1 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-cyan-400 to-cyan-600 rounded-full animate-[shimmer_1.5s_ease-in-out_infinite]"
               style={{ animation: 'shimmer 1.5s ease-in-out infinite' }} />
        </div>
      </div>
      <style>{`
        @keyframes shimmer {
          0%   { width: 0%;   margin-left: 0%; }
          50%  { width: 70%;  margin-left: 15%; }
          100% { width: 0%;   margin-left: 100%; }
        }
      `}</style>
    </div>
  );
}

export function MainLayout() {
  const { isLoading, isAuthenticated, needsPrivacyAcceptance, needsPasswordChange } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Redirigir a login si no está autenticado
  // IMPORTANTE: Solo incluir isLoading e isAuthenticated como dependencias
  // navigate es estable y no necesita estar en las dependencias
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isLoading, isAuthenticated, navigate]);

  // Mientras se valida la sesión (solo ocurre sin caché, ej. primer acceso)
  if (isLoading) {
    return <SessionLoader />;
  }

  // Sin sesión válida → mostrar loading mientras navega
  if (!isAuthenticated) {
    return <SessionLoader />;
  }

  // Si necesita aceptar el aviso de privacidad, mostrar pantalla de espera
  // El modal se renderiza desde el AuthProvider
  if (needsPrivacyAcceptance) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/30">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <div className="flex flex-col items-center gap-1">
            <p className="text-gray-700 font-medium text-sm">Esperando aceptación del aviso de privacidad...</p>
            <p className="text-gray-400 text-xs">Por favor revisa el modal</p>
          </div>
        </div>
      </div>
    );
  }

  // Si necesita cambiar contraseña (primer inicio de sesión), mostrar pantalla de espera
  // El modal se renderiza desde el AuthProvider
  if (needsPasswordChange) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/30">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <div className="flex flex-col items-center gap-1">
            <p className="text-gray-700 font-medium text-sm">Cambio de contraseña requerido</p>
            <p className="text-gray-400 text-xs">Por favor completa el cambio de contraseña</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Overlay para móvil */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar - responsive */}
      <div className={`
        fixed lg:static inset-y-0 left-0 z-50
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden w-full">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}