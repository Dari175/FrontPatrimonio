import { useState, FormEvent } from 'react';
import { auth } from '../services/auth';
import { toast } from 'sonner';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

interface ChangePasswordModalProps {
  userName: string;
  onSuccess: () => void;
}

export function ChangePasswordModal({ userName, onSuccess }: ChangePasswordModalProps) {
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNuevo, setPasswordNuevo] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  // Validaciones de contraseña en tiempo real
  const passwordRequirements = {
    length: passwordNuevo.length >= 8,
    uppercase: /[A-Z]/.test(passwordNuevo),
    lowercase: /[a-z]/.test(passwordNuevo),
    number: /[0-9]/.test(passwordNuevo),
    match: passwordNuevo === passwordConfirm && passwordNuevo.length > 0,
  };

  const isPasswordValid = Object.values(passwordRequirements).every(Boolean);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!passwordActual.trim()) {
      toast.error('Contraseña actual requerida', {
        description: 'Debes ingresar tu contraseña actual.',
      });
      return;
    }

    if (!isPasswordValid) {
      toast.error('Contraseña no válida', {
        description: 'Verifica que tu nueva contraseña cumpla todos los requisitos.',
      });
      return;
    }

    setLoading(true);

    try {
      const response = await auth.cambiarPassword(passwordActual, passwordNuevo);

      if (response.ok) {
        toast.success('¡Contraseña actualizada exitosamente!', {
          description: 'Tu contraseña ha sido cambiada correctamente.',
        });
        
        // Actualizar el usuario en localStorage si el backend devolvió el usuario actualizado
        if (response.usuario) {
          localStorage.setItem('user_data', JSON.stringify(response.usuario));
        }
        
        onSuccess();
      } else {
        const msg = response.message || 'Error al cambiar la contraseña';
        
        // Mensajes de error más específicos
        if (msg.toLowerCase().includes('actual') && (msg.toLowerCase().includes('incorrecta') || msg.toLowerCase().includes('inválida'))) {
          toast.error('Contraseña actual incorrecta', {
            description: 'La contraseña actual que ingresaste no es correcta.',
          });
        } else if (msg.toLowerCase().includes('misma') || msg.toLowerCase().includes('igual')) {
          toast.error('Contraseña duplicada', {
            description: 'La nueva contraseña debe ser diferente a la actual.',
          });
        } else {
          toast.error('Error al cambiar contraseña', { description: msg });
        }
      }
    } catch (error) {
      toast.error('Error inesperado', {
        description: 'Ocurrió un problema al cambiar la contraseña. Intenta nuevamente.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        padding: '20px',
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        style={{
          backgroundColor: '#fff',
          width: '100%',
          maxWidth: '540px',
          borderRadius: 0,
          boxShadow: '0 10px 50px rgba(0,0,0,0.3)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            backgroundColor: '#06b6d4',
            padding: '24px 32px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              backgroundColor: 'rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Lock style={{ width: 24, height: 24, color: '#fff' }} strokeWidth={2} />
          </div>
          <div>
            <h2
              style={{
                fontSize: '1.3rem',
                fontWeight: 700,
                color: '#fff',
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
              }}
            >
              Cambio de Contraseña Obligatorio
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>
              Primer inicio de sesión
            </p>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '32px' }}>
          {/* Welcome message */}
          <div
            style={{
              backgroundColor: '#ecfeff',
              border: '1.5px solid #06b6d4',
              padding: '16px',
              marginBottom: '28px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <AlertCircle
                style={{ width: 18, height: 18, color: '#0891b2', flexShrink: 0, marginTop: 2 }}
              />
              <div>
                <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0e7490', lineHeight: 1.4 }}>
                  Bienvenido/a, {userName}
                </p>
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: '#155e75',
                    marginTop: 6,
                    lineHeight: 1.5,
                  }}
                >
                  Este es tu primer inicio de sesión. Por seguridad, debes cambiar tu contraseña
                  temporal por una nueva antes de continuar.
                </p>
              </div>
            </div>
          </div>

          {/* Formulario */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Contraseña actual */}
            <div>
              <label
                htmlFor="currentPassword"
                style={{
                  display: 'block',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#374151',
                  marginBottom: 8,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                }}
              >
                Contraseña actual (temporal)
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="currentPassword"
                  type={showCurrentPwd ? 'text' : 'password'}
                  value={passwordActual}
                  onChange={(e) => setPasswordActual(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Ingresa tu contraseña temporal"
                  style={{
                    width: '100%',
                    padding: '13px 46px 13px 16px',
                    fontSize: '0.9rem',
                    border: '1.5px solid #d1d5db',
                    borderRadius: 0,
                    outline: 'none',
                    backgroundColor: '#f9fafb',
                    color: '#111827',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.15s, background-color 0.15s',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#06b6d4';
                    e.target.style.backgroundColor = '#fff';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#d1d5db';
                    e.target.style.backgroundColor = '#f9fafb';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPwd((v) => !v)}
                  tabIndex={-1}
                  style={{
                    position: 'absolute',
                    right: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#9ca3af',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showCurrentPwd ? (
                    <EyeOff style={{ width: 17, height: 17 }} />
                  ) : (
                    <Eye style={{ width: 17, height: 17 }} />
                  )}
                </button>
              </div>
            </div>

            {/* Nueva contraseña */}
            <div>
              <label
                htmlFor="newPassword"
                style={{
                  display: 'block',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#374151',
                  marginBottom: 8,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                }}
              >
                Nueva contraseña
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="newPassword"
                  type={showNewPwd ? 'text' : 'password'}
                  value={passwordNuevo}
                  onChange={(e) => setPasswordNuevo(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="Ingresa tu nueva contraseña"
                  style={{
                    width: '100%',
                    padding: '13px 46px 13px 16px',
                    fontSize: '0.9rem',
                    border: '1.5px solid #d1d5db',
                    borderRadius: 0,
                    outline: 'none',
                    backgroundColor: '#f9fafb',
                    color: '#111827',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.15s, background-color 0.15s',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#06b6d4';
                    e.target.style.backgroundColor = '#fff';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#d1d5db';
                    e.target.style.backgroundColor = '#f9fafb';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((v) => !v)}
                  tabIndex={-1}
                  style={{
                    position: 'absolute',
                    right: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#9ca3af',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showNewPwd ? (
                    <EyeOff style={{ width: 17, height: 17 }} />
                  ) : (
                    <Eye style={{ width: 17, height: 17 }} />
                  )}
                </button>
              </div>
            </div>

            {/* Confirmar contraseña */}
            <div>
              <label
                htmlFor="confirmPassword"
                style={{
                  display: 'block',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#374151',
                  marginBottom: 8,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                }}
              >
                Confirmar nueva contraseña
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="confirmPassword"
                  type={showConfirmPwd ? 'text' : 'password'}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="Confirma tu nueva contraseña"
                  style={{
                    width: '100%',
                    padding: '13px 46px 13px 16px',
                    fontSize: '0.9rem',
                    border: '1.5px solid #d1d5db',
                    borderRadius: 0,
                    outline: 'none',
                    backgroundColor: '#f9fafb',
                    color: '#111827',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.15s, background-color 0.15s',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#06b6d4';
                    e.target.style.backgroundColor = '#fff';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#d1d5db';
                    e.target.style.backgroundColor = '#f9fafb';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd((v) => !v)}
                  tabIndex={-1}
                  style={{
                    position: 'absolute',
                    right: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#9ca3af',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showConfirmPwd ? (
                    <EyeOff style={{ width: 17, height: 17 }} />
                  ) : (
                    <Eye style={{ width: 17, height: 17 }} />
                  )}
                </button>
              </div>
            </div>

            {/* Requisitos de contraseña */}
            {passwordNuevo.length > 0 && (
              <div
                style={{
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  padding: '14px 16px',
                }}
              >
                <p
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: '#374151',
                    marginBottom: 10,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                  }}
                >
                  Requisitos de seguridad
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <RequirementItem
                    label="Al menos 8 caracteres"
                    met={passwordRequirements.length}
                  />
                  <RequirementItem
                    label="Una letra mayúscula"
                    met={passwordRequirements.uppercase}
                  />
                  <RequirementItem
                    label="Una letra minúscula"
                    met={passwordRequirements.lowercase}
                  />
                  <RequirementItem label="Un número" met={passwordRequirements.number} />
                  {passwordConfirm.length > 0 && (
                    <RequirementItem
                      label="Las contraseñas coinciden"
                      met={passwordRequirements.match}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Botón submit */}
            <button
              type="submit"
              disabled={loading || !isPasswordValid}
              style={{
                marginTop: 4,
                width: '100%',
                padding: '15px',
                backgroundColor: loading || !isPasswordValid ? '#a5f3fc' : '#06b6d4',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.9rem',
                letterSpacing: '0.02em',
                border: 'none',
                borderRadius: 0,
                cursor: loading || !isPasswordValid ? 'not-allowed' : 'pointer',
                opacity: loading || !isPasswordValid ? 0.6 : 1,
                transition: 'background-color 0.15s, opacity 0.15s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
              }}
              onMouseEnter={(e) => {
                if (!loading && isPasswordValid)
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#0891b2';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.backgroundColor =
                  loading || !isPasswordValid ? '#a5f3fc' : '#06b6d4';
              }}
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin"
                    style={{ width: 17, height: 17 }}
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z"
                    />
                  </svg>
                  Cambiando contraseña…
                </>
              ) : (
                <>
                  <Lock style={{ width: 15, height: 15 }} strokeWidth={2.5} />
                  Cambiar contraseña y continuar
                </>
              )}
            </button>
          </form>

          {/* Footer info */}
          <div
            style={{
              marginTop: 20,
              padding: '12px 14px',
              backgroundColor: '#fef3c7',
              border: '1px solid #fcd34d',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <AlertCircle
                style={{ width: 14, height: 14, color: '#d97706', flexShrink: 0, marginTop: 1 }}
              />
              <p style={{ fontSize: '0.72rem', color: '#92400e', lineHeight: 1.5 }}>
                Por tu seguridad, asegúrate de elegir una contraseña única que no hayas usado en
                otros sitios.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// Componente auxiliar para mostrar requisitos
function RequirementItem({ label, met }: { label: string; met: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div
        style={{
          width: 16,
          height: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: met ? '#06b6d4' : '#e5e7eb',
          transition: 'background-color 0.2s',
        }}
      >
        {met && <CheckCircle2 style={{ width: 12, height: 12, color: '#fff' }} strokeWidth={3} />}
      </div>
      <span
        style={{
          fontSize: '0.8rem',
          color: met ? '#0891b2' : '#6b7280',
          fontWeight: met ? 600 : 400,
          transition: 'color 0.2s',
        }}
      >
        {label}
      </span>
    </div>
  );
}
