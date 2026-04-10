import { LogOut, User, Shield, ChevronDown, Key, Menu } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router';
import { toast } from 'sonner';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

// ─── Etiquetas de ruta ────────────────────────────────────────────────────────

const routeLabels: Record<string, string> = {
  '/': 'Dashboard',
  '/muebles': 'Muebles',
  '/computo': 'Cómputo',
  '/balistico': 'Balístico',
  '/inmuebles': 'Inmuebles',
  '/vehiculos': 'Vehículos',
  '/control': 'Control',
  '/catalogo': 'Catálogo',
  '/admin': 'Administración de Usuarios',
};

function getRoleBadge(roleName: string) {
  switch (roleName) {
    case 'DIRECTOR':
      return { color: 'bg-purple-100 text-purple-700', label: 'Director' };
    case 'COORDINADOR':
      return { color: 'bg-blue-100 text-blue-700', label: 'Coordinador' };
    case 'AUXILIAR_ADMINISTRATIVO':
      return { color: 'bg-green-100 text-green-700', label: 'Auxiliar' };
    default:
      return { color: 'bg-gray-100 text-gray-700', label: roleName };
  }
}

interface NavbarProps {
  onMenuClick?: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const pageTitle = routeLabels[location.pathname] ?? 'Gestión de Bienes';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    toast.success('Sesión cerrada correctamente');
    navigate('/login');
  };

  const primaryRole = user?.roles?.[0];
  const badge = primaryRole ? getRoleBadge(primaryRole.nombre) : null;

  return (
    <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6">
      {/* Botón menú móvil + Título de página */}
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
        )}
        <div>
          <h2 className="text-sm md:text-base font-semibold text-gray-900">{pageTitle}</h2>
          <p className="text-xs text-gray-400 hidden sm:block">Presidencia Municipal de Atotonilco de Tula</p>
        </div>
      </div>

      {/* Usuario */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2 md:gap-3 px-2 md:px-3 py-2 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
        >
          <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm font-bold">
              {user?.nombre?.charAt(0)?.toUpperCase() ?? <User className="w-4 h-4" />}
            </span>
          </div>
          <div className="text-left hidden md:block">
            <p className="text-sm font-semibold text-gray-900 leading-tight">
              {user?.nombre} {user?.apellidos}
            </p>
            {badge && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${badge.color}`}
              >
                <Shield className="w-2.5 h-2.5" />
                {badge.label}
              </span>
            )}
          </div>
          <ChevronDown
            className={`w-4 h-4 text-gray-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {/* Dropdown */}
        {menuOpen && (
          <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
            {/* Info usuario */}
            <div className="px-4 py-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold">
                  {user?.nombre?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {user?.nombre} {user?.apellidos}
                  </p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
              </div>
              {/* Todos los roles */}
              {user?.roles && user.roles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {user.roles.map((r) => {
                    const b = getRoleBadge(r.nombre);
                    return (
                      <span
                        key={r._id}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1 ${b.color}`}
                      >
                        <Shield className="w-2.5 h-2.5" />
                        {b.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Estado */}
            <div className="px-4 py-2">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Estado de cuenta</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    user?.estado === 'ALTA'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {user?.estado ?? 'ALTA'}
                </span>
              </div>
            </div>

            <div className="border-t border-gray-100 mt-1">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors text-sm font-medium rounded-b-2xl"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}