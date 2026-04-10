import { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { puede, puedeVerModulo, getModulosVisibles } from '../utils/permissions';

/**
 * Hook de Permisos - 100% basado en backend
 * 
 * NO calcula permisos localmente.
 * Solo interpreta el array user.permisos que viene del backend.
 */
export function usePermissions() {
  const { user } = useAuth();

  // DEBUG: Ver datos del usuario
  console.log('🔍 [usePermissions] Usuario completo:', user);
  console.log('🔍 [usePermissions] Nivel:', user?.nivel);
  console.log('🔍 [usePermissions] Permisos:', user?.permisos);
  console.log('🔍 [usePermissions] Roles:', user?.roles);

  // Detectar si es administrador (verificar nivel en roles)
  const esAdmin = user?.roles?.some(r => r.nivel === 1 || r.nombre === 'ADMIN');
  console.log('🔍 [usePermissions] Es Admin?:', esAdmin);

  // ── Dashboard ──────────────────────────────────────────────────────────────
  const canViewDashboard = useMemo(
    () => puedeVerModulo(user, 'dashboard') || esAdmin,
    [user, esAdmin]
  );

  // ── Módulos de Inventario ──────────────────────────────────────────────────
  const canViewMuebles = useMemo(() => puedeVerModulo(user, 'muebles'), [user]);
  const canCreateMuebles = useMemo(() => puede(user, 'muebles', 'crear'), [user]);
  const canEditMuebles = useMemo(() => puede(user, 'muebles', 'editar'), [user]);
  const canDeleteMuebles = useMemo(() => puede(user, 'muebles', 'eliminar'), [user]);

  const canViewComputo = useMemo(() => puedeVerModulo(user, 'computo'), [user]);
  const canCreateComputo = useMemo(() => puede(user, 'computo', 'crear'), [user]);
  const canEditComputo = useMemo(() => puede(user, 'computo', 'editar'), [user]);
  const canDeleteComputo = useMemo(() => puede(user, 'computo', 'eliminar'), [user]);

  const canViewBalistico = useMemo(() => puedeVerModulo(user, 'balistico'), [user]);
  const canCreateBalistico = useMemo(() => puede(user, 'balistico', 'crear'), [user]);
  const canEditBalistico = useMemo(() => puede(user, 'balistico', 'editar'), [user]);
  const canDeleteBalistico = useMemo(() => puede(user, 'balistico', 'eliminar'), [user]);

  const canViewInmuebles = useMemo(() => puedeVerModulo(user, 'inmuebles'), [user]);
  const canCreateInmuebles = useMemo(() => puede(user, 'inmuebles', 'crear'), [user]);
  const canEditInmuebles = useMemo(() => puede(user, 'inmuebles', 'editar'), [user]);
  const canDeleteInmuebles = useMemo(() => puede(user, 'inmuebles', 'eliminar'), [user]);

  const canViewVehiculos = useMemo(() => puedeVerModulo(user, 'vehiculos'), [user]);
  const canCreateVehiculos = useMemo(() => puede(user, 'vehiculos', 'crear'), [user]);
  const canEditVehiculos = useMemo(() => puede(user, 'vehiculos', 'editar'), [user]);
  const canDeleteVehiculos = useMemo(() => puede(user, 'vehiculos', 'eliminar'), [user]);

  const canViewControl = useMemo(() => puedeVerModulo(user, 'control'), [user]);
  const canCreateControl = useMemo(() => puede(user, 'control', 'crear'), [user]);
  const canEditControl = useMemo(() => puede(user, 'control', 'editar'), [user]);
  const canDeleteControl = useMemo(() => puede(user, 'control', 'eliminar'), [user]);

  const canViewCatalogo = useMemo(() => puedeVerModulo(user, 'catalogo'), [user]);
  const canCreateCatalogo = useMemo(() => puede(user, 'catalogo', 'crear'), [user]);
  const canEditCatalogo = useMemo(() => puede(user, 'catalogo', 'editar'), [user]);
  const canDeleteCatalogo = useMemo(() => puede(user, 'catalogo', 'eliminar'), [user]);

  // ── Administración ─────────────────────────────────────────────────────────
  // Verificar si puede acceder al panel admin: si tiene permisos en cualquier módulo admin O es admin
  const canViewAdmin = useMemo(() => {
    if (esAdmin) return true;
    
    // Verificar si tiene permisos en alguno de los módulos del panel admin
    const modulosAdmin = ['usuarios', 'roles', 'imagenes', 'importador'];
    return modulosAdmin.some(modulo => puedeVerModulo(user, modulo));
  }, [user, esAdmin]);
  
  const canViewUsers = useMemo(() => puedeVerModulo(user, 'usuarios'), [user]);
  const canCreateUser = useMemo(() => puede(user, 'usuarios', 'crear'), [user]);
  const canEditUser = useMemo(() => puede(user, 'usuarios', 'editar'), [user]);
  const canDeleteUser = useMemo(() => puede(user, 'usuarios', 'eliminar'), [user]);
  const canChangeUserStatus = useMemo(() => puede(user, 'usuarios', 'editar'), [user]);
  const canManageUserRoles = useMemo(() => esAdmin, [esAdmin]);

  const canViewRoles = useMemo(() => puedeVerModulo(user, 'roles'), [user]);
  const canCreateRole = useMemo(() => puede(user, 'roles', 'crear'), [user]);
  const canEditRole = useMemo(() => puede(user, 'roles', 'editar'), [user]);
  const canDeleteRole = useMemo(() => puede(user, 'roles', 'eliminar'), [user]);
  const canToggleRole = useMemo(() => puede(user, 'roles', 'editar'), [user]);

  const canViewImages = useMemo(() => puedeVerModulo(user, 'imagenes'), [user]);
  const canUploadImages = useMemo(() => puede(user, 'imagenes', 'crear'), [user]);
  const canDeleteImages = useMemo(() => puede(user, 'imagenes', 'eliminar'), [user]);

  const canViewImportador = useMemo(() => puedeVerModulo(user, 'importador'), [user]);
  const canUseImportador = useMemo(() => puede(user, 'importador', 'crear'), [user]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const isAdmin = useMemo(() => esAdmin, [esAdmin]);
  
  const visibleModules = useMemo(() => getModulosVisibles(user), [user]);

  return useMemo(
    () => ({
      // Dashboard
      canViewDashboard,

      // Muebles
      canViewMuebles,
      canCreateMuebles,
      canEditMuebles,
      canDeleteMuebles,

      // Cómputo
      canViewComputo,
      canCreateComputo,
      canEditComputo,
      canDeleteComputo,

      // Balístico
      canViewBalistico,
      canCreateBalistico,
      canEditBalistico,
      canDeleteBalistico,

      // Inmuebles
      canViewInmuebles,
      canCreateInmuebles,
      canEditInmuebles,
      canDeleteInmuebles,

      // Vehículos
      canViewVehiculos,
      canCreateVehiculos,
      canEditVehiculos,
      canDeleteVehiculos,

      // Control
      canViewControl,
      canCreateControl,
      canEditControl,
      canDeleteControl,

      // Catálogo
      canViewCatalogo,
      canCreateCatalogo,
      canEditCatalogo,
      canDeleteCatalogo,

      // Administración
      canViewAdmin,
      canViewUsers,
      canCreateUser,
      canEditUser,
      canDeleteUser,
      canChangeUserStatus,
      canManageUserRoles,

      // Roles
      canViewRoles,
      canCreateRole,
      canEditRole,
      canDeleteRole,
      canToggleRole,

      // Imágenes
      canViewImages,
      canUploadImages,
      canDeleteImages,

      // Importador
      canViewImportador,
      canUseImportador,

      // Helpers
      isAdmin,
      visibleModules,

      // Función genérica para verificar permisos dinámicamente
      puede: (modulo: string, accion: string) => puede(user, modulo, accion),
    }),
    [
      canViewDashboard,
      canViewMuebles,
      canCreateMuebles,
      canEditMuebles,
      canDeleteMuebles,
      canViewComputo,
      canCreateComputo,
      canEditComputo,
      canDeleteComputo,
      canViewBalistico,
      canCreateBalistico,
      canEditBalistico,
      canDeleteBalistico,
      canViewInmuebles,
      canCreateInmuebles,
      canEditInmuebles,
      canDeleteInmuebles,
      canViewVehiculos,
      canCreateVehiculos,
      canEditVehiculos,
      canDeleteVehiculos,
      canViewControl,
      canCreateControl,
      canEditControl,
      canDeleteControl,
      canViewCatalogo,
      canCreateCatalogo,
      canEditCatalogo,
      canDeleteCatalogo,
      canViewAdmin,
      canViewUsers,
      canCreateUser,
      canEditUser,
      canDeleteUser,
      canChangeUserStatus,
      canManageUserRoles,
      canViewRoles,
      canCreateRole,
      canEditRole,
      canDeleteRole,
      canToggleRole,
      canViewImages,
      canUploadImages,
      canDeleteImages,
      canViewImportador,
      canUseImportador,
      isAdmin,
      visibleModules,
      user,
    ]
  );
}

export const ROLES = {
  DIRECTOR: 'DIRECTOR',
  COORDINADOR: 'COORDINADOR',
  AUXILIAR: 'AUXILIAR_ADMINISTRATIVO',
} as const;