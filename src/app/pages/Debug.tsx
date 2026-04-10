import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { RefreshCw, Trash2, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { auth } from '../services/auth';
import { toast } from 'sonner';

export default function Debug() {
  const { user, needsPrivacyAcceptance, needsPasswordChange } = useAuth();
  const perms = usePermissions();
  const [loading, setLoading] = useState(false);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const response = await auth.getMe();
      if (response && response.ok && response.usuario) {
        toast.success('Usuario actualizado');
        // Actualizar localStorage
        localStorage.setItem('user_data', JSON.stringify(response.usuario));
        window.location.reload();
      } else {
        toast.error('No se pudo obtener el usuario');
      }
    } catch (error) {
      toast.error('Error al refrescar usuario');
    }
    setLoading(false);
  };

  const handleClearCache = () => {
    if (confirm('⚠️ Esto cerrará tu sesión y limpiará todos los datos en caché. ¿Continuar?')) {
      localStorage.clear();
      sessionStorage.clear();
      toast.success('Caché limpiado. Redirigiendo al login...');
      setTimeout(() => {
        window.location.href = '/login';
      }, 1000);
    }
  };

  const handleForcePrivacyModal = () => {
    // Forzar el modal de privacidad modificando el usuario en localStorage
    if (user) {
      const updatedUser = { ...user, avisoPrivacidadAceptado: false };
      localStorage.setItem('user_data', JSON.stringify(updatedUser));
      toast.info('Recarga la página para ver el modal de privacidad');
    }
  };

  const handleForcePasswordModal = () => {
    // Forzar el modal de cambio de contraseña
    if (user) {
      const updatedUser = { ...user, requiereCambioPassword: true };
      localStorage.setItem('user_data', JSON.stringify(updatedUser));
      toast.info('Recarga la página para ver el modal de cambio de contraseña');
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">🔍 Página de Diagnóstico</h1>
        <div className="flex gap-2">
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refrescar desde backend
          </button>
          <button
            onClick={handleClearCache}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            <Trash2 className="w-4 h-4" />
            Limpiar caché
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Estado de Modales */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 text-gray-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            Estado de Modales de Usuario Nuevo
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded border ${needsPrivacyAcceptance ? 'bg-yellow-50 border-yellow-300' : 'bg-green-50 border-green-300'}`}>
              <div className="font-bold mb-2">
                {needsPrivacyAcceptance ? '⚠️ Modal de Privacidad ACTIVO' : '✅ Aviso de Privacidad Aceptado'}
              </div>
              <div className="text-sm space-y-1">
                <div>
                  <strong>avisoPrivacidadAceptado:</strong> {String(user?.avisoPrivacidadAceptado)}
                </div>
                <div>
                  <strong>needsPrivacyAcceptance:</strong> {String(needsPrivacyAcceptance)}
                </div>
                <div>
                  <strong>fechaAceptacionAviso:</strong> {user?.fechaAceptacionAviso ?? 'N/A'}
                </div>
              </div>
              <button
                onClick={handleForcePrivacyModal}
                className="mt-3 px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700"
              >
                🔧 Forzar modal (test)
              </button>
            </div>

            <div className={`p-4 rounded border ${needsPasswordChange ? 'bg-yellow-50 border-yellow-300' : 'bg-green-50 border-green-300'}`}>
              <div className="font-bold mb-2">
                {needsPasswordChange ? '⚠️ Modal de Cambio de Contraseña ACTIVO' : '✅ Contraseña Actualizada'}
              </div>
              <div className="text-sm space-y-1">
                <div>
                  <strong>requiereCambioPassword:</strong> {String(user?.requiereCambioPassword)}
                </div>
                <div>
                  <strong>needsPasswordChange:</strong> {String(needsPasswordChange)}
                </div>
              </div>
              <button
                onClick={handleForcePasswordModal}
                className="mt-3 px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700"
              >
                🔧 Forzar modal (test)
              </button>
            </div>
          </div>
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800">
            <strong>💡 Nota:</strong> Si los modales no aparecen cuando deberían, es porque los campos en el backend ya están marcados como aceptados.
            Para probar los modales, usa los botones "Forzar modal" y recarga la página.
          </div>
        </div>

        {/* Usuario completo */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-900">👤 Datos del Usuario</h2>
          <div className="space-y-2 text-sm">
            <div>
              <strong>Nombre:</strong> {user?.nombre} {user?.apellidos}
            </div>
            <div>
              <strong>Email:</strong> {user?.email}
            </div>
            <div>
              <strong>Nivel:</strong> {user?.nivel ?? 'undefined'}
            </div>
            <div>
              <strong>Estado:</strong> {user?.estado}
            </div>
            <div>
              <strong>Aviso Privacidad:</strong> {user?.avisoPrivacidadAceptado ? '✅ Sí' : '❌ No'}
            </div>
            <div>
              <strong>Requiere Cambio Password:</strong> {user?.requiereCambioPassword ? '⚠️ Sí' : '✅ No'}
            </div>
          </div>
        </div>

        {/* Roles */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-900">🎭 Roles del Usuario</h2>
          {user?.roles && user.roles.length > 0 ? (
            <div className="space-y-2">
              {user.roles.map((rol, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded border border-gray-200">
                  <div className="font-bold">{typeof rol === 'string' ? rol : rol.nombre}</div>
                  {typeof rol !== 'string' && (
                    <>
                      <div className="text-sm text-gray-600">{rol.descripcion}</div>
                      <div className="text-xs text-gray-500">Nivel: {rol.nivel ?? 'N/A'}</div>
                      <div className="text-xs text-gray-500">Activo: {rol.activo ? 'Sí' : 'No'}</div>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500">No tiene roles asignados</div>
          )}
        </div>

        {/* Permisos del backend */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 text-gray-900">🔐 Permisos del Backend</h2>
          {user?.permisos && user.permisos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {user.permisos.map((permiso, idx) => (
                <div key={idx} className="p-4 bg-blue-50 rounded border border-blue-200">
                  <div className="font-bold text-blue-900 mb-2">{permiso.modulo}</div>
                  <div className="space-y-1">
                    {permiso.acciones.map((accion, aIdx) => (
                      <div key={aIdx} className="text-sm text-blue-700">
                        ✓ {accion}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 bg-red-50 border border-red-200 rounded text-red-700">
              ⚠️ <strong>PROBLEMA DETECTADO:</strong> El usuario no tiene permisos asignados en el array{' '}
              <code className="bg-red-100 px-2 py-1 rounded">user.permisos</code>
              <div className="mt-2 text-sm">
                Esto significa que el backend NO está devolviendo el campo <code>permisos</code> o está vacío.
              </div>
            </div>
          )}
        </div>

        {/* Permisos computados del hook */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 text-gray-900">⚙️ Permisos Computados (Frontend)</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <PermissionBadge label="Dashboard" value={perms.canViewDashboard} />
            <PermissionBadge label="Admin Panel" value={perms.canViewAdmin} />
            <PermissionBadge label="Ver Usuarios" value={perms.canViewUsers} />
            <PermissionBadge label="Crear Usuario" value={perms.canCreateUser} />
            <PermissionBadge label="Ver Roles" value={perms.canViewRoles} />
            <PermissionBadge label="Crear Rol" value={perms.canCreateRole} />
            <PermissionBadge label="Ver Muebles" value={perms.canViewMuebles} />
            <PermissionBadge label="Crear Muebles" value={perms.canCreateMuebles} />
            <PermissionBadge label="Ver Cómputo" value={perms.canViewComputo} />
            <PermissionBadge label="Crear Cómputo" value={perms.canCreateComputo} />
            <PermissionBadge label="Ver Balístico" value={perms.canViewBalistico} />
            <PermissionBadge label="Crear Balístico" value={perms.canCreateBalistico} />
            <PermissionBadge label="Ver Inmuebles" value={perms.canViewInmuebles} />
            <PermissionBadge label="Crear Inmuebles" value={perms.canCreateInmuebles} />
            <PermissionBadge label="Ver Vehículos" value={perms.canViewVehiculos} />
            <PermissionBadge label="Crear Vehículos" value={perms.canCreateVehiculos} />
            <PermissionBadge label="Ver Control" value={perms.canViewControl} />
            <PermissionBadge label="Crear Control" value={perms.canCreateControl} />
            <PermissionBadge label="Ver Catálogo" value={perms.canViewCatalogo} />
            <PermissionBadge label="Crear Catálogo" value={perms.canCreateCatalogo} />
          </div>
        </div>

        {/* Objeto usuario completo (JSON) */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 lg:col-span-2">
          <h2 className="text-xl font-bold mb-4 text-gray-900">📋 Usuario Completo (JSON)</h2>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto text-xs">
            {JSON.stringify(user, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

function PermissionBadge({ label, value }: { label: string; value: boolean }) {
  return (
    <div
      className={`px-3 py-2 rounded text-center ${
        value ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-gray-100 text-gray-500 border border-gray-300'
      }`}
    >
      {value ? '✓' : '✗'} {label}
    </div>
  );
}