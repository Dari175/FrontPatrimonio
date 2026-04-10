import { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getRoleNames } from '../services/auth';

interface PermissionGuardProps {
  /** Si es true, renderiza el children; si false, muestra mensaje de acceso denegado o nada */
  allowed: boolean;
  /** Si true, muestra mensaje visual de "sin permisos" en lugar de ocultar */
  showDenied?: boolean;
  /** Componente alternativo cuando no tiene permiso */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Envuelve un componente/bloque para mostrarlo solo si `allowed` es verdadero.
 * Uso: <PermissionGuard allowed={perms.canCreateBienes}><button>Crear</button></PermissionGuard>
 */
export function PermissionGuard({
  allowed,
  showDenied = false,
  fallback,
  children,
}: PermissionGuardProps) {
  if (allowed) return <>{children}</>;

  if (fallback) return <>{fallback}</>;

  if (showDenied) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
          <Lock className="w-6 h-6 text-gray-400" />
        </div>
        <p className="text-gray-500 font-medium">Acceso restringido</p>
        <p className="text-sm text-gray-400 mt-1">
          No tienes permisos para ver esta sección
        </p>
      </div>
    );
  }

  return null;
}

/**
 * Botón que solo se renderiza si el usuario tiene permiso.
 * Si no tiene permiso, no muestra nada (o un tooltip deshabilitado).
 */
export function ProtectedButton({
  allowed,
  children,
  className,
  onClick,
  type = 'button',
  disabled,
  title,
}: {
  allowed: boolean;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  title?: string;
}) {
  if (!allowed) return null;
  return (
    <button
      type={type}
      className={className}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {children}
    </button>
  );
}
