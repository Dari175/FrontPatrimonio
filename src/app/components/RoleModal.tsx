import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Shield,
  X,
  Loader2,
  Users,
  Package,
  LayoutDashboard,
  Monitor,
  Radio,
  Building2,
  Car,
  Book,
  UserCog,
  FileSpreadsheet,
  AlertTriangle,
  Image,
  Eye,
  Plus,
  Edit3,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { auth, Role } from '../services/auth';
import { ConfirmAdminCredentials } from './ConfirmAdminCredentials';
import { useAuth } from '../contexts/AuthContext';

interface RoleModalProps {
  open: boolean;
  role: Role | null;
  onClose: () => void;
  onSaved: () => void;
}

type Accion = 'crear' | 'leer' | 'editar' | 'eliminar';

const ACCIONES_CONFIG = {
  leer: { label: 'Ver', icon: Eye, color: 'bg-blue-500', hoverColor: 'hover:bg-blue-600' },
  crear: { label: 'Crear', icon: Plus, color: 'bg-green-500', hoverColor: 'hover:bg-green-600' },
  editar: { label: 'Editar', icon: Edit3, color: 'bg-amber-500', hoverColor: 'hover:bg-amber-600' },
  eliminar: { label: 'Eliminar', icon: Trash2, color: 'bg-red-500', hoverColor: 'hover:bg-red-600' },
};

export function RoleModal({ open, role, onClose, onSaved }: RoleModalProps) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [nivel, setNivel] = useState<number>(5);
  const [permisos, setPermisos] = useState<{ modulo: string; acciones: Accion[] }[]>([]);
  const [saving, setSaving] = useState(false);
  const [showConfirmCredentials, setShowConfirmCredentials] = useState(false);
  const [pendingPermissionChange, setPendingPermissionChange] = useState<{
    moduloId: string;
    accion: Accion;
  } | null>(null);
  
  const { user } = useAuth();

  // Categorías de módulos
  const categorias = {
    inventario: {
      titulo: 'Módulos de Inventario',
      modulos: [
        { id: 'dashboard', nombre: 'Dashboard', icon: LayoutDashboard },
        { id: 'muebles', nombre: 'Muebles', icon: Package },
        { id: 'computo', nombre: 'Cómputo', icon: Monitor },
        { id: 'balistico', nombre: 'Balístico', icon: Shield },
        { id: 'inmuebles', nombre: 'Inmuebles', icon: Building2 },
        { id: 'vehiculos', nombre: 'Vehículos', icon: Car },
        { id: 'control', nombre: 'Control', icon: Radio },
        { id: 'catalogo', nombre: 'Catálogo', icon: Book },
      ],
    },
    administracion: {
      titulo: 'Panel de Administración',
      requiereConfirmacion: true,
      modulos: [
        { id: 'usuarios', nombre: 'Usuarios', icon: Users },
        { id: 'roles', nombre: 'Roles', icon: UserCog },
        { id: 'imagenes', nombre: 'Imágenes', icon: Image },
        { id: 'importador', nombre: 'Importar BD', icon: FileSpreadsheet },
      ],
    },
  };

  useEffect(() => {
    if (open) {
      if (role) {
        setNombre(role.nombre);
        setDescripcion(role.descripcion || '');
        setNivel(role.nivel || 5);
        setPermisos(role.permisos || []);
      } else {
        setNombre('');
        setDescripcion('');
        setNivel(5);
        setPermisos([]);
      }
    }
  }, [open, role]);

  if (!open) return null;

  const esModuloSensible = (moduloId: string): boolean => {
    return categorias.administracion.modulos.some((m) => m.id === moduloId);
  };

  const tienePermiso = (moduloId: string, accion: Accion): boolean => {
    const permiso = permisos.find((p) => p.modulo === moduloId);
    return permiso?.acciones.includes(accion) || false;
  };

  const moduloTieneAlgunPermiso = (moduloId: string): boolean => {
    return permisos.some((p) => p.modulo === moduloId);
  };

  // Toggle del módulo completo (activa/desactiva el permiso de "leer")
  const toggleModulo = async (moduloId: string) => {
    const tieneAlgunPermiso = moduloTieneAlgunPermiso(moduloId);
    
    if (tieneAlgunPermiso) {
      // Si ya tiene permisos, removerlos todos
      setPermisos((prev) => prev.filter((p) => p.modulo !== moduloId));
    } else {
      // Si no tiene permisos, activar "leer"
      const esSensible = esModuloSensible(moduloId);
      
      if (esSensible) {
        setPendingPermissionChange({ moduloId, accion: 'leer' });
        setShowConfirmCredentials(true);
      } else {
        setPermisos((prev) => [...prev, { modulo: moduloId, acciones: ['leer'] }]);
      }
    }
  };

  const togglePermiso = async (moduloId: string, accion: Accion) => {
    const esSensible = esModuloSensible(moduloId);
    const tieneActualmente = tienePermiso(moduloId, accion);

    // Si es sensible y se está agregando un permiso, requerir confirmación
    if (esSensible && !tieneActualmente) {
      setPendingPermissionChange({ moduloId, accion });
      setShowConfirmCredentials(true);
      return;
    }

    // Si no es sensible o se está removiendo, cambiar directamente
    aplicarCambioPermiso(moduloId, accion);
  };

  const aplicarCambioPermiso = (moduloId: string, accion: Accion) => {
    setPermisos((prev) => {
      const permisoExistente = prev.find((p) => p.modulo === moduloId);
      
      if (permisoExistente) {
        // Si ya tiene el permiso, quitarlo
        if (permisoExistente.acciones.includes(accion)) {
          const nuevasAcciones = permisoExistente.acciones.filter((a) => a !== accion);
          
          // Si no quedan acciones, eliminar el permiso completo
          if (nuevasAcciones.length === 0) {
            return prev.filter((p) => p.modulo !== moduloId);
          }
          
          // Actualizar las acciones
          return prev.map((p) =>
            p.modulo === moduloId ? { ...p, acciones: nuevasAcciones } : p
          );
        } else {
          // Agregar la acción
          return prev.map((p) =>
            p.modulo === moduloId
              ? { ...p, acciones: [...p.acciones, accion] }
              : p
          );
        }
      } else {
        // Crear nuevo permiso con esta acción
        return [...prev, { modulo: moduloId, acciones: [accion] }];
      }
    });
  };

  const handleConfirmCredentials = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await auth.login(email, password);
      
      if (response.ok && response.usuario) {
        if (response.usuario._id === user?._id && response.usuario.roles?.[0]?.nivel === 1) {
          if (pendingPermissionChange) {
            aplicarCambioPermiso(pendingPermissionChange.moduloId, pendingPermissionChange.accion);
            setPendingPermissionChange(null);
          }
          
          setShowConfirmCredentials(false);
          toast.success('Credenciales verificadas');
          return true;
        } else {
          toast.error('Acceso denegado', {
            description: 'Solo el administrador puede asignar permisos administrativos',
          });
          return false;
        }
      } else {
        toast.error('Credenciales incorrectas');
        return false;
      }
    } catch (error) {
      toast.error('Error de verificación');
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const data = {
        nombre: nombre.toUpperCase().trim(),
        descripcion: descripcion.trim(),
        nivel,
        permisos,
      };

      let response;
      if (role) {
        response = await auth.updateRol(role._id, data);
      } else {
        response = await auth.createRol(data);
      }

      if (response.ok) {
        toast.success(role ? 'Rol actualizado' : 'Rol creado');
        onSaved();
        onClose();
      } else {
        toast.error('Error al guardar', {
          description: response.message || 'No se pudo guardar el rol',
        });
      }
    } catch (error) {
      console.error('Error al guardar rol:', error);
      toast.error('Error inesperado');
    } finally {
      setSaving(false);
    }
  };

  const contarPermisosModulo = (moduloId: string) => {
    const permiso = permisos.find((p) => p.modulo === moduloId);
    return permiso?.acciones.length || 0;
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-2 sm:p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#06b6d4' }}>
                <Shield className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">
                {role ? 'Editar rol' : 'Nuevo rol'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
            <div className="p-4 sm:p-6 space-y-6">
              {/* Información básica */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {!role && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre del rol <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:border-transparent outline-none text-sm font-mono uppercase"
                      style={{ focusRing: '2px solid #06b6d4' }}
                      placeholder="NOMBRE_ROL"
                      required
                    />
                  </div>
                )}

                {role && (
                  <div className="md:col-span-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-xs text-gray-500">Nombre del rol</p>
                    <p className="font-semibold text-gray-900 font-mono">{role.nombre}</p>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción
                  </label>
                  <textarea
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:border-transparent outline-none text-sm resize-none"
                    placeholder="Descripción del rol..."
                    rows={2}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nivel de jerarquía <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={nivel}
                    onChange={(e) => setNivel(parseInt(e.target.value) || 5)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:border-transparent outline-none text-sm"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    1 = Admin, mayor número = menor jerarquía
                  </p>
                </div>
              </div>

              {/* Asignación de permisos */}
              <div className="border-t border-gray-100 pt-6 space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-900 font-medium mb-1">
                    💡 ¿Cómo asignar permisos?
                  </p>
                  <p className="text-xs text-blue-700">
                    <strong>Haz clic en la tarjeta del módulo</strong> para activar/desactivar el acceso de lectura. 
                    Luego, usa los botones de acciones para dar permisos específicos.
                  </p>
                </div>

                {Object.entries(categorias).map(([key, categoria]) => (
                  <div key={key} className="space-y-3">
                    {/* Header de categoría */}
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-gray-900">
                        {categoria.titulo}
                      </h4>
                      {categoria.requiereConfirmacion && (
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                      )}
                    </div>

                    {/* Grid de módulos */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {categoria.modulos.map((modulo) => {
                        const Icon = modulo.icon;
                        const tienePermisos = moduloTieneAlgunPermiso(modulo.id);

                        return (
                          <div
                            key={modulo.id}
                            className={`p-3 border-2 rounded-lg transition-all ${
                              tienePermisos
                                ? 'border-cyan-400 bg-cyan-50'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            {/* Header del módulo - Clickeable */}
                            <button
                              type="button"
                              onClick={() => toggleModulo(modulo.id)}
                              className="w-full flex items-center gap-2 mb-3 group"
                            >
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                                tienePermisos ? 'bg-cyan-500' : 'bg-gray-200 group-hover:bg-gray-300'
                              }`}>
                                <Icon className={`w-5 h-5 ${
                                  tienePermisos ? 'text-white' : 'text-gray-500'
                                }`} />
                              </div>
                              <div className="flex-1 min-w-0 text-left">
                                <h5 className={`text-sm font-semibold truncate ${
                                  tienePermisos ? 'text-cyan-900' : 'text-gray-700'
                                }`}>
                                  {modulo.nombre}
                                </h5>
                                <p className="text-xs text-gray-500">
                                  {tienePermisos ? 'Acceso activo' : 'Sin acceso'}
                                </p>
                              </div>
                            </button>

                            {/* Acciones CRUD - Solo visible si tiene permisos */}
                            {tienePermisos && (
                              <div className="space-y-1.5 pt-2 border-t border-cyan-200">
                                <p className="text-[10px] font-semibold text-cyan-700 uppercase tracking-wide mb-1.5">
                                  Acciones permitidas
                                </p>
                                {(Object.entries(ACCIONES_CONFIG) as [Accion, typeof ACCIONES_CONFIG.leer][]).map(([accion, config]) => {
                                  const activo = tienePermiso(modulo.id, accion);
                                  const IconAccion = config.icon;

                                  return (
                                    <button
                                      key={accion}
                                      type="button"
                                      onClick={() => togglePermiso(modulo.id, accion)}
                                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs font-medium transition-all ${
                                        activo
                                          ? `${config.color} text-white shadow-sm`
                                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                      }`}
                                    >
                                      <IconAccion className="w-3.5 h-3.5" />
                                      <span className="flex-1 text-left">{config.label}</span>
                                      {activo && (
                                        <span className="text-[10px] opacity-70">✓</span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Resumen */}
              <div className="border-t border-gray-100 pt-4">
                <div className="p-3 rounded-lg border" style={{ backgroundColor: '#ecfeff', borderColor: '#06b6d4' }}>
                  <p className="text-xs" style={{ color: '#0e7490' }}>
                    <span className="font-semibold">Resumen:</span>{' '}
                    {permisos.length === 0
                      ? 'No se han asignado permisos'
                      : `${permisos.length} módulo${permisos.length !== 1 ? 's' : ''} con acceso`}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-100 p-4 sm:p-6 bg-gray-50 flex-shrink-0">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 bg-white hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 text-white rounded-xl transition-all text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ backgroundColor: '#06b6d4' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0891b2'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#06b6d4'}
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {role ? 'Guardar' : 'Crear'}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>

      {/* Modal de confirmación de credenciales */}
      <ConfirmAdminCredentials
        open={showConfirmCredentials}
        onClose={() => {
          setShowConfirmCredentials(false);
          setPendingPermissionChange(null);
        }}
        onConfirm={handleConfirmCredentials}
        title="Permiso administrativo"
        description="Estás intentando habilitar un permiso en un módulo administrativo. Por seguridad, confirma tus credenciales."
      />
    </>
  );
}