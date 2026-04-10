// ─── Auth Microservice ────────────────────────────────────────────────────────
// Conectado a: https://patrimonio-gateway.onrender.com
// ─────────────────────────────────────────────────────────────────────────────

const AUTH_BASE_URL = 'https://patrimonio-gateway.onrender.com';

// Headers base
const BASE_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'Accept': 'application/json',
};

function buildUrl(path: string): string {
  return `${AUTH_BASE_URL}${path}`;
}

// ─── Interfaces ─────────────────────────────────────────────────────────────

export interface Role {
  _id: string;
  nombre: string; // MAYÚSCULAS: DIRECTOR | COORDINADOR | AUXILIAR_ADMINISTRATIVO | ADMIN
  descripcion?: string;
  activo: boolean;
  nivel?: number; // Nivel del rol (1 = ADMIN, 2 = DIRECTOR, etc.)
}

export interface User {
  _id: string;
  nombre: string;
  apellidos: string;
  email: string;
  nivel?: number; // Nivel del usuario (1 = Admin, 2 = Director, etc.)
  roles: Role[]; // Array de roles (pueden estar poblados o ser IDs)
  estado: 'ALTA' | 'BAJA';
  avisoPrivacidadAceptado?: boolean; // Si el usuario aceptó el aviso de privacidad
  fechaAceptacionAviso?: string; // Fecha de aceptación del aviso
  requiereCambioPassword?: boolean; // Si el usuario debe cambiar su contraseña en el primer inicio de sesión
  
  // Permisos calculados desde backend (a partir de roles del usuario)
  permisos?: Array<{
    modulo: string;
    acciones: string[];
  }>;
  
  historialEstado?: Array<{
    estado: string;
    motivo: string;
    fecha: string;
  }>;
  creadoEn?: string;
  actualizadoEn?: string;
}

export interface LoginResponse {
  ok: boolean;
  accessToken?: string;
  refreshToken?: string;
  usuario?: User;
  message?: string;
  mensaje?: string; // El backend puede usar 'mensaje' en español
  error?: string;
}

export interface RefreshResponse {
  ok: boolean;
  accessToken?: string;
  refreshToken?: string;
  message?: string;
}

export interface MeResponse {
  ok: boolean;
  usuario?: User;
  message?: string;
}

// ─── Respuestas de gestión de usuarios ───────────────────────────────────────

export interface UsuariosListResponse {
  ok: boolean;
  usuarios?: User[];
  total?: number;
  pagina?: number;
  totalPaginas?: number;
  message?: string;
}

export interface UsuarioResponse {
  ok: boolean;
  usuario?: User;
  message?: string;
}

export interface RolesListResponse {
  ok: boolean;
  roles?: Role[];
  message?: string;
  mensaje?: string; // El backend puede usar mensaje en español
  detalles?: any[];
}

export interface RoleResponse {
  ok: boolean;
  rol?: Role;
  message?: string;
}

// ─── Helpers de permisos ─────────────────────────────────────────────────────

export function getRoleNames(user: User | null): string[] {
  if (!user || !user.roles) return [];
  return user.roles.map((r) => (typeof r === 'string' ? r : r.nombre));
}

export function hasRole(user: User | null, ...roles: string[]): boolean {
  if (!user) return false;
  const userRoles = getRoleNames(user);
  return roles.some((r) => userRoles.includes(r));
}

export function isDirector(user: User | null): boolean {
  return hasRole(user, 'DIRECTOR');
}

export function isCoordinador(user: User | null): boolean {
  return hasRole(user, 'COORDINADOR');
}

// Verifica si es el usuario administrador (por email específico o rol ADMIN)
export function isAdmin(user: User | null): boolean {
  if (!user) return false;
  // Verificar primero si tiene nivel 1 (administrador)
  if (user.nivel === 1) return true;
  // Verificar si tiene el rol ADMIN
  if (hasRole(user, 'ADMIN')) return true;
  // Verificar emails específicos de administrador como fallback
  return user.email === 'admin@atotonilco.gob.mx' || 
         user.email === 'admin@presidencia.gob.mx' ||
         user.email === 'admin@empresa.com';
}

// Puede crear/editar bienes (no sólo leer)
export function canWrite(user: User | null): boolean {
  // Los administradores también pueden escribir
  if (isAdmin(user)) return true;
  return hasRole(user, 'DIRECTOR', 'COORDINADOR');
}

// Puede eliminar registros
export function canDelete(user: User | null): boolean {
  // Los administradores también pueden eliminar
  if (isAdmin(user)) return true;
  return hasRole(user, 'DIRECTOR');
}

// Puede acceder al panel de administración
export function canAccessAdmin(user: User | null): boolean {
  // Los administradores siempre pueden acceder al panel
  if (isAdmin(user)) return true;
  return hasRole(user, 'DIRECTOR', 'COORDINADOR');
}

// ─── Auth Service ─────────────────────────────────────────────────────────────

class AuthService {
  private readonly ACCESS_TOKEN_KEY = 'access_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly USER_KEY = 'user_data';

  // ── Helpers de fetch ──────────────────────────────────────────────────────

  private async fetchAuth<T>(
    path: string,
    init: RequestInit = {},
    withAuth = false
  ): Promise<T> {
    const headers: Record<string, string> = { ...BASE_HEADERS };
    if (withAuth) {
      const token = this.getAccessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    // Timeout de 2 minutos para operaciones de autenticación
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120_000);

    try {
      const url = buildUrl(path);

      const response = await fetch(url, {
        ...init,
        mode: 'cors',
        signal: controller.signal,
        headers: {
          ...headers,
          ...(init.headers as Record<string, string> | undefined),
        },
      });

      clearTimeout(timeoutId);

      // Verificar que la respuesta sea JSON
      const contentType = response.headers.get('content-type') ?? '';

      if (!contentType.includes('application/json')) {
        throw new Error('El servidor no devolvió una respuesta JSON válida. Verifica que el servicio esté funcionando correctamente.');
      }

      const data = await response.json();

      // Si el status no es exitoso, devolver el error del servidor
      if (!response.ok) {
        return data as T; // El backend devuelve { ok: false, message: '...' }
      }

      return data as T;
    } catch (err) {
      clearTimeout(timeoutId);

      if (err instanceof Error) {
        if (err.name === 'AbortError') {
          throw new Error(
            'La conexión tardó demasiado (timeout 2 minutos). Verifica que el servidor esté activo y responda correctamente.'
          );
        }
        // Si el mensaje ya es descriptivo, re-lanzarlo tal cual
        if (
          err.message.includes('disponible') ||
          err.message.includes('timeout') ||
          err.message.includes('inesperada')
        ) {
          throw err;
        }
      }

      // TypeError: Failed to fetch → red caída, CORS o servidor inaccesible
      throw new Error(
        'No se pudo conectar con el servidor de autenticación. ' +
          'Verifica tu conexión o que el servicio esté en línea.'
      );
    }
  }

  // ─ Auth endpoints ───────────────────────────────────────────────────────

  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const data = await this.fetchAuth<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      // 🔍 DEBUG: Logging de la respuesta del backend
      console.log('📝 Respuesta de /auth/login:', data);
      console.log('📝 Usuario recibido:', data.usuario);
      console.log('📝 Permisos del usuario:', data.usuario?.permisos);
      console.log('📝 Roles del usuario:', data.usuario?.roles);

      if (data.ok && data.accessToken && data.usuario) {
        sessionStorage.setItem(this.ACCESS_TOKEN_KEY, data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem(this.REFRESH_TOKEN_KEY, data.refreshToken);
        }
        
        // IMPORTANTE: Si el backend no devuelve requiereCambioPassword pero el usuario
        // no ha aceptado el aviso de privacidad, asumimos que es un usuario nuevo
        // que necesita cambiar su contraseña
        const usuarioConDefaults = {
          ...data.usuario,
          // Si el backend no envía requiereCambioPassword, inferirlo:
          // Usuario nuevo = no ha aceptado aviso de privacidad = necesita cambio de contraseña
          requiereCambioPassword: data.usuario.requiereCambioPassword !== undefined 
            ? data.usuario.requiereCambioPassword 
            : (data.usuario.avisoPrivacidadAceptado === false),
        };
        
        console.log('💾 Usuario a guardar en localStorage:');
        console.log('  - _id:', usuarioConDefaults._id);
        console.log('  - nombre:', usuarioConDefaults.nombre);
        console.log('  - email:', usuarioConDefaults.email);
        console.log('  - permisos:', usuarioConDefaults.permisos);
        console.log('  - roles:', usuarioConDefaults.roles);
        console.log('  - avisoPrivacidadAceptado:', usuarioConDefaults.avisoPrivacidadAceptado);
        console.log('  - requiereCambioPassword:', usuarioConDefaults.requiereCambioPassword);
        
        const jsonString = JSON.stringify(usuarioConDefaults);
        console.log('📦 JSON serializado (primeros 200 chars):', jsonString.substring(0, 200));
        console.log('📦 Tamaño del JSON:', jsonString.length, 'caracteres');
        
        localStorage.setItem(this.USER_KEY, jsonString);
        
        // Verificar que se guardó correctamente
        const verificacion = localStorage.getItem(this.USER_KEY);
        console.log('✅ Verificación - JSON guardado en localStorage (primeros 200 chars):', verificacion?.substring(0, 200));
      }

      return data;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error de conexión con el servidor de autenticación';
      return { ok: false, message };
    }
  }

  async logout(): Promise<void> {
    try {
      const refreshToken = this.getRefreshToken();
      if (refreshToken) {
        // Intentar notificar al servidor, pero no es crítico si falla
        await Promise.race([
          this.fetchAuth(
            '/auth/logout',
            { method: 'POST', body: JSON.stringify({ refreshToken }) },
            true
          ),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Logout timeout')), 3000)
          )
        ]);
      }
    } catch (err) {
      // Ignorar errores del servidor - el logout local es lo importante
    } finally {
      this.clearSession();
    }
  }

  async refreshToken(): Promise<boolean> {
    const result = await this.tryRefreshToken();
    return result === 'ok';
  }

  async getMe(): Promise<MeResponse | null> {
    try {
      const token = this.getAccessToken();
      if (!token) return null;

      const data = await this.fetchAuth<MeResponse>('/auth/me', {}, true);

      if (data.ok && data.usuario) {
        localStorage.setItem(this.USER_KEY, JSON.stringify(data.usuario));
        return data;
      }

      return data;
    } catch {
      return null;
    }
  }

  // ── Usuarios (gestión) ────────────────────────────────────────────────────

  async getUsuarios(params?: {
    estado?: 'ALTA' | 'BAJA';
    rol?: string;
    pagina?: number;
    limite?: number;
  }): Promise<UsuariosListResponse> {
    try {
      const qs = new URLSearchParams();
      if (params?.estado) qs.append('estado', params.estado);
      if (params?.rol) qs.append('rol', params.rol);
      if (params?.pagina) qs.append('pagina', String(params.pagina));
      if (params?.limite) qs.append('limite', String(params.limite));
      const query = qs.toString() ? `?${qs}` : '';

      return this.fetchAuth<UsuariosListResponse>(`/usuarios${query}`, {}, true);
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async getUsuario(id: string): Promise<UsuarioResponse> {
    try {
      return this.fetchAuth<UsuarioResponse>(`/usuarios/${id}`, {}, true);
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async createUsuario(data: {
    nombre: string;
    apellidos: string;
    email: string;
    password: string;
    roles?: string[];
  }): Promise<UsuarioResponse> {
    try {
      return this.fetchAuth<UsuarioResponse>(
        '/usuarios',
        { method: 'POST', body: JSON.stringify(data) },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async updateUsuario(
    id: string,
    data: { nombre?: string; apellidos?: string; email?: string }
  ): Promise<UsuarioResponse> {
    try {
      return this.fetchAuth<UsuarioResponse>(
        `/usuarios/${id}`,
        { method: 'PUT', body: JSON.stringify(data) },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async cambiarEstadoUsuario(
    id: string,
    estado: 'ALTA' | 'BAJA',
    motivo: string
  ): Promise<UsuarioResponse> {
    try {
      return this.fetchAuth<UsuarioResponse>(
        `/usuarios/${id}/estado`,
        { method: 'PATCH', body: JSON.stringify({ estado, motivo }) },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async gestionarRolesUsuario(
    id: string,
    accion: 'agregar' | 'quitar',
    roles: string[]
  ): Promise<UsuarioResponse> {
    try {
      return this.fetchAuth<UsuarioResponse>(
        `/usuarios/${id}/roles`,
        { method: 'PATCH', body: JSON.stringify({ accion, roles }) },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async aceptarAvisoPrivacidad(): Promise<UsuarioResponse> {
    try {
      return this.fetchAuth<UsuarioResponse>(
        '/auth/aceptar-aviso',
        { method: 'POST' },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async cambiarPassword(passwordActual: string, passwordNuevo: string): Promise<UsuarioResponse> {
    try {
      return this.fetchAuth<UsuarioResponse>(
        '/auth/cambiar-password',
        { 
          method: 'POST', 
          body: JSON.stringify({ passwordActual, passwordNuevo }) 
        },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // ── Roles (gestión) ───────────────────────────────────────────────────────

  async getRoles(activo?: boolean): Promise<RolesListResponse> {
    try {
      const query = activo !== undefined ? `?activo=${activo}` : '';
      const result = await this.fetchAuth<RolesListResponse>(`/roles${query}`, {}, true);
      return result;
    } catch {
      return { ok: false, message: 'Error de conexión', roles: [] };
    }
  }

  async getRol(id: string): Promise<RoleResponse> {
    try {
      return this.fetchAuth<RoleResponse>(`/roles/${id}`, {}, true);
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async createRol(data: { 
    nombre: string; 
    descripcion?: string; 
    nivel?: number;
    permisos?: { modulo: string; acciones: string[] }[];
  }): Promise<RoleResponse> {
    try {
      return this.fetchAuth<RoleResponse>(
        '/roles',
        { method: 'POST', body: JSON.stringify(data) },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async updateRol(
    id: string,
    data: { 
      descripcion?: string; 
      nivel?: number;
      permisos?: { modulo: string; acciones: string[] }[];
    }
  ): Promise<RoleResponse> {
    try {
      return this.fetchAuth<RoleResponse>(
        `/roles/${id}`,
        { method: 'PUT', body: JSON.stringify(data) },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  async toggleRolEstado(id: string, activo: boolean): Promise<RoleResponse> {
    try {
      return this.fetchAuth<RoleResponse>(
        `/roles/${id}/estado`,
        { method: 'PATCH', body: JSON.stringify({ activo }) },
        true
      );
    } catch {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // ── Session helpers ──────────────────────────────────────────────────────

  getAccessToken(): string | null {
    return sessionStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  getUser(): User | null {
    const data = localStorage.getItem(this.USER_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data) as User;
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    return this.getRefreshToken() !== null;
  }

  clearSession(): void {
    sessionStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  /**
   * Intenta renovar el access token.
   * Retorna:
   *   'ok'           – token renovado correctamente
   *   'invalid'      – servidor rechazó el refresh token (sesión expirada)
   *   'network_error'– fallo de red, sin respuesta del servidor
   */
  async tryRefreshToken(): Promise<'ok' | 'invalid' | 'network_error'> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return 'invalid';

    try {
      const data = await this.fetchAuth<RefreshResponse>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });

      if (data.ok && data.accessToken) {
        sessionStorage.setItem(this.ACCESS_TOKEN_KEY, data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem(this.REFRESH_TOKEN_KEY, data.refreshToken);
        }
        return 'ok';
      }

      // El servidor dijo explícitamente que el token no es válido
      this.clearSession();
      return 'invalid';
    } catch {
      // Error de red — NO borrar la sesión
      return 'network_error';
    }
  }

  /**
   * Valida la sesión actual y obtiene datos frescos del usuario.
   * Retorna:
   *   'authenticated'  – sesión válida, usuario actualizado en localStorage
   *   'unauthenticated'– sesión definitivamente inválida, localStorage limpiado
   *   'network_error'  – no se pudo conectar, sesión local intacta
   */
  async validateSession(): Promise<'authenticated' | 'unauthenticated' | 'network_error'> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return 'unauthenticated';

    // Paso 1: Asegurar que tenemos un access token
    if (!this.getAccessToken()) {
      const refreshResult = await this.tryRefreshToken();
      if (refreshResult === 'invalid') return 'unauthenticated';
      if (refreshResult === 'network_error') return 'network_error';
    }

    // Paso 2: Obtener datos frescos del usuario
    try {
      const data = await this.fetchAuth<MeResponse>('/auth/me', {}, true);
      if (data.ok && data.usuario) {
        localStorage.setItem(this.USER_KEY, JSON.stringify(data.usuario));
        return 'authenticated';
      }
      // Servidor dijo explícitamente que no estamos autenticados
      this.clearSession();
      return 'unauthenticated';
    } catch {
      // Error de red — NO borrar la sesión, usar datos cacheados
      return 'network_error';
    }
  }

  async initializeSession(): Promise<boolean> {
    const result = await this.validateSession();
    return result === 'authenticated';
  }
}

export const auth = new AuthService();