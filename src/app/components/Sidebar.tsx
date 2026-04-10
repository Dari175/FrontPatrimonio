import { Link, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Armchair,
  Monitor,
  Shield,
  Car,
  Radio,
  Book,
  Building2,
  Users,
  Lock,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

const mainMenuItems: Array<{
  path: string;
  icon: React.ElementType;
  label: string;
  permissionKey?: string;
}> = [
  { path: '/',          icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/muebles',   icon: Armchair,        label: 'Muebles',    permissionKey: 'muebles'   },
  { path: '/computo',   icon: Monitor,         label: 'Cómputo',    permissionKey: 'computo'   },
  { path: '/balistico', icon: Shield,          label: 'Balístico',  permissionKey: 'balistico' },
  { path: '/inmuebles', icon: Building2,       label: 'Inmuebles',  permissionKey: 'inmuebles' },
  { path: '/vehiculos', icon: Car,             label: 'Vehículos',  permissionKey: 'vehiculos' },
  { path: '/control',   icon: Radio,           label: 'Control',    permissionKey: 'control'   },
  { path: '/catalogo',  icon: Book,            label: 'Catálogo',   permissionKey: 'catalogo'  },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const location = useLocation();
  const { user } = useAuth();
  const perms = usePermissions();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const visibleItems = mainMenuItems.filter((item) => {
    if (!item.permissionKey) return true;
    return perms.puede(item.permissionKey, 'leer');
  });

  return (
    <div className="w-64 h-screen flex flex-col bg-white border-r border-gray-200">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm" 
            style={{ backgroundColor: '#06b6d4' }}
          >
            <Lock className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-900 leading-tight">
              Sistema de Bienes
            </h1>
            <p className="text-xs text-gray-500">
              Presidencia Municipal
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <p className="text-[10px] font-semibold uppercase tracking-wider px-3 mb-3 text-gray-400">
          Inventario
        </p>
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <Link key={item.path} to={item.path} onClick={onClose}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
                style={{
                  backgroundColor: active ? '#06b6d4' : 'transparent',
                }}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm font-medium">{item.label}</span>
              </div>
            </Link>
          );
        })}

        {/* Panel de Administración */}
        {perms.canViewAdmin && (
          <>
            <div className="pt-4 pb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider px-3 text-gray-400">
                Administración
              </p>
            </div>
            <Link to="/admin" onClick={onClose}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isActive('/admin')
                    ? 'text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
                style={{
                  backgroundColor: isActive('/admin') ? '#06b6d4' : 'transparent',
                }}
              >
                <Users className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm font-medium">Panel Admin</span>
              </div>
            </Link>
          </>
        )}
      </nav>

      {/* Usuario */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-sm">
            <span className="text-sm font-bold text-white">
              {user?.nombre?.[0]?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {user?.nombre || 'Usuario'}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user?.roles?.[0]?.nombre || 'Sin rol'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
