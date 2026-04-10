import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { auth } from '../services/auth';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Eye, EyeOff, Shield, Building2, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import heroBg from 'figma:asset/3e7daa5b5bb6dc03413375db5d479ee7779abc4b.png';

const TUNNEL_URL = 'https://patrimonio-gateway.onrender.com';

// URLs directas de los microservicios
const MICROSERVICES = {
  gateway: 'https://patrimonio-gateway.onrender.com',
  auth: 'https://patrimonio-apiservice-auth.onrender.com',
  upload: 'https://patrimonio-loadimages.onrender.com',
  bienes: 'https://bienes-service-nldc.onrender.com',
  importador: 'https://patrimonio-importexeldb.onrender.com',
};

type ServiceStatus = 'sleeping' | 'waking' | 'ready' | 'error';

export default function Login() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const [wakeupStatus, setWakeupStatus] = useState<'idle' | 'waking' | 'ready' | 'error'>('idle');
  const [serviceStates, setServiceStates] = useState<Record<string, ServiceStatus>>({
    gateway: 'sleeping',
    auth: 'sleeping',
    upload: 'sleeping',
    bienes: 'sleeping',
    importador: 'sleeping',
  });

  const { isAuthenticated, isLoading, setCurrentUser } = useAuth();
  const navigate = useNavigate();

  // Wakeup de microservicios al montar el componente
  useEffect(() => {
    let cancelled = false;
    const abortController = new AbortController();
    
    const wakeupSingleService = async (name: string, url: string, endpoint: string = '/health'): Promise<void> => {
      const maxRetries = 3;
      let attempt = 0;
      
      while (attempt < maxRetries && !cancelled) {
        try {
          if (!cancelled) {
            setServiceStates(prev => ({ ...prev, [name]: 'waking' }));
          }
          
          const fullUrl = `${url}${endpoint}`;
          console.log(`📡 [${name}] Intento ${attempt + 1}/${maxRetries}: ${fullUrl}`);
          
          const response = await fetch(fullUrl, {
            method: 'GET',
            signal: abortController.signal,
            mode: 'cors',
          });
          
          console.log(`✅ [${name}] Respuesta: ${response.status}`);
          
          // Consideramos exitoso: 200, 401 (sin auth pero vivo), 404 (vivo pero endpoint incorrecto)
          if (response.ok || response.status === 401 || response.status === 404) {
            if (!cancelled) {
              setServiceStates(prev => ({ ...prev, [name]: 'ready' }));
            }
            return; // Éxito
          }
          
          // 429 o 503 significa que está despertando
          if (response.status === 429 || response.status === 503) {
            console.log(`⏳ [${name}] Servicio despertando (${response.status})...`);
            attempt++;
            if (attempt < maxRetries) {
              await new Promise(resolve => setTimeout(resolve, 3000)); // Esperar 3 segundos
            }
            continue;
          }
          
          // Otro error
          throw new Error(`HTTP ${response.status}`);
          
        } catch (error) {
          console.error(`❌ [${name}] Error:`, error);
          attempt++;
          
          if (attempt < maxRetries && !cancelled) {
            await new Promise(resolve => setTimeout(resolve, 3000)); // Esperar 3 segundos antes de reintentar
          }
        }
      }
      
      // Si llegamos aquí, fallaron todos los intentos
      if (!cancelled) {
        setServiceStates(prev => ({ ...prev, [name]: 'error' }));
      }
    };
    
    const wakeupAllServices = async () => {
      console.log('🚀 Iniciando wakeup de microservicios DIRECTOS...');
      setWakeupStatus('waking');
      
      // Despertar todos en paralelo
      await Promise.allSettled([
        wakeupSingleService('gateway', MICROSERVICES.gateway, '/health'),
        wakeupSingleService('auth', MICROSERVICES.auth, '/api/auth/health'),
        wakeupSingleService('bienes', MICROSERVICES.bienes, '/health'),
        wakeupSingleService('upload', MICROSERVICES.upload, '/health'),
        wakeupSingleService('importador', MICROSERVICES.importador, ''),
      ]);
      
      if (!cancelled) {
        // Verificar cuántos servicios críticos están listos (gateway, auth, bienes)
        setServiceStates(current => {
          const criticalReady = ['gateway', 'auth', 'bienes'].every(
            name => current[name] === 'ready'
          );
          
          if (criticalReady) {
            setWakeupStatus('ready');
            toast.success('Servicios listos', {
              description: 'Todos los servicios críticos están activos',
              duration: 3000,
            });
          } else {
            setWakeupStatus('error');
            toast.warning('Algunos servicios no respondieron', {
              description: 'Puedes intentar iniciar sesión de todos modos',
              duration: 5000,
            });
          }
          
          return current;
        });
      }
    };
    
    wakeupAllServices();
    
    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, []);

  // Redirigir si ya está autenticado
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) { toast.error('Completa todos los campos'); return; }
    setLoading(true);
    try {
      const response = await auth.login(email, password);
      
      if (response.ok && response.usuario) {
        const roleNames = response.usuario.roles
          ?.map((r) => {
            switch (r.nombre) {
              case 'DIRECTOR':                return 'Director';
              case 'COORDINADOR':             return 'Coordinador';
              case 'AUXILIAR_ADMINISTRATIVO': return 'Auxiliar Administrativo';
              default:                        return r.nombre;
            }
          }).join(', ') ?? '';

        toast.success(`¡Bienvenido, ${response.usuario.nombre}!`, {
          description: roleNames ? `Rol: ${roleNames}` : undefined,
        });
        
        // Actualizar el usuario en el contexto
        setCurrentUser(response.usuario);
        
        // NO navegar aquí - dejar que AuthContext y los efectos de redirección
        // manejen la navegación después de que se completen los modales
        // Si el usuario NO necesita ver modales, el useEffect de línea 81-85
        // se encargará de redirigir automáticamente
        
        // navigate('/', { replace: true }); ← REMOVIDO: Dejar que el flujo natural maneje la redirección
      } else {
        const msg = response.message ?? response.mensaje ?? 'Error de autenticación';

        // Mensajes de error más específicos
        if (msg.includes('conectar') || msg.includes('disponible') || msg.includes('timeout') || msg.includes('en línea')) {
          toast.error('Servicio no disponible', { 
            description: 'No se pudo conectar con el servidor. Intenta nuevamente en unos momentos.' 
          });
        } else if (msg.toLowerCase().includes('usuario') && msg.toLowerCase().includes('no') && (msg.toLowerCase().includes('encontrado') || msg.toLowerCase().includes('existe'))) {
          toast.error('Usuario no encontrado', { 
            description: 'El correo electrónico ingresado no está registrado en el sistema.' 
          });
        } else if (msg.toLowerCase().includes('contraseña') && (msg.toLowerCase().includes('incorrecta') || msg.toLowerCase().includes('inválida') || msg.toLowerCase().includes('no coincide'))) {
          toast.error('Contraseña incorrecta', { 
            description: 'La contraseña ingresada es incorrecta. Verifica e intenta nuevamente.' 
          });
        } else if (msg.toLowerCase().includes('credencial') || msg.toLowerCase().includes('incorrecta') || msg.toLowerCase().includes('inválid')) {
          toast.error('Credenciales incorrectas', { 
            description: 'El correo electrónico o la contraseña son incorrectos. Verifica tus datos.' 
          });
        } else if (msg.toLowerCase().includes('inactiv') || msg.toLowerCase().includes('baja') || msg.toLowerCase().includes('desactivad')) {
          toast.error('Cuenta inactiva', { 
            description: 'Tu cuenta ha sido desactivada. Contacta al administrador del sistema.' 
          });
        } else if (msg.toLowerCase().includes('intentos') || msg.toLowerCase().includes('bloqu')) {
          toast.error('Cuenta bloqueada temporalmente', { 
            description: 'Demasiados intentos fallidos. Espera unos minutos e intenta nuevamente.' 
          });
        } else {
          toast.error('Error al iniciar sesión', { description: msg });
        }
      }
    } catch (error) {
      toast.error('Error inesperado', { description: 'Ocurrió un problema al procesar tu solicitud. Intenta nuevamente.' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenTunnel = () => {
    window.open(TUNNEL_URL, '_blank', 'noopener,noreferrer');
    toast.info('Servidor abierto en nueva pestaña', {
      description: 'Verifica el estado del servidor.',
      duration: 6000,
    });
  };

  return (
    <>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
      <div className="flex h-screen w-screen overflow-hidden" style={{ backgroundColor: '#c2cad6' }}>

      {/* ── Panel izquierdo: imagen + branding ── */}
      <div className="hidden lg:flex lg:w-[58%] relative overflow-hidden" style={{ flexShrink: 0 }}>
        {/* Imagen de fondo */}
        <img
          src={heroBg}
          alt="Presidencia Municipal"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
        />
        {/* Overlay gradiente */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(135deg, rgba(3,20,35,0.82) 0%, rgba(6,30,50,0.65) 50%, rgba(0,0,0,0.50) 100%)',
        }} />
        {/* Línea de acento izquierda */}
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: '#06b6d4' }} />

        {/* Contenido sobre la imagen */}
        <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '52px 56px', width: '100%' }}>
          {/* Logo superior */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 46, height: 46,
              backgroundColor: '#06b6d4',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Shield style={{ width: 24, height: 24, color: '#fff' }} strokeWidth={2} />
            </div>
            <div>
              <p style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.2 }}>
                Presidencia Municipal
              </p>
              <p style={{ color: '#67e8f9', fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', marginTop: 2 }}>
                Atotonilco de Tula · Hidalgo
              </p>
            </div>
          </div>

          {/* Texto central */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            >
              {/* Línea decorativa */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                <div style={{ width: 36, height: 2, backgroundColor: '#06b6d4' }} />
                <span style={{ color: '#67e8f9', fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600 }}>
                  Sistema Institucional
                </span>
              </div>
              <h1 style={{ color: '#fff', fontSize: '2.6rem', fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.03em', marginBottom: 18 }}>
                Gestión de<br />
                <span style={{ color: '#22d3ee' }}>Bienes Municipales</span>
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.95rem', lineHeight: 1.65, maxWidth: 400 }}>
                Plataforma integral para el control, seguimiento y administración del patrimonio municipal. Acceso seguro y centralizado para el personal autorizado.
              </p>
            </motion.div>

            {/* Indicadores / stats decorativos */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
              style={{ display: 'flex', gap: 0, marginTop: 44, borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 32 }}
            >
              {[
                { icon: Building2, label: 'Módulos activos', value: '8' },
                { icon: Shield,    label: 'Acceso por roles', value: 'RBAC' },
                { icon: Lock,      label: 'Conexión segura', value: 'JWT' },
              ].map((item, i) => (
                <div
                  key={item.label}
                  style={{
                    flex: 1,
                    paddingRight: i < 2 ? 24 : 0,
                    marginRight: i < 2 ? 24 : 0,
                    borderRight: i < 2 ? '1px solid rgba(255,255,255,0.10)' : 'none',
                  }}
                >
                  <item.icon style={{ width: 18, height: 18, color: '#22d3ee', marginBottom: 8 }} strokeWidth={1.5} />
                  <p style={{ color: '#fff', fontSize: '1.3rem', fontWeight: 700, lineHeight: 1 }}>{item.value}</p>
                  <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.7rem', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{item.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Pie */}
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.68rem', letterSpacing: '0.04em' }}>
            © 2026 H. Ayuntamiento de Atotonilco de Tula. Todos los derechos reservados.
          </p>
        </div>
      </div>

      {/* ── Panel derecho: formulario ── */}
      <div
        className="flex-1 flex flex-col items-center justify-center overflow-y-auto"
        style={{ backgroundColor: '#c2cad6', padding: '40px 24px' }}
      >
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{ width: '100%', maxWidth: 420 }}
        >
          {/* Header móvil (solo visible en mobile) */}
          <div className="flex lg:hidden flex-col items-center mb-8">
            <div style={{ width: 48, height: 48, backgroundColor: '#06b6d4', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <Shield style={{ width: 24, height: 24, color: '#fff' }} strokeWidth={2} />
            </div>
            <p style={{ fontSize: '0.78rem', color: '#4b6070', textAlign: 'center', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Presidencia Municipal · Atotonilco de Tula
            </p>
          </div>

          {/* Encabezado del formulario */}
          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f2131', letterSpacing: '-0.03em', lineHeight: 1.15 }}>
              Iniciar sesión
            </h2>
            <p style={{ color: '#5a7080', fontSize: '0.875rem', marginTop: 6, lineHeight: 1.5 }}>
              Ingresa tus credenciales institucionales para acceder al sistema de gestión de bienes.
            </p>
          </div>

          {/* Tarjeta del formulario */}
          <div
            style={{
              backgroundColor: '#fff',
              borderRadius: 0,
              boxShadow: '0 4px 32px rgba(0,0,0,0.12), 0 1px 0 rgba(0,0,0,0.04)',
              overflow: 'hidden',
            }}
          >
            {/* Barra cyan superior */}
            <div style={{ height: 3, backgroundColor: '#06b6d4' }} />

            <div style={{ padding: '36px 40px 40px' }}>

              {/* Formulario */}
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                {/* Email */}
                <div>
                  <label htmlFor="email" style={{
                    display: 'block', fontSize: '0.7rem', fontWeight: 700,
                    color: '#374151', marginBottom: 8, letterSpacing: '0.07em', textTransform: 'uppercase',
                  }}>
                    Correo electrónico
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="usuario@atotonilco.gob.mx"
                    style={{
                      width: '100%', padding: '13px 16px', fontSize: '0.9rem',
                      border: '1.5px solid #d1d5db', borderRadius: 0, outline: 'none',
                      backgroundColor: '#f9fafb', color: '#111827', boxSizing: 'border-box',
                      transition: 'border-color 0.15s, background-color 0.15s',
                    }}
                    onFocus={(e) => { e.target.style.borderColor = '#06b6d4'; e.target.style.backgroundColor = '#fff'; }}
                    onBlur={(e)  => { e.target.style.borderColor = '#d1d5db'; e.target.style.backgroundColor = '#f9fafb'; }}
                  />
                </div>

                {/* Contraseña */}
                <div>
                  <label htmlFor="password" style={{
                    display: 'block', fontSize: '0.7rem', fontWeight: 700,
                    color: '#374151', marginBottom: 8, letterSpacing: '0.07em', textTransform: 'uppercase',
                  }}>
                    Contraseña
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="password"
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      style={{
                        width: '100%', padding: '13px 46px 13px 16px', fontSize: '0.9rem',
                        border: '1.5px solid #d1d5db', borderRadius: 0, outline: 'none',
                        backgroundColor: '#f9fafb', color: '#111827', boxSizing: 'border-box',
                        transition: 'border-color 0.15s, background-color 0.15s',
                      }}
                      onFocus={(e) => { e.target.style.borderColor = '#06b6d4'; e.target.style.backgroundColor = '#fff'; }}
                      onBlur={(e)  => { e.target.style.borderColor = '#d1d5db'; e.target.style.backgroundColor = '#f9fafb'; }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      tabIndex={-1}
                      style={{
                        position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af',
                        padding: 0, display: 'flex', alignItems: 'center',
                      }}
                    >
                      {showPwd ? <EyeOff style={{ width: 17, height: 17 }} /> : <Eye style={{ width: 17, height: 17 }} />}
                    </button>
                  </div>
                </div>

                {/* Botón submit */}
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    marginTop: 4, width: '100%', padding: '15px',
                    backgroundColor: loading ? '#22d3ee' : '#06b6d4',
                    color: '#fff', fontWeight: 700, fontSize: '0.9rem',
                    letterSpacing: '0.02em', border: 'none', borderRadius: 0,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.8 : 1,
                    transition: 'background-color 0.15s',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                  }}
                  onMouseEnter={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#0891b2'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = loading ? '#22d3ee' : '#06b6d4'; }}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin" style={{ width: 17, height: 17 }} fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Verificando credenciales…
                    </>
                  ) : (
                    <>
                      <Lock style={{ width: 15, height: 15 }} strokeWidth={2.5} />
                      Acceder al sistema
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Info de acceso */}
          <div style={{ marginTop: 20, display: 'flex', alignItems: 'flex-start', gap: 10, padding: '14px 16px', backgroundColor: 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.6)' }}>
            <Shield style={{ width: 14, height: 14, color: '#0891b2', flexShrink: 0, marginTop: 1 }} strokeWidth={2} />
            <p style={{ fontSize: '0.72rem', color: '#3d5a6e', lineHeight: 1.5 }}>
              Acceso restringido a personal autorizado de la Presidencia Municipal. Toda actividad queda registrada en el sistema.
            </p>
          </div>

          {/* Indicador de estado de microservicios */}
          {wakeupStatus === 'waking' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                marginTop: 16,
                backgroundColor: '#fff',
                border: '1.5px solid #e5e7eb',
                padding: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <svg className="animate-spin" style={{ width: 14, height: 14, color: '#06b6d4' }} fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#374151', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  Iniciando servicios
                </p>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {Object.entries(serviceStates).map(([name, status]) => {
                  const serviceLabels: Record<string, string> = {
                    gateway: 'Gateway',
                    auth: 'Autenticación',
                    bienes: 'Bienes',
                    upload: 'Imágenes',
                    importador: 'Importador',
                  };
                  
                  const statusColors: Record<ServiceStatus, { bg: string; text: string; dot: string }> = {
                    sleeping: { bg: '#f3f4f6', text: '#9ca3af', dot: '#d1d5db' },
                    waking: { bg: '#fef3c7', text: '#d97706', dot: '#fbbf24' },
                    ready: { bg: '#dcfce7', text: '#16a34a', dot: '#22c55e' },
                    error: { bg: '#fee2e2', text: '#dc2626', dot: '#ef4444' },
                  };
                  
                  const colors = statusColors[status];
                  
                  return (
                    <div
                      key={name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        backgroundColor: colors.bg,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            backgroundColor: colors.dot,
                            animation: status === 'waking' ? 'pulse 2s ease-in-out infinite' : 'none',
                          }}
                        />
                        <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#374151' }}>
                          {serviceLabels[name]}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.65rem', fontWeight: 700, color: colors.text, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {status === 'sleeping' ? 'Dormido' : status === 'waking' ? 'Iniciando...' : status === 'ready' ? 'Listo' : 'Error'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Footer */}
          <p style={{ textAlign: 'center', marginTop: 24, fontSize: '0.68rem', color: '#6a8090', letterSpacing: '0.02em' }}>
            Sistema de Gestión de Patrimonio v2.0 · 2026
          </p>
        </motion.div>
      </div>
    </div>
    </>
  );
}