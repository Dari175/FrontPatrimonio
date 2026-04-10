
BASE URL
--------
https://login-patrimonio.onrender.com

Todos los endpoints de la API viven bajo /api/auth


================================================================
ROLES DISPONIBLES
================================================================

  director      → Acceso total
  coordinador   → Acceso amplio
  auxiliar      → Acceso básico (restricciones manejadas en el frontend)

El rol viene dentro del token JWT y también en la respuesta del login.


================================================================
ENDPOINTS
================================================================

----------------------------------------------------------------
1. LOGIN
----------------------------------------------------------------
POST /api/auth/login

Headers:
  Content-Type: application/json

Body:
  {
    "email": "director@patrimonio.com",
    "password": "Director2024!"
  }

Respuesta exitosa (200):
  {
    "ok": true,
    "mensaje": "Bienvenido, Carlos Ramírez.",
    "datos": {
      "usuario": {
        "id": "...",
        "nombre": "Carlos Ramírez",
        "email": "director@patrimonio.com",
        "rol": "director",
        "activo": true,
        "ultimo_login": "2024-03-17T05:31:41.000Z",
        "creado_en": "2024-01-01T00:00:00.000Z"
      },
      "access_token": "eyJhbGci...",
      "refresh_token": "eyJhbGci...",
      "token_type": "Bearer",
      "expira_en": "8h"
    }
  }

Errores posibles:
  400 → { "ok": false, "codigo": "CAMPOS_REQUERIDOS",      "mensaje": "El email y la contraseña son obligatorios." }
  401 → { "ok": false, "codigo": "CREDENCIALES_INVALIDAS", "mensaje": "Email o contraseña incorrectos." }
  403 → { "ok": false, "codigo": "CUENTA_INACTIVA",        "mensaje": "Tu cuenta está desactivada. Contacta al administrador." }
  429 → { "ok": false, "codigo": "DEMASIADOS_INTENTOS",    "mensaje": "Demasiados intentos de inicio de sesión. Intenta en 15 minutos." }

Qué guardar después del login:
  - access_token  → en memoria o sessionStorage (se usa en cada petición)
  - refresh_token → en localStorage (se usa solo para renovar el access_token)
  - rol           → en el estado global de la app (para mostrar/ocultar secciones)


----------------------------------------------------------------
2. OBTENER USUARIO ACTUAL
----------------------------------------------------------------
GET /api/auth/me

Headers:
  Authorization: Bearer <access_token>

Respuesta exitosa (200):
  {
    "ok": true,
    "datos": {
      "usuario": {
        "id": "...",
        "nombre": "Carlos Ramírez",
        "email": "director@patrimonio.com",
        "rol": "director",
        "activo": true,
        "ultimo_login": "2024-03-17T05:31:41.000Z",
        "creado_en": "2024-01-01T00:00:00.000Z"
      },
      "token_info": {
        "rol": "director",
        "emitido_en": "2026-03-17T05:31:41.000Z",
        "expira_en": "2026-03-17T13:31:41.000Z"
      }
    }
  }

Errores posibles:
  401 → { "ok": false, "codigo": "TOKEN_REQUERIDO",  "mensaje": "Se requiere un token de autenticación." }
  401 → { "ok": false, "codigo": "TOKEN_EXPIRADO",   "mensaje": "El token ha expirado. Por favor inicie sesión nuevamente." }
  401 → { "ok": false, "codigo": "TOKEN_INVALIDO",   "mensaje": "Token inválido o malformado." }

Cuándo usarlo:
  Al recargar la app para verificar si la sesión sigue activa y
  obtener los datos actualizados del usuario desde la base de datos.


----------------------------------------------------------------
3. RENOVAR ACCESS TOKEN (REFRESH)
----------------------------------------------------------------
POST /api/auth/refresh

Headers:
  Content-Type: application/json

Body:
  {
    "refresh_token": "eyJhbGci..."
  }

Respuesta exitosa (200):
  {
    "ok": true,
    "mensaje": "Token renovado exitosamente.",
    "datos": {
      "access_token": "eyJhbGci...",
      "token_type": "Bearer",
      "expira_en": "8h"
    }
  }

Errores posibles:
  400 → { "ok": false, "codigo": "REFRESH_TOKEN_REQUERIDO", "mensaje": "Se requiere el refresh_token." }
  401 → { "ok": false, "codigo": "TOKEN_INVALIDADO",        "mensaje": "El refresh token fue invalidado. Inicie sesión nuevamente." }
  401 → { "ok": false, "codigo": "REFRESH_TOKEN_INVALIDO",  "mensaje": "El refresh token es inválido o ha expirado." }
  401 → { "ok": false, "codigo": "TOKEN_OBSOLETO",          "mensaje": "La contraseña fue cambiada. Inicia sesión nuevamente." }

Cuándo usarlo:
  Cuando cualquier petición a la API responda con codigo "TOKEN_EXPIRADO".
  Hacer la llamada a /refresh, guardar el nuevo access_token y
  reintentar la petición original automáticamente.
  Si /refresh también falla, redirigir al login.


----------------------------------------------------------------
4. LOGOUT
----------------------------------------------------------------
POST /api/auth/logout

Headers:
  Authorization: Bearer <access_token>
  Content-Type: application/json

Body:
  {
    "refresh_token": "eyJhbGci..."
  }

Respuesta exitosa (200):
  {
    "ok": true,
    "mensaje": "Sesión cerrada correctamente."
  }

Qué hacer en el frontend después:
  - Eliminar access_token de memoria/sessionStorage
  - Eliminar refresh_token de localStorage
  - Limpiar el estado global del usuario y su rol
  - Redirigir al login


----------------------------------------------------------------
5. CAMBIAR CONTRASEÑA
----------------------------------------------------------------
PUT /api/auth/cambiar-password

Headers:
  Authorization: Bearer <access_token>
  Content-Type: application/json

Body:
  {
    "password_actual": "Director2024!",
    "password_nueva": "NuevoPassword2024!"
  }

Respuesta exitosa (200):
  {
    "ok": true,
    "mensaje": "Contraseña actualizada. Inicia sesión nuevamente."
  }

Errores posibles:
  400 → { "ok": false, "codigo": "CAMPOS_REQUERIDOS",  "mensaje": "Se requieren password_actual y password_nueva." }
  400 → { "ok": false, "codigo": "PASSWORD_INSEGURA",  "mensaje": "La nueva contraseña debe tener al menos 8 caracteres." }
  401 → { "ok": false, "codigo": "PASSWORD_INCORRECTA","mensaje": "La contraseña actual es incorrecta." }

Qué hacer en el frontend después:
  - Cerrar sesión automáticamente (limpiar tokens)
  - Redirigir al login con mensaje "Contraseña actualizada, inicia sesión nuevamente"


================================================================
CÓMO ENVIAR EL TOKEN EN CADA PETICIÓN PROTEGIDA
================================================================

Todas las rutas protegidas (fuera de /login y /refresh) requieren
el header Authorization con el token Bearer:

  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Ejemplo con fetch:

  const res = await fetch('/api/bienes', {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    }
  });

Ejemplo con axios (interceptor global recomendado):

  axios.interceptors.request.use(config => {
    const token = sessionStorage.getItem('access_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });


================================================================
FLUJO RECOMENDADO DE SESIÓN EN EL FRONTEND
================================================================

1. Usuario llena el form de login
   → POST /api/auth/login
   → Guardar access_token (memoria o sessionStorage)
   → Guardar refresh_token (localStorage)
   → Guardar rol en estado global
   → Redirigir al dashboard según rol

2. Al recargar la página
   → Leer refresh_token de localStorage
   → Si existe: POST /api/auth/refresh para obtener nuevo access_token
   → GET /api/auth/me para obtener datos frescos del usuario
   → Si falla cualquiera: redirigir al login

3. En cada petición a la API
   → Adjuntar access_token en el header Authorization
   → Si la respuesta es 401 con codigo "TOKEN_EXPIRADO":
       → POST /api/auth/refresh
       → Si ok: guardar nuevo access_token y reintentar
       → Si falla: redirigir al login

4. Al cerrar sesión
   → POST /api/auth/logout
   → Limpiar tokens y estado
   → Redirigir al login


================================================================
CONTROL DE ACCESO POR ROL EN EL FRONTEND
================================================================

El token contiene el campo "rol". Úsalo para mostrar u ocultar
secciones, botones y rutas en la interfaz.

Jerarquía:
  director     → nivel 3 (mayor acceso)
  coordinador  → nivel 2
  auxiliar     → nivel 1 (menor acceso)

Ejemplos de uso:

  // Mostrar botón solo al director
  {rol === 'director' && <BtnEliminar />}

  // Mostrar sección a director y coordinador
  {['director', 'coordinador'].includes(rol) && <SeccionReportes />}

  // Proteger rutas (React Router ejemplo)
  const RutaProtegida = ({ roles, ...props }) => {
    if (!roles.includes(rolActual)) return <Navigate to="/sin-acceso" />;
    return <Route {...props} />;
  };

Nota importante: el control de roles en el frontend es solo visual.
La API valida el rol en cada petición de forma independiente.
Nunca confíes únicamente en el frontend para restringir acceso.


================================================================
CÓDIGOS DE ERROR GENERALES DE LA API
================================================================

  TOKEN_REQUERIDO         → No se envió el header Authorization
  TOKEN_FORMATO_INVALIDO  → El header no tiene el formato "Bearer <token>"
  TOKEN_EXPIRADO          → El token venció (duración: 8h)
  TOKEN_INVALIDO          → Token malformado o firmado con otra clave
  ACCESO_DENEGADO         → El rol del usuario no tiene permiso en esa ruta
  JERARQUIA_INSUFICIENTE  → El nivel del rol es menor al requerido
  NO_AUTENTICADO          → Se intentó acceder a ruta protegida sin token