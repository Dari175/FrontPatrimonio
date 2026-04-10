import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  Shield,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  UserCheck,
  UserX,
  Tag,
  X,
  Check,
  AlertTriangle,
  Loader2,
  Eye,
  EyeOff,
  BadgeCheck,
  BadgeX,
  LayoutGrid,
  CheckSquare,
  Square,
  Upload,
  Database,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { auth, User, Role } from '../services/auth';
import { usePermissions } from '../hooks/usePermissions';
import { contarModulosInventario } from '../utils/permissions';
import ImageUploader from '../components/ImageUploader';
import { RoleModal } from '../components/RoleModal';
import { 
  generateSecurePassword, 
  generateTemporaryPassword, 
  validatePassword, 
  copyToClipboard 
} from '../utils/passwordGenerator';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Tab = 'usuarios' | 'roles' | 'imagenes' | 'importar';

// ─── Colores por rol ──────────────────────────────────────────────────────────

function roleBadge(roleName: string) {
  switch (roleName) {
    case 'DIRECTOR':
      return 'bg-purple-100 text-purple-700 border-purple-200';
    case 'COORDINADOR':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'AUXILIAR_ADMINISTRATIVO':
      return 'bg-green-100 text-green-700 border-green-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

function roleLabel(roleName: string) {
  switch (roleName) {
    case 'DIRECTOR':
      return 'Director';
    case 'COORDINADOR':
      return 'Coordinador';
    case 'AUXILIAR_ADMINISTRATIVO':
      return 'Auxiliar Admin.';
    default:
      return roleName;
  }
}

// ─── Modal de confirmación ────────────────────────────────────────────────────

function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  variant = 'danger',
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'warning' | 'success';
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}) {
  if (!open) return null;
  const colors = {
    danger: 'bg-red-600 hover:bg-red-700',
    warning: 'bg-amber-500 hover:bg-amber-600',
    success: 'bg-cyan-600 hover:bg-cyan-700',
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
      >
        <div className="flex items-start gap-4 mb-4">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500 mt-1">{description}</p>
          </div>
        </div>
        {children}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onCancel}
            className="flex-1 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-2 text-white rounded-lg transition-colors text-sm font-medium ${colors[variant]}`}
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Modal de usuario ─────────────────────────────��───────────────────────────

function UserModal({
  open,
  user,
  roles,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: User | null;
  roles: Role[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [passwordValidation, setPasswordValidation] = useState<ReturnType<typeof validatePassword> | null>(null);

  useEffect(() => {
    if (open) {
      if (user) {
        setNombre(user.nombre);
        setApellidos(user.apellidos);
        setEmail(user.email);
        setPassword('');
        setSelectedRoles(user.roles.map((r) => r._id));
      } else {
        setNombre('');
        setApellidos('');
        setEmail('');
        setPassword('');
        setSelectedRoles([]);
        setPasswordValidation(null);
      }
    }
  }, [open, user]);

  // Validar contraseña en tiempo real
  useEffect(() => {
    if (password && !user) {
      setPasswordValidation(validatePassword(password));
    } else {
      setPasswordValidation(null);
    }
  }, [password, user]);

  const toggleRole = (id: string) => {
    setSelectedRoles((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  const handleGeneratePassword = () => {
    const newPassword = generateTemporaryPassword();
    setPassword(newPassword);
    setShowPwd(true);
    copyToClipboard(newPassword).then((success) => {
      if (success) {
        toast.success('Contraseña generada y copiada', {
          description: 'La contraseña temporal ha sido copiada al portapapeles',
        });
      } else {
        toast.success('Contraseña generada', {
          description: newPassword,
        });
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validar campos obligatorios
    if (!nombre.trim()) {
      toast.error('El nombre es requerido');
      return;
    }
    if (!apellidos.trim()) {
      toast.error('Los apellidos son requeridos');
      return;
    }
    if (!email.trim()) {
      toast.error('El email es requerido');
      return;
    }
    
    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error('Email inválido', {
        description: 'Ingresa un correo electrónico válido',
      });
      return;
    }
    
    // Validar contraseña para nuevos usuarios
    if (!user) {
      if (!password.trim()) {
        toast.error('La contraseña es requerida para nuevos usuarios');
        return;
      }
      
      const validation = validatePassword(password);
      if (!validation.isValid) {
        toast.error('Contraseña no válida', {
          description: validation.errors[0],
        });
        return;
      }
    }

    setSaving(true);
    try {
      let result;
      if (user) {
        result = await auth.updateUsuario(user._id, { nombre, apellidos, email });
      } else {
        result = await auth.createUsuario({
          nombre,
          apellidos,
          email,
          password,
          roles: selectedRoles.length ? selectedRoles : undefined,
        });
      }

      if (result.ok) {
        toast.success(user ? 'Usuario actualizado' : 'Usuario creado correctamente');
        onSaved();
        onClose();
      } else {
        toast.error(result.message || 'Error al guardar');
      }
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">
              {user ? 'Editar usuario' : 'Nuevo usuario'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                placeholder="Juan"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Apellidos <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                placeholder="García Martínez"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
              placeholder="usuario@patrimonio.gob"
              required
            />
          </div>

          {!user && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  Contraseña <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-cyan-700 bg-cyan-50 border border-cyan-200 rounded-lg hover:bg-cyan-100 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  Generar
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                  placeholder="Mínimo 8 caracteres"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              
              {/* Indicador de validación de contraseña */}
              {passwordValidation && password && (
                <div className={`p-2.5 rounded-lg text-xs ${
                  passwordValidation.isValid 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-red-50 border border-red-200'
                }`}>
                  {passwordValidation.isValid ? (
                    <div className="flex items-center gap-1.5 text-green-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="font-medium">Contraseña válida - Seguridad: {
                        passwordValidation.strength === 'strong' ? 'Alta' :
                        passwordValidation.strength === 'medium' ? 'Media' : 'Baja'
                      }</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-red-700 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Requisitos faltantes:</span>
                      </div>
                      <ul className="ml-5 space-y-0.5 text-red-600">
                        {passwordValidation.errors.map((error, idx) => (
                          <li key={idx}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              
              <p className="text-xs text-gray-500">
                La contraseña debe tener mínimo 8 caracteres, incluir mayúsculas, minúsculas y números
              </p>
            </div>
          )}

          {/* Roles (solo al crear) */}
          {!user && roles.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Roles asignados
              </label>
              <div className="flex flex-wrap gap-2">
                {roles
                  .filter((r) => r.activo)
                  .map((role) => {
                    const selected = selectedRoles.includes(role._id);
                    return (
                      <button
                        key={role._id}
                        type="button"
                        onClick={() => toggleRole(role._id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          selected
                            ? 'bg-cyan-500 text-white border-cyan-500'
                            : 'border-gray-200 text-gray-600 hover:border-cyan-300'
                        }`}
                      >
                        {selected && <Check className="inline w-3 h-3 mr-1" />}
                        {roleLabel(role.nombre)}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-all text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {user ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Modal de gestión de roles de usuario ─────────────────────────────────────

function ManageRolesModal({
  open,
  user,
  allRoles,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: User | null;
  allRoles: Role[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);

  if (!open || !user) return null;

  const userRoleIds = user.roles.map((r) => r._id);

  const toggleRole = async (role: Role) => {
    const hasRole = userRoleIds.includes(role._id);
    setSaving(true);
    try {
      const result = await auth.gestionarRolesUsuario(
        user._id,
        hasRole ? 'quitar' : 'agregar',
        [role._id]
      );
      if (result.ok) {
        toast.success(
          hasRole
            ? `Rol "${roleLabel(role.nombre)}" removido`
            : `Rol "${roleLabel(role.nombre)}" asignado`
        );
        onSaved();
      } else {
        toast.error(result.message || 'Error al gestionar rol');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Gestionar roles</h2>
            <p className="text-sm text-gray-500">
              {user.nombre} {user.apellidos}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {allRoles.map((role) => {
            const assigned = userRoleIds.includes(role._id);
            return (
              <div
                key={role._id}
                className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                  assigned ? 'border-cyan-200 bg-cyan-50' : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${roleBadge(role.nombre)}`}
                  >
                    {roleLabel(role.nombre)}
                  </span>
                  {role.descripcion && (
                    <p className="text-xs text-gray-500 mt-1">{role.descripcion}</p>
                  )}
                  {!role.activo && (
                    <p className="text-xs text-red-500 mt-1">Rol inactivo</p>
                  )}
                </div>
                <button
                  onClick={() => toggleRole(role)}
                  disabled={saving || !role.activo}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50 ${
                    assigned
                      ? 'bg-red-100 text-red-600 hover:bg-red-200'
                      : 'bg-cyan-100 text-cyan-600 hover:bg-cyan-200'
                  }`}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : assigned ? (
                    <X className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            Cerrar
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Modal de rol: ahora importado desde /src/app/components/RoleModal.tsx ───

// ─── Sección: Usuarios ────────────────────────────────────────────────────────
// NOTA: Los permisos ahora se gestionan 100% desde el backend mediante ROLES.
// InventoryPermissionsModal ha sido eliminado. Use la pestaña "Roles" para configurar permisos.

function TabUsuarios({ allRoles }: { allRoles: Role[] }) {
  const perms = usePermissions();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState<'ALTA' | 'BAJA' | ''>('');

  // Modals
  const [userModal, setUserModal] = useState<{ open: boolean; user: User | null }>({
    open: false,
    user: null,
  });
  const [rolesModal, setRolesModal] = useState<{ open: boolean; user: User | null }>({
    open: false,
    user: null,
  });
  const [statusModal, setStatusModal] = useState<{
    open: boolean;
    user: User | null;
    action: 'ALTA' | 'BAJA';
  }>({ open: false, user: null, action: 'BAJA' });
  const [statusMotivo, setStatusMotivo] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await auth.getUsuarios(
        filterEstado ? { estado: filterEstado } : undefined
      );
      
      if (result.ok && result.usuarios) {
        setUsers(result.usuarios);
      } else {
        // Mostrar error si la petición falla
        toast.error('Error al cargar usuarios', {
          description: result.message || 'No se pudieron obtener los usuarios del servidor',
        });
        console.error('Error al cargar usuarios:', result);
      }
    } catch (error) {
      toast.error('Error de conexión', {
        description: 'No se pudo conectar con el servidor',
      });
      console.error('Error al cargar usuarios:', error);
    } finally {
      setLoading(false);
    }
  }, [filterEstado]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = users.filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      u.nombre.toLowerCase().includes(q) ||
      u.apellidos.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  const handleStatusConfirm = async () => {
    if (!statusModal.user) return;
    if (!statusMotivo.trim()) {
      toast.error('El motivo es requerido');
      return;
    }
    setProcessingId(statusModal.user._id);
    const result = await auth.cambiarEstadoUsuario(
      statusModal.user._id,
      statusModal.action,
      statusMotivo
    );
    setProcessingId(null);
    setStatusModal({ open: false, user: null, action: 'BAJA' });
    setStatusMotivo('');
    if (result.ok) {
      toast.success(
        statusModal.action === 'ALTA'
          ? 'Usuario reactivado correctamente'
          : 'Usuario dado de baja correctamente'
      );
      load();
    } else {
      toast.error(result.message || 'Error al cambiar estado');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-cyan-500 text-sm bg-white"
            placeholder="Buscar por nombre o email..."
          />
        </div>
        <select
          value={filterEstado}
          onChange={(e) => setFilterEstado(e.target.value as any)}
          className="px-3 py-2.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-cyan-500 text-sm bg-white text-gray-700"
        >
          <option value="">Todos los estados</option>
          <option value="ALTA">ALTA</option>
          <option value="BAJA">BAJA</option>
        </select>
        <button
          onClick={load}
          className="px-3 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-gray-500" />
        </button>
        {perms.canCreateUser && (
          <button
            onClick={() => setUserModal({ open: true, user: null })}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-all text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Nuevo usuario
          </button>
        )}
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-cyan-500 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No se encontraron usuarios</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Usuario
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Roles
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Inventarios
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((u) => {
                  const moduleCount = contarModulosInventario(u);
                  const allModules = moduleCount === 7;
                  const isDir = u.roles.some((r) => r.nombre === 'DIRECTOR');
                  return (
                    <motion.tr
                      key={u._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`hover:bg-gray-50/50 transition-colors ${
                        u.estado === 'BAJA' ? 'opacity-60' : ''
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                            {u.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {u.nombre} {u.apellidos}
                            </p>
                            <p className="text-xs text-gray-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.length === 0 ? (
                            <span className="text-xs text-gray-400 italic">Sin roles</span>
                          ) : (
                            u.roles.map((r) => (
                              <span
                                key={r._id}
                                className={`text-xs px-2 py-0.5 rounded-full font-medium border ${roleBadge(r.nombre)}`}
                              >
                                {roleLabel(r.nombre)}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      {/* Columna Inventarios */}
                      <td className="px-6 py-4">
                        {isDir ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-100 text-purple-700">
                            <BadgeCheck className="w-3 h-3" />
                            Acceso Total
                          </span>
                        ) : allModules ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-green-100 text-green-700">
                            <CheckSquare className="w-3 h-3" />
                            Todos
                          </span>
                        ) : moduleCount > 0 ? (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-700"
                            title="Permisos gestionados desde Roles"
                          >
                            <CheckSquare className="w-3 h-3" />
                            Asignado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                            Sin acceso
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                            u.estado === 'ALTA'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.estado === 'ALTA' ? 'bg-green-500' : 'bg-red-500'
                            }`}
                          />
                          {u.estado}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {perms.isAdmin && (
                            <span
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-100 text-gray-400 cursor-not-allowed"
                              title="Los permisos se gestionan en la pestaña Roles"
                            >
                              <Shield className="w-3.5 h-3.5" />
                            </span>
                          )}
                          {perms.canManageUserRoles && (
                            <button
                              onClick={() => setRolesModal({ open: true, user: u })}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 transition-colors"
                              title="Gestionar roles"
                            >
                              <Tag className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canEditUser && (
                            <button
                              onClick={() => setUserModal({ open: true, user: u })}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                              title="Editar usuario"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canChangeUserStatus && (
                            <button
                              onClick={() =>
                                setStatusModal({
                                  open: true,
                                  user: u,
                                  action: u.estado === 'ALTA' ? 'BAJA' : 'ALTA',
                                })
                              }
                              disabled={processingId === u._id}
                              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${
                                u.estado === 'ALTA'
                                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                                  : 'bg-green-50 text-green-600 hover:bg-green-100'
                              }`}
                              title={u.estado === 'ALTA' ? 'Dar de baja' : 'Reactivar'}
                            >
                              {processingId === u._id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : u.estado === 'ALTA' ? (
                                <UserX className="w-3.5 h-3.5" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modales */}
      <UserModal
        open={userModal.open}
        user={userModal.user}
        roles={allRoles}
        onClose={() => setUserModal({ open: false, user: null })}
        onSaved={load}
      />

      <ManageRolesModal
        open={rolesModal.open}
        user={rolesModal.user}
        allRoles={allRoles}
        onClose={() => setRolesModal({ open: false, user: null })}
        onSaved={() => {
          load();
          setRolesModal({ open: false, user: null });
        }}
      />

      {/* InventoryPermissionsModal: DESHABILITADO - Los permisos se gestionan en Roles */}

      <ConfirmModal
        open={statusModal.open}
        title={
          statusModal.action === 'BAJA'
            ? 'Dar de baja usuario'
            : 'Reactivar usuario'
        }
        description={`¿Confirmas ${statusModal.action === 'BAJA' ? 'dar de baja a' : 'reactivar a'} ${statusModal.user?.nombre} ${statusModal.user?.apellidos}?`}
        confirmLabel={statusModal.action === 'BAJA' ? 'Dar de baja' : 'Reactivar'}
        variant={statusModal.action === 'BAJA' ? 'danger' : 'success'}
        onConfirm={handleStatusConfirm}
        onCancel={() => {
          setStatusModal({ open: false, user: null, action: 'BAJA' });
          setStatusMotivo('');
        }}
      >
        <div className="mt-3">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Motivo <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={statusMotivo}
            onChange={(e) => setStatusMotivo(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-cyan-500"
            placeholder="Ej. Término de contrato, Reincorporación..."
            autoFocus
          />
        </div>
      </ConfirmModal>
    </div>
  );
}

// ─── Sección: Roles ───────────────────────────────────────────────────────────

function TabRoles() {
  const perms = usePermissions();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleModal, setRoleModal] = useState<{ open: boolean; role: Role | null }>({
    open: false,
    role: null,
  });
  const [toggleModal, setToggleModal] = useState<{
    open: boolean;
    role: Role | null;
  }>({ open: false, role: null });
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await auth.getRoles();
      
      if (result.ok && result.roles) {
        setRoles(result.roles);
      } else {
        console.error('❌ [TabRoles] Respuesta NO exitosa');
        console.error('❌ [TabRoles] result.ok:', result.ok);
        console.error('❌ [TabRoles] result.roles existe?:', !!result.roles);
        console.error('❌ [TabRoles] result.message:', result.message);
        console.error('❌ [TabRoles] result.mensaje:', (result as any).mensaje);
        console.error('❌ [TabRoles] Objeto completo:', result);
        const errorMsg = (result as any).mensaje || result.message || 'Error al cargar roles - respuesta inesperada del servidor';
        toast.error(errorMsg);
        setRoles([]);
      }
    } catch (error) {
      console.error('❌ [TabRoles] Error catch:', error);
      console.error('❌ [TabRoles] Error tipo:', error instanceof Error ? error.message : typeof error);
      toast.error('Error inesperado al cargar roles');
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async () => {
    if (!toggleModal.role) return;
    setProcessing(true);
    const result = await auth.toggleRolEstado(
      toggleModal.role._id,
      !toggleModal.role.activo
    );
    setProcessing(false);
    setToggleModal({ open: false, role: null });
    if (result.ok) {
      toast.success(
        toggleModal.role.activo ? 'Rol desactivado' : 'Rol activado correctamente'
      );
      load();
    } else {
      toast.error(result.message || 'Error al cambiar estado del rol');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="px-3 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-gray-500" />
          </button>
          <span className="text-sm text-gray-500">{roles.length} roles registrados</span>
        </div>
        {perms.canCreateRole && (
          <button
            onClick={() => setRoleModal({ open: true, role: null })}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Nuevo rol
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-4">
          {roles.map((role) => (
            <motion.div
              key={role._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-2xl border p-5 flex items-center justify-between transition-all ${
                role.activo ? 'border-gray-200' : 'border-gray-100 opacity-60'
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    role.activo ? 'bg-purple-100' : 'bg-gray-100'
                  }`}
                >
                  <Shield
                    className={`w-5 h-5 ${role.activo ? 'text-purple-600' : 'text-gray-400'}`}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border font-mono ${roleBadge(role.nombre)}`}
                    >
                      {role.nombre}
                    </span>
                    {role.activo ? (
                      <span className="text-xs text-green-600 flex items-center gap-1">
                        <BadgeCheck className="w-3.5 h-3.5" /> Activo
                      </span>
                    ) : (
                      <span className="text-xs text-red-500 flex items-center gap-1">
                        <BadgeX className="w-3.5 h-3.5" /> Inactivo
                      </span>
                    )}
                  </div>
                  {role.descripcion && (
                    <p className="text-sm text-gray-500 mt-1">{role.descripcion}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {perms.canEditRole && (
                  <button
                    onClick={() => setRoleModal({ open: true, role })}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                    title="Editar descripción"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {perms.canToggleRole && (
                  <button
                    onClick={() => setToggleModal({ open: true, role })}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${
                      role.activo
                        ? 'bg-red-50 text-red-600 hover:bg-red-100'
                        : 'bg-green-50 text-green-600 hover:bg-green-100'
                    }`}
                    title={role.activo ? 'Desactivar rol' : 'Activar rol'}
                  >
                    {role.activo ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <RoleModal
        open={roleModal.open}
        role={roleModal.role}
        onClose={() => setRoleModal({ open: false, role: null })}
        onSaved={load}
      />

      <ConfirmModal
        open={toggleModal.open}
        title={toggleModal.role?.activo ? 'Desactivar rol' : 'Activar rol'}
        description={`¿Confirmas ${toggleModal.role?.activo ? 'desactivar' : 'activar'} el rol "${toggleModal.role?.nombre}"? ${
          toggleModal.role?.activo
            ? 'No se puede desactivar si hay usuarios activos con este rol.'
            : ''
        }`}
        confirmLabel={toggleModal.role?.activo ? 'Desactivar' : 'Activar'}
        variant={toggleModal.role?.activo ? 'danger' : 'success'}
        onConfirm={handleToggle}
        onCancel={() => setToggleModal({ open: false, role: null })}
      />
    </div>
  );
}

// ─── Sección: Imágenes ────────────────────────────────────────────────────────

function TabImagenes() {
  const perms = usePermissions();

  if (!perms.canUploadImages) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Upload className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Acceso restringido</p>
          <p className="text-sm text-gray-400 mt-1">
            No tienes permisos para subir imágenes
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subir Imágenes</h1>
        <p className="text-gray-500 mt-1">
          Carga imágenes para el sistema
        </p>
      </div>

      {/* Contenido */}
      <ImageUploader />
    </div>
  );
}

// ─── Sección: Importar BD ─────────────────────────────────────────────────────

interface ImportResult {
  mensaje: string;
  detalle: {
    catalogo?: { insertados: number };
    balistico?: { insertados: number };
    inmuebles?: { insertados: number };
    muebles?: { insertados: number };
    computo?: { insertados: number };
    vehicular?: { insertados: number };
    control?: { insertados: number };
  };
}

function TabImportar() {
  const perms = usePermissions();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Validar que sea un archivo Excel
      const validTypes = [
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.oasis.opendocument.spreadsheet',
      ];
      
      if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(xlsx|xls|ods)$/i)) {
        toast.error('Por favor selecciona un archivo Excel válido (.xlsx, .xls, .ods)');
        return;
      }

      setFile(selectedFile);
      setResult(null);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Por favor selecciona un archivo');
      return;
    }

    setUploading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Crear un AbortController con timeout de 10 minutos para importaciones grandes
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 600000); // 10 minutos

      const response = await fetch('https://nonevaporating-soon-arhythmical.ngrok-free.dev/importador/auto', {
        method: 'POST',
        body: formData,
        headers: {
          'ngrok-skip-browser-warning': 'true',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `Error ${response.status}: ${response.statusText}`);
      }

      const data: ImportResult = await response.json();
      setResult(data);
      toast.success('Importación completada exitosamente');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        const errorMessage = 'La importación está tomando más tiempo del esperado. El proceso continúa en el servidor.';
        setError(errorMessage);
        toast.error(errorMessage);
      } else {
        const errorMessage = err instanceof Error ? err.message : 'Error al importar datos';
        setError(errorMessage);
        toast.error(errorMessage);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setError(null);
  };

  if (!perms.canViewAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Database className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Acceso restringido</p>
          <p className="text-sm text-gray-400 mt-1">
            No tienes permisos para importar datos
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Importar Base de Datos</h1>
        <p className="text-gray-500 mt-1">
          Carga un archivo Excel para importar datos masivos al sistema
        </p>
      </div>

      {/* Card principal */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Zona de carga */}
        <div className="p-8">
          <div className="flex flex-col items-center">
            {!file ? (
              <>
                <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-500/30">
                  <FileSpreadsheet className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Selecciona un archivo Excel
                </h3>
                <p className="text-sm text-gray-500 mb-6 text-center max-w-md">
                  Sube un archivo .xlsx, .xls o .ods con los datos a importar.
                  El sistema procesará automáticamente todos los módulos.
                </p>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept=".xlsx,.xls,.ods,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.oasis.opendocument.spreadsheet"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl font-medium hover:from-cyan-600 hover:to-cyan-700 transition-all shadow-sm flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Seleccionar archivo
                  </div>
                </label>
              </>
            ) : (
              <>
                <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-green-500/30">
                  <FileSpreadsheet className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Archivo seleccionado
                </h3>
                <p className="text-sm text-gray-600 mb-6 font-medium">
                  {file.name}
                </p>
                <p className="text-xs text-gray-400 mb-6">
                  Tamaño: {(file.size / 1024).toFixed(2)} KB
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleReset}
                    disabled={uploading}
                    className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl font-medium hover:from-cyan-600 hover:to-cyan-700 transition-all shadow-sm disabled:opacity-50 flex items-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Importando...
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4" />
                        Iniciar importación
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Resultados */}
        {result && (
          <div className="border-t border-gray-200 bg-gradient-to-br from-green-50 to-emerald-50 p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900">{result.mensaje}</h4>
                <p className="text-sm text-gray-600 mt-1">
                  La importación se completó exitosamente
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
              {result.detalle?.catalogo && result.detalle.catalogo.insertados > 0 && (
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-gray-500 font-medium uppercase">Catálogo</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {result.detalle.catalogo.insertados}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">registros</p>
                </div>
              )}
              {result.detalle?.balistico && result.detalle.balistico.insertados > 0 && (
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-gray-500 font-medium uppercase">Balístico</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {result.detalle.balistico.insertados}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">registros</p>
                </div>
              )}
              {result.detalle?.inmuebles && result.detalle.inmuebles.insertados > 0 && (
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-gray-500 font-medium uppercase">Inmuebles</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {result.detalle.inmuebles.insertados}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">registros</p>
                </div>
              )}
              {result.detalle?.muebles && result.detalle.muebles.insertados > 0 && (
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-gray-500 font-medium uppercase">Muebles</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {result.detalle.muebles.insertados}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">registros</p>
                </div>
              )}
              {result.detalle?.computo && result.detalle.computo.insertados > 0 && (
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-gray-500 font-medium uppercase">Cómputo</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {result.detalle.computo.insertados}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">registros</p>
                </div>
              )}
              {result.detalle?.vehicular && result.detalle.vehicular.insertados > 0 && (
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-gray-500 font-medium uppercase">Vehicular</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {result.detalle.vehicular.insertados}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">registros</p>
                </div>
              )}
              {result.detalle?.control && result.detalle.control.insertados > 0 && (
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-gray-500 font-medium uppercase">Control</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {result.detalle.control.insertados}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">registros</p>
                </div>
              )}
            </div>

            <button
              onClick={handleReset}
              className="mt-6 w-full py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
            >
              Realizar otra importación
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="border-t border-gray-200 bg-red-50 p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-semibold text-red-900">Error en la importación</h4>
                <p className="text-sm text-red-700 mt-1">{error}</p>
                <button
                  onClick={handleReset}
                  className="mt-4 px-4 py-2 bg-white border border-red-300 text-red-700 rounded-lg font-medium hover:bg-red-50 transition-colors text-sm"
                >
                  Intentar nuevamente
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Información adicional */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex gap-3">
          <AlertTriangle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-2">Consideraciones importantes:</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>El archivo Excel debe tener el formato correcto según la plantilla del sistema</li>
              <li>La importación procesará todos los módulos automáticamente</li>
              <li>Se recomienda hacer un respaldo antes de importar datos masivos</li>
              <li>El proceso puede tardar varios minutos dependiendo del tamaño del archivo</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function AdminPanel() {
  const perms = usePermissions();
  const [allRoles, setAllRoles] = useState<Role[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('usuarios');

  useEffect(() => {
    auth.getRoles().then((r) => {
      if (r.ok && r.roles) setAllRoles(r.roles);
    });
  }, []);

  // Actualizar tab activa si el usuario no tiene permisos para verla
  useEffect(() => {
    const hasPermissionForActiveTab = 
      (activeTab === 'usuarios' && perms.canViewUsers) ||
      (activeTab === 'roles' && perms.canViewRoles) ||
      (activeTab === 'imagenes' && perms.canViewImages) ||
      (activeTab === 'importar' && perms.canViewImportador);
    
    if (!hasPermissionForActiveTab) {
      // Seleccionar la primera tab disponible
      if (perms.canViewUsers) {
        setActiveTab('usuarios');
      } else if (perms.canViewRoles) {
        setActiveTab('roles');
      } else if (perms.canViewImages) {
        setActiveTab('imagenes');
      } else if (perms.canViewImportador) {
        setActiveTab('importar');
      }
    }
  }, [perms.canViewUsers, perms.canViewRoles, perms.canViewImages, perms.canViewImportador, activeTab]);

  if (!perms.canViewAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Acceso restringido</p>
          <p className="text-sm text-gray-400 mt-1">
            No tienes permisos para ver esta sección
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Panel de Administración</h1>
        <p className="text-gray-500 mt-1">
          Gestión de usuarios, roles y permisos del sistema
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit">
        {perms.canViewUsers && (
          <button
            onClick={() => setActiveTab('usuarios')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'usuarios'
                ? 'bg-white text-cyan-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Users className="w-4 h-4" />
            Usuarios
          </button>
        )}
        {perms.canViewRoles && (
          <button
            onClick={() => setActiveTab('roles')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'roles'
                ? 'bg-white text-purple-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Shield className="w-4 h-4" />
            Roles
          </button>
        )}
        {perms.canViewImages && (
          <button
            onClick={() => setActiveTab('imagenes')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'imagenes'
                ? 'bg-white text-green-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Upload className="w-4 h-4" />
            Imágenes
          </button>
        )}
        {perms.canViewImportador && (
          <button
            onClick={() => setActiveTab('importar')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'importar'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Database className="w-4 h-4" />
            Importar BD
          </button>
        )}
      </div>

      {/* Contenido */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'usuarios' && perms.canViewUsers && <TabUsuarios allRoles={allRoles} />}
          {activeTab === 'roles' && perms.canViewRoles && <TabRoles />}
          {activeTab === 'imagenes' && perms.canViewImages && <TabImagenes />}
          {activeTab === 'importar' && perms.canViewImportador && <TabImportar />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}