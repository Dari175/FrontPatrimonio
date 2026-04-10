import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
  useRef,
} from 'react';
import {
  auth,
  User,
  canWrite,
  canDelete,
  canAccessAdmin,
  isDirector,
  isCoordinador,
  isAdmin,
  getRoleNames,
} from '../services/auth';
import { PrivacyNoticeModal } from '../components/PrivacyNoticeModal';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import { toast } from 'sonner';

// Tiempo de inactividad en milisegundos (5 minutos)
const INACTIVITY_TIMEOUT = 5 * 60 * 1000;

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  canWrite: boolean;
  canDelete: boolean;
  canAccessAdmin: boolean;
  isDirector: boolean;
  isCoordinador: boolean;
  isAdmin: boolean;
  needsPrivacyAcceptance: boolean;
  needsPasswordChange: boolean; // ← Nueva bandera para bloquear acceso hasta cambiar contraseña
  userRoles: string[];
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  setCurrentUser: (user: User) => void;   // ← nuevo: actualiza estado tras login
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Valores por defecto seguros — usados cuando el contexto no está disponible
// (p.ej. previsualización aislada de componentes en Figma)
const defaultAuthValue: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  canWrite: false,
  canDelete: false,
  canAccessAdmin: false,
  isDirector: false,
  isCoordinador: false,
  isAdmin: false,
  needsPrivacyAcceptance: false,
  needsPasswordChange: false, // ← Inicializado a false
  userRoles: [],
  refreshUser: async () => {},
  logout: async () => {},
  setCurrentUser: () => {},
};

export function AuthProvider({ children }: { children: ReactNode }) {
  // Leer caché sincrónicamente para el estado inicial (evita flash de "sin usuario")
  const [user, setUser] = useState<User | null>(() => auth.getUser());
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const hasCached = !!auth.getUser();
    const hasToken = !!auth.getRefreshToken();
    // Solo mostrar loading si hay token pero NO hay datos cacheados
    return !hasCached && hasToken;
  });
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  
  // Referencias para el sistema de inactividad
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // ── Acciones (definidas antes para ser usadas en useEffects) ──────────────
  const refreshUser = useCallback(async () => {
    try {
      const status = await auth.validateSession();
      if (status === 'authenticated') {
        const fresh = auth.getUser();
        if (fresh) {
          setUser((prev) => {
            if (!prev) return fresh;
            if (JSON.stringify(prev) === JSON.stringify(fresh)) return prev;
            return fresh;
          });
        }
      } else if (status === 'unauthenticated') {
        setUser(null);
      }
      // Si status === 'network_error', mantenemos el usuario cacheado
    } catch (error) {
      // Error crítico - pero no trunquemos la app, solo mostramos toast
      console.error('Error al refrescar usuario:', error);
      toast.error('Error de conexión', {
        description: 'No se pudo verificar la sesión. Usando datos en caché.',
      });
    }
  }, []);

  const handleLogout = useCallback(async () => {
    await auth.logout();
    setUser(null);
  }, []);

  // ── Actualización directa del usuario (post-login) ─────────────────────────
  const setCurrentUser = useCallback((u: User) => {
    setUser(u);
    setIsLoading(false);
  }, []);

  // ── Sistema de Logout Automático por Inactividad ──────────────────────────
  useEffect(() => {
    // Solo activar si hay un usuario autenticado
    if (!user) {
      // Limpiar timer si el usuario hace logout
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
      return;
    }

    // Función para resetear el timer de inactividad
    const resetInactivityTimer = () => {
      lastActivityRef.current = Date.now();

      // Limpiar el timer anterior
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }

      // Crear nuevo timer
      inactivityTimerRef.current = setTimeout(() => {
        toast.error('Sesión cerrada por inactividad', {
          description: 'Tu sesión se cerró después de 5 minutos de inactividad',
        });
        handleLogout();
      }, INACTIVITY_TIMEOUT);
    };

    // Eventos que indican actividad del usuario
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ];

    // Agregar listeners para detectar actividad
    events.forEach((event) => {
      document.addEventListener(event, resetInactivityTimer, true);
    });

    // Iniciar el timer
    resetInactivityTimer();

    // Cleanup
    return () => {
      // Remover listeners
      events.forEach((event) => {
        document.removeEventListener(event, resetInactivityTimer, true);
      });

      // Limpiar timer
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [user, handleLogout]); // ← Agregamos handleLogout a las dependencias

  // ── Inicialización: se ejecuta exactamente una vez al montar ───────────────
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        const refreshToken = auth.getRefreshToken();

        if (!refreshToken) {
          if (!cancelled) {
            setUser(null);
            setIsLoading(false);
          }
          return;
        }

        const cached = auth.getUser();

        if (cached) {
          // Datos disponibles → ya están en el estado inicial (sin re-render extra)
          // Solo actualizamos si por alguna razón el estado no los tiene aún
          if (!cancelled) setIsLoading(false);

          // Validación silenciosa en segundo plano
          const status = await auth.validateSession();
          if (cancelled) return;

          if (status === 'authenticated') {
            const fresh = auth.getUser();
            // Solo actualizar si el usuario realmente cambió (evitar re-renders con mismos datos)
            if (fresh && fresh._id) {
              setUser((prev) => {
                if (!prev) return fresh;
                // Comparar por contenido serializado para evitar re-renders innecesarios
                if (JSON.stringify(prev) === JSON.stringify(fresh)) return prev;
                return fresh;
              });
            }
          } else if (status === 'unauthenticated') {
            // El servidor confirmó que los tokens son inválidos
            setUser(null);
          }
          // 'network_error' → conservar usuario cacheado, sin logout
        } else {
          // Sin caché → necesitamos fetching (muestra spinner)
          if (!cancelled) setIsLoading(true);

          const status = await auth.validateSession();
          if (cancelled) return;

          if (status === 'authenticated') {
            const fresh = auth.getUser();
            if (fresh && fresh._id) {
              setUser((prev) => {
                if (!prev) return fresh;
                if (JSON.stringify(prev) === JSON.stringify(fresh)) return prev;
                return fresh;
              });
            }
          } else {
            setUser(null);
          }
          setIsLoading(false);
        }
      } catch (error) {
        // Error crítico en inicialización - pero no trunquemos la app
        console.error('Error en inicialización de auth:', error);
        if (!cancelled) {
          setIsLoading(false);
          // Mantener usuario cacheado si existe
          const cachedUser = auth.getUser();
          if (cachedUser) {
            setUser(cachedUser);
            toast.warning('Usando sesión en caché', {
              description: 'No se pudo verificar la sesión con el servidor.',
            });
          } else {
            setUser(null);
          }
        }
      }
    };

    init();

    // Escuchar expiración de sesión desde api.ts (fallo de refresh 401)
    const onSessionExpired = () => {
      if (!cancelled) setUser(null);
    };
    window.addEventListener('auth:session-expired', onSessionExpired);

    return () => {
      cancelled = true;
      window.removeEventListener('auth:session-expired', onSessionExpired);
    };
  }, []); // ← deps vacíos: solo se ejecuta al montar, nunca en re-renders

  // ── Verificar si necesita aceptar aviso de privacidad ──────────────────────
  useEffect(() => {
    // Solo verificar si hay usuario y no está cargando
    if (!user || isLoading) {
      setShowPrivacyNotice(false);
      return;
    }

    // Si avisoPrivacidadAceptado es explícitamente false, mostrar el modal
    // (sin importar el rol - incluso administradores deben aceptarlo)
    if (user.avisoPrivacidadAceptado === false) {
      setShowPrivacyNotice(true);
      return;
    }

    // En cualquier otro caso (true o undefined), no mostrar el modal
    setShowPrivacyNotice(false);
  }, [user, isLoading]);

  // ── Verificar si necesita cambiar contraseña (primer inicio de sesión) ─────
  useEffect(() => {
    // Solo verificar si hay usuario, no está cargando, y no está mostrando aviso de privacidad
    if (!user || isLoading || showPrivacyNotice) {
      setShowPasswordChange(false);
      return;
    }

    // Si requiereCambioPassword es true, mostrar el modal
    // (sin importar el rol - incluso administradores deben cambiar contraseña si es requerido)
    if (user.requiereCambioPassword === true) {
      setShowPasswordChange(true);
      return;
    }

    // En cualquier otro caso, no mostrar el modal
    setShowPasswordChange(false);
  }, [user, isLoading, showPrivacyNotice]);

  // ── Handlers del modal de privacidad ──────────────────────────────────────
  const handlePrivacyAccept = useCallback(async () => {
    // NO llamar a refreshUser() porque el backend puede devolver datos desactualizados
    // En su lugar, actualizar el estado local directamente usando función
    setUser(prevUser => {
      if (!prevUser) return prevUser;
      const updatedUser = { ...prevUser, avisoPrivacidadAceptado: true };
      // También actualizar localStorage para persistir el cambio
      localStorage.setItem('user', JSON.stringify(updatedUser));
      return updatedUser;
    });
    setShowPrivacyNotice(false);
  }, []); // Sin dependencias - usa función de actualización

  const handlePrivacyReject = useCallback(async () => {
    // Cerrar sesión si rechaza el aviso
    await handleLogout();
    setShowPrivacyNotice(false);
  }, [handleLogout]);

  // ── Handler del modal de cambio de contraseña ──────────────────────────────
  const handlePasswordChangeSuccess = useCallback(async () => {
    // Refrescar usuario para obtener datos actualizados desde el servidor
    await refreshUser();
    setShowPasswordChange(false);
  }, [refreshUser]);

  // ── Roles memoizados para no crear un nuevo array en cada render ───────────
  const userRoles = useMemo(() => getRoleNames(user), [user]);

  // ── Valor del contexto memoizado ──────────────────────────────────────────
  // IMPORTANTE: Incluir showPrivacyNotice y showPasswordChange en las dependencias
  // para que el contexto se actualice cuando cambien, pero el MainLayout debe
  // evitar navegaciones recursivas usando hasNavigatedRef
  const value = useMemo<AuthContextValue>(() => {
    const authenticated = !!user;
    
    return {
      user,
      isLoading,
      isAuthenticated: authenticated,
      canWrite: canWrite(user),
      canDelete: canDelete(user),
      canAccessAdmin: canAccessAdmin(user),
      isDirector: isDirector(user),
      isCoordinador: isCoordinador(user),
      isAdmin: isAdmin(user),
      needsPrivacyAcceptance: showPrivacyNotice,
      needsPasswordChange: showPasswordChange,
      userRoles,
      refreshUser,
      logout: handleLogout,
      setCurrentUser,
    };
  }, [user, isLoading, showPrivacyNotice, showPasswordChange, userRoles, refreshUser, handleLogout, setCurrentUser]); // ← Removidos showPrivacyNotice y showPasswordChange de aquí

  return (
    <AuthContext.Provider value={value}>
      {children}
      
      {/* Modal de aviso de privacidad */}
      {showPrivacyNotice && user && (
        <PrivacyNoticeModal
          userName={`${user.nombre} ${user.apellidos}`}
          onAccept={handlePrivacyAccept}
          onReject={handlePrivacyReject}
        />
      )}

      {/* Modal de cambio de contraseña */}
      {showPasswordChange && user && (
        <ChangePasswordModal
          userName={`${user.nombre} ${user.apellidos}`}
          onSuccess={handlePasswordChangeSuccess}
        />
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  // En lugar de lanzar error, devolver defaults seguros cuando se usa fuera
  // del proveedor (previsualización aislada en Figma, tests, etc.)
  if (!ctx) {
    return defaultAuthValue;
  }
  return ctx;
}