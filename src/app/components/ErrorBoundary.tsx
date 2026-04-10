import { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Mail } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: any;
}

const NOTIFICATION_EMAIL = 'patrimonioatotonilcoti@gmail.com';
const GATEWAY_URL = 'https://patrimonio-gateway.onrender.com';

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  async componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error capturado por ErrorBoundary:', error, errorInfo);

    this.setState({
      error,
      errorInfo,
    });

    // Enviar notificación por correo
    this.sendErrorNotification(error, errorInfo);
  }

  async sendErrorNotification(error: Error, errorInfo: any) {
    try {
      const errorData = {
        timestamp: new Date().toISOString(),
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo?.componentStack,
        userAgent: navigator.userAgent,
        url: window.location.href,
      };

      // Intentar enviar al backend para que envíe el correo
      await fetch(`${GATEWAY_URL}/api/error-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: NOTIFICATION_EMAIL,
          subject: '🚨 Error Crítico en Sistema de Patrimonio',
          error: errorData,
        }),
      }).catch(() => {
        // Si falla el envío, al menos lo tenemos en consola
        console.warn('No se pudo enviar notificación de error al backend');
      });
    } catch (err) {
      console.error('Error al enviar notificación:', err);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-red-500 to-red-600 px-8 py-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <AlertTriangle className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-white mb-1">
                    ¡Ups! Algo salió mal
                  </h1>
                  <p className="text-red-100 text-sm">
                    Ocurrió un error inesperado en la aplicación
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="px-8 py-6 space-y-6">
              {/* Mensaje amigable */}
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-gray-800 text-sm leading-relaxed">
                  <strong>No te preocupes,</strong> nuestro equipo técnico ha sido notificado automáticamente
                  y está trabajando para solucionar este problema lo antes posible.
                </p>
              </div>

              {/* Notificación de correo */}
              <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl p-4">
                <Mail className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-blue-900">
                    <strong>Notificación enviada a:</strong>
                  </p>
                  <p className="text-sm text-blue-700 font-mono mt-1">
                    {NOTIFICATION_EMAIL}
                  </p>
                </div>
              </div>

              {/* Detalles técnicos (colapsable) */}
              <details className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <summary className="cursor-pointer text-sm font-semibold text-gray-700 hover:text-gray-900">
                  Ver detalles técnicos
                </summary>
                <div className="mt-4 space-y-2">
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Error:</p>
                    <p className="text-xs text-red-600 font-mono break-all">
                      {this.state.error?.message}
                    </p>
                  </div>
                  {this.state.error?.stack && (
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <p className="text-xs font-semibold text-gray-600 mb-1">Stack trace:</p>
                      <pre className="text-xs text-gray-700 font-mono overflow-x-auto whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
                        {this.state.error.stack}
                      </pre>
                    </div>
                  )}
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Hora del error:</p>
                    <p className="text-xs text-gray-700 font-mono">
                      {new Date().toLocaleString('es-MX')}
                    </p>
                  </div>
                </div>
              </details>

              {/* Acciones */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  onClick={this.handleReload}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors font-medium"
                >
                  <RefreshCw className="w-5 h-5" />
                  Reintentar
                </button>
                <button
                  onClick={this.handleGoHome}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
                >
                  <Home className="w-5 h-5" />
                  Ir al inicio
                </button>
              </div>

              {/* Sugerencias */}
              <div className="border-t border-gray-200 pt-4">
                <p className="text-xs text-gray-600 mb-3">
                  <strong>Mientras tanto, puedes intentar:</strong>
                </p>
                <ul className="text-xs text-gray-600 space-y-1.5 ml-4">
                  <li className="flex items-start gap-2">
                    <span className="text-cyan-600 font-bold">•</span>
                    <span>Recargar la página usando el botón "Reintentar"</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-cyan-600 font-bold">•</span>
                    <span>Limpiar la caché de tu navegador (Ctrl + Shift + R)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-cyan-600 font-bold">•</span>
                    <span>Verificar tu conexión a internet</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-cyan-600 font-bold">•</span>
                    <span>Contactar al equipo de soporte si el problema persiste</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 px-8 py-4 border-t border-gray-200">
              <p className="text-xs text-gray-500 text-center">
                Sistema de Gestión de Patrimonio • Municipio de Atotonilco El Alto
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
