import { useState } from 'react';
import { X, AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import { auth } from '../services/auth';
import { toast } from 'sonner';

interface PrivacyNoticeModalProps {
  userName: string;
  onAccept: () => void;
  onReject: () => void;
}

export function PrivacyNoticeModal({ userName, onAccept, onReject }: PrivacyNoticeModalProps) {
  const [loading, setLoading] = useState(false);
  const [showRejectWarning, setShowRejectWarning] = useState(false);

  const handleAccept = async () => {
    setLoading(true);
    try {
      const result = await auth.aceptarAvisoPrivacidad();
      
      if (result.ok) {
        toast.success('Aviso de privacidad aceptado correctamente');
        onAccept();
      } else {
        toast.error(result.message || 'Error al registrar la aceptación');
      }
    } catch (error) {
      toast.error('Error de conexión al registrar la aceptación');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectClick = () => {
    setShowRejectWarning(true);
  };

  const handleConfirmReject = () => {
    onReject();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-md shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-gray-300">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b-2 border-gray-300 bg-gray-50">
          <div className="p-2 bg-cyan-600 rounded-sm">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-900 uppercase tracking-tight">
              Aviso de Privacidad Integral
            </h2>
            <p className="text-sm text-gray-600 mt-0.5">
              Sistema de Gestión de Bienes Patrimoniales
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {!showRejectWarning ? (
            <div className="space-y-6 text-gray-800">
              {/* Bienvenida */}
              <div className="bg-cyan-50 border-l-4 border-cyan-600 p-4">
                <p className="text-sm leading-relaxed">
                  Bienvenido(a), <strong>{userName}</strong>. Este es su primer acceso al sistema.
                  Para continuar, es necesario que acepte el presente Aviso de Privacidad conforme
                  a la normatividad vigente en materia de protección de datos personales.
                </p>
              </div>

              {/* I. Identidad y Domicilio */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  I. IDENTIDAD Y DOMICILIO DEL RESPONSABLE
                </h3>
                <p className="text-sm leading-relaxed">
                  La <strong>Presidencia Municipal de Atotonilco de Tula, Hidalgo</strong>, a través de la 
                  Secretaría Municipal en su Departamento de Patrimonio, con domicilio en 
                  <strong> Avenida Industrial sin número, Barrio de Boxfi, Código Postal 42980, 
                  Atotonilco de Tula, Hidalgo</strong>, dentro del Palacio Municipal, será responsable del 
                  tratamiento de los datos personales que se recaben a través del Sistema de Gestión 
                  de Bienes Patrimoniales, los cuales serán protegidos conforme a lo dispuesto por la 
                  Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado 
                  de Hidalgo y demás normatividad aplicable.
                </p>
              </section>

              {/* II. Finalidades */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  II. FINALIDADES DEL TRATAMIENTO DE DATOS PERSONALES
                </h3>
                <p className="text-sm font-semibold mb-2">Finalidades primarias:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Registro, control y administración de bienes muebles e inmuebles del Ayuntamiento.</li>
                  <li>Asignación, resguardo y control de responsables de bienes patrimoniales.</li>
                  <li>Elaboración de inventarios, resguardos y actas administrativas.</li>
                  <li>Seguimiento de movimientos de bienes (altas, bajas, transferencias, mantenimiento).</li>
                  <li>Control de auditorías internas y externas.</li>
                  <li>Cumplimiento de obligaciones legales, administrativas y de transparencia.</li>
                </ul>
                <p className="text-sm font-semibold mt-3 mb-2">Finalidades secundarias:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Generación de reportes estadísticos para mejora administrativa.</li>
                  <li>Optimización de procesos internos mediante herramientas digitales.</li>
                </ul>
                <p className="text-sm mt-2 text-gray-700 italic">
                  En caso de que no desee que sus datos personales sean tratados para estas 
                  finalidades secundarias, podrá manifestarlo a través de los medios indicados en este aviso.
                </p>
              </section>

              {/* III. Datos Recabados */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  III. DATOS PERSONALES RECABADOS
                </h3>
                <p className="text-sm mb-2">Para cumplir con las finalidades señaladas, se podrán recabar los siguientes datos:</p>
                
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold">Datos de identificación:</p>
                    <ul className="text-sm space-y-1 ml-5 list-disc">
                      <li>Nombre completo</li>
                      <li>CURP</li>
                      <li>RFC</li>
                      <li>Cargo o puesto</li>
                      <li>Área o dependencia de adscripción</li>
                    </ul>
                  </div>

                  <div>
                    <p className="text-sm font-semibold">Datos de contacto:</p>
                    <ul className="text-sm space-y-1 ml-5 list-disc">
                      <li>Teléfono</li>
                      <li>Correo electrónico institucional</li>
                      <li>Domicilio laboral</li>
                    </ul>
                  </div>

                  <div>
                    <p className="text-sm font-semibold">Datos laborales:</p>
                    <ul className="text-sm space-y-1 ml-5 list-disc">
                      <li>Número de empleado</li>
                      <li>Información de resguardo de bienes</li>
                      <li>Firmas de responsiva</li>
                    </ul>
                  </div>

                  <div>
                    <p className="text-sm font-semibold">Datos sensibles (en su caso):</p>
                    <ul className="text-sm space-y-1 ml-5 list-disc">
                      <li>Firma autógrafa o electrónica</li>
                      <li>Información relacionada con responsabilidades administrativas</li>
                    </ul>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-300 p-3 mt-3">
                  <p className="text-sm text-gray-800">
                    <strong>AVISO:</strong> No se recabarán datos personales sensibles adicionales sin su consentimiento expreso.
                  </p>
                </div>
              </section>

              {/* IV. Fundamento Legal */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  IV. FUNDAMENTO LEGAL
                </h3>
                <p className="text-sm mb-2">El tratamiento de los datos personales se realiza con fundamento en:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Artículos 6° Base A y 16° de la Constitución Política de los Estados Unidos Mexicanos.</li>
                  <li>Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados.</li>
                  <li>Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Hidalgo.</li>
                  <li>Ley Orgánica Municipal del Estado de Hidalgo.</li>
                  <li>Ley General de Responsabilidades Administrativas.</li>
                  <li>Normatividad aplicable en materia de control patrimonial y administración pública.</li>
                </ul>
              </section>

              {/* V. Transferencia */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  V. TRANSFERENCIA DE DATOS PERSONALES
                </h3>
                <p className="text-sm mb-2">Sus datos personales podrán ser transferidos a:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Tesorería Municipal.</li>
                  <li>Órgano Interno de Control / Contraloría.</li>
                  <li>Presidencia Municipal.</li>
                  <li>Auditorías estatales o federales.</li>
                  <li>Autoridades competentes cuando exista requerimiento legal.</li>
                </ul>
                <p className="text-sm mt-2 text-gray-700 italic">
                  No se realizarán transferencias que requieran su consentimiento, salvo aquellas previstas en la ley.
                </p>
              </section>

              {/* VI. Seguridad */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  VI. MECANISMOS DE SEGURIDAD
                </h3>
                <p className="text-sm mb-2">
                  El Departamento de Patrimonio implementa medidas de seguridad para garantizar 
                  la confidencialidad, integridad y disponibilidad de los datos personales:
                </p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li><strong>Técnicas:</strong> Sistemas digitales protegidos, autenticación mediante JWT Bearer Token, control de accesos.</li>
                  <li><strong>Administrativas:</strong> Roles, permisos y auditorías.</li>
                  <li><strong>Físicas:</strong> Resguardo de documentos.</li>
                  <li><strong>Digitales:</strong> Servidores, cifrado y control de sesiones.</li>
                </ul>
                <div className="bg-blue-50 border border-blue-300 p-3 mt-3">
                  <p className="text-sm text-gray-800">
                    <strong>Nota de Seguridad:</strong> Por motivos de seguridad, el sistema cerrará automáticamente 
                    su sesión después de 5 minutos de inactividad. Esto protege la información confidencial 
                    en caso de que olvide cerrar sesión manualmente.
                  </p>
                </div>
              </section>

              {/* VII. Derechos ARCO */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  VII. DERECHOS ARCO
                </h3>
                <p className="text-sm mb-2">Usted podrá ejercer sus derechos de:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li><strong>Acceso:</strong> Conocer qué datos personales tenemos sobre usted.</li>
                  <li><strong>Rectificación:</strong> Solicitar la corrección de su información.</li>
                  <li><strong>Cancelación:</strong> Solicitar que se eliminen sus datos.</li>
                  <li><strong>Oposición:</strong> Oponerse al tratamiento de sus datos.</li>
                </ul>

                <div className="bg-gray-50 border border-gray-300 p-3 mt-3 space-y-2">
                  <p className="text-sm"><strong>Unidad de Transparencia del Municipio</strong></p>
                  <p className="text-sm">Domicilio: Av. Industrial S/N, Barrio de Boxfi, Atotonilco de Tula, Hidalgo</p>
                  <p className="text-sm">Correo: transparencia-informatica@atotonilcodetula.gob.mx</p>
                  <p className="text-sm">Plataforma: https://www.plataformadetransparencia.org.mx</p>
                </div>

                <p className="text-sm mt-3">La solicitud deberá contener:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Nombre del titular</li>
                  <li>Medio de contacto</li>
                  <li>Identificación oficial</li>
                  <li>Descripción clara de la solicitud</li>
                </ul>
              </section>

              {/* VIII. Tecnologías */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  VIII. USO DE TECNOLOGÍAS EN EL SISTEMA
                </h3>
                <p className="text-sm mb-2">El sistema de gestión patrimonial podrá utilizar:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Cookies o identificadores de sesión</li>
                  <li>Tokens de autenticación (JWT Bearer)</li>
                  <li>Registros de acceso (logs)</li>
                  <li>Direcciones IP</li>
                </ul>
                <p className="text-sm mt-2 text-gray-700 italic">
                  Estos datos se utilizan únicamente para seguridad, control de acceso y funcionamiento del sistema.
                </p>
              </section>

              {/* IX. Cambios */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  IX. CAMBIOS AL AVISO DE PRIVACIDAD
                </h3>
                <p className="text-sm mb-2">El presente aviso podrá ser modificado por:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Cambios legales</li>
                  <li>Actualizaciones del sistema</li>
                  <li>Nuevas disposiciones administrativas</li>
                </ul>
                <p className="text-sm mt-2">
                  Las actualizaciones estarán disponibles en: <strong>www.atotonilcodetula.gob.mx</strong> o 
                  dentro del propio sistema.
                </p>
              </section>

              {/* X. Fecha */}
              <section>
                <h3 className="text-base font-bold text-gray-900 mb-2 border-b border-gray-300 pb-1">
                  X. FECHA DE ACTUALIZACIÓN
                </h3>
                <p className="text-sm">
                  Fecha de última actualización: <strong>26 de marzo de 2026</strong>
                </p>
              </section>

              {/* Desarrollo */}
              <section className="bg-gray-50 border border-gray-300 p-4">
                <h3 className="text-base font-bold text-gray-900 mb-2">
                  DESARROLLO DEL SISTEMA
                </h3>
                <p className="text-sm mb-2">Sistema desarrollado por:</p>
                <ul className="text-sm space-y-1 ml-5 list-disc">
                  <li>Arturo Darinel López Castillo</li>
                  <li>Brayam Gilberto López Morales</li>
                  <li>Juan Mateo Hernández de Luna</li>
                </ul>
              </section>

              {/* Warning final */}
              <div className="bg-amber-50 border-l-4 border-amber-600 p-4">
                <div className="flex gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-gray-800">
                    <p className="font-semibold mb-1">IMPORTANTE:</p>
                    <p>
                      Al aceptar este aviso de privacidad, confirma que ha leído, entendido y acepta 
                      los términos aquí descritos. La aceptación es obligatoria para poder utilizar el sistema.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8">
              <div className="bg-red-50 border-2 border-red-300 rounded-sm p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-sm">
                    <AlertCircle className="w-8 h-8 text-red-600" />
                  </div>
                  <h3 className="text-lg font-bold text-red-900 uppercase">
                    No se puede continuar sin aceptar
                  </h3>
                </div>
                
                <div className="space-y-3 text-gray-800 text-sm">
                  <p>
                    La aceptación del Aviso de Privacidad es <strong>obligatoria</strong> para poder 
                    acceder al sistema de gestión de bienes.
                  </p>
                  
                  <p>
                    Si no está de acuerdo con los términos del aviso de privacidad, 
                    se le negará el acceso al sistema y su sesión será cerrada.
                  </p>

                  <div className="bg-blue-50 border border-blue-300 p-4 mt-4">
                    <p className="font-semibold text-blue-900 mb-2">
                      ¿Tiene dudas o necesita más información?
                    </p>
                    <p className="text-sm">
                      Por favor, contacte a su superior inmediato o al área de Recursos Humanos 
                      para recibir orientación sobre el Aviso de Privacidad y sus derechos.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t-2 border-gray-300 flex items-center justify-between gap-3">
          {!showRejectWarning ? (
            <>
              <button
                onClick={handleRejectClick}
                disabled={loading}
                className="px-5 py-2.5 text-gray-700 bg-white border border-gray-400 hover:bg-gray-100 rounded-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                No acepto
              </button>
              <button
                onClick={handleAccept}
                disabled={loading}
                className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 border border-cyan-700"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Registrando...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Acepto el Aviso de Privacidad</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setShowRejectWarning(false)}
                className="px-5 py-2.5 text-gray-700 bg-white border border-gray-400 hover:bg-gray-100 rounded-sm transition-colors font-medium"
              >
                Volver al Aviso
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-sm font-medium transition-colors border border-red-700"
              >
                Confirmar y Cerrar Sesión
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
