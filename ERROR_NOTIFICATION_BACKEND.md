# Sistema de Notificación de Errores Críticos

## 📧 Configuración del Backend

El frontend está configurado para enviar notificaciones de errores críticos al correo:
**patrimonioatotonilcoti@gmail.com**

### Endpoint Requerido en el Backend

El backend necesita crear el siguiente endpoint para recibir las notificaciones de errores:

```
POST https://patrimonio-gateway.onrender.com/api/error-report
```

### Request Body

```json
{
  "email": "patrimonioatotonilcoti@gmail.com",
  "subject": "🚨 Error Crítico en Sistema de Patrimonio",
  "error": {
    "timestamp": "2026-04-09T20:30:00.000Z",
    "message": "No se pudo conectar con el servidor de autenticación",
    "stack": "Error: No se pudo conectar...\n  at AuthService.fetchAuth...",
    "componentStack": "at ErrorBoundary\n  at App\n  at AuthProvider...",
    "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)...",
    "url": "https://app.example.com/admin"
  }
}
```

### Ejemplo de Implementación en Node.js/Express

```javascript
// routes/errorReport.js
const nodemailer = require('nodemailer');

// Configurar transporter de nodemailer (ejemplo con Gmail)
const transporter = nodemailer.createTransporter({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD, // App Password de Gmail
  },
});

router.post('/api/error-report', async (req, res) => {
  try {
    const { email, subject, error } = req.body;

    // Formatear el error para el correo
    const htmlContent = `
      <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #dc2626; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0;">🚨 Error Crítico Detectado</h1>
          </div>
          <div style="background-color: #f3f4f6; padding: 20px;">
            <h2>Detalles del Error</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Fecha y Hora:</strong></td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(error.timestamp).toLocaleString('es-MX')}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>URL:</strong></td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${error.url}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Navegador:</strong></td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${error.userAgent}</td>
              </tr>
            </table>

            <h3>Mensaje de Error:</h3>
            <pre style="background-color: #fee2e2; padding: 15px; border-radius: 4px; overflow-x: auto;">${error.message}</pre>

            <h3>Stack Trace:</h3>
            <pre style="background-color: white; padding: 15px; border-radius: 4px; overflow-x: auto; font-size: 12px;">${error.stack || 'No disponible'}</pre>

            ${error.componentStack ? `
            <h3>Component Stack:</h3>
            <pre style="background-color: white; padding: 15px; border-radius: 4px; overflow-x: auto; font-size: 12px;">${error.componentStack}</pre>
            ` : ''}
          </div>
          <div style="background-color: #1f2937; color: white; padding: 15px; text-align: center; border-radius: 0 0 8px 8px;">
            <p style="margin: 0;">Sistema de Gestión de Patrimonio</p>
            <p style="margin: 5px 0 0 0; font-size: 12px;">Municipio de Atotonilco El Alto</p>
          </div>
        </body>
      </html>
    `;

    // Enviar el correo
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: subject,
      html: htmlContent,
    });

    res.json({ ok: true, message: 'Notificación enviada correctamente' });
  } catch (error) {
    console.error('Error al enviar notificación:', error);
    res.status(500).json({ ok: false, message: 'Error al enviar notificación' });
  }
});

module.exports = router;
```

### Variables de Entorno Necesarias

Agregar al archivo `.env` del backend:

```env
EMAIL_USER=tu-correo@gmail.com
EMAIL_PASSWORD=tu-app-password-de-gmail
```

### Cómo Obtener App Password de Gmail

1. Ve a tu cuenta de Google
2. Seguridad → Verificación en 2 pasos (debe estar activada)
3. Contraseñas de aplicaciones
4. Genera una nueva contraseña para "Aplicación de correo"
5. Usa esa contraseña en `EMAIL_PASSWORD`

## 🎯 Comportamiento del Frontend

### Cuando Ocurre un Error Crítico:

1. ✅ El ErrorBoundary captura el error
2. ✅ Se muestra una pantalla amigable al usuario
3. ✅ Se envía automáticamente un correo a `patrimonioatotonilcoti@gmail.com`
4. ✅ El usuario puede:
   - Ver detalles técnicos (colapsable)
   - Reintentar (recarga la página)
   - Ir al inicio
   - Ver sugerencias de solución

### Errores que NO Trunquen la Aplicación:

El sistema ahora maneja gracefully estos errores:
- ❌ Fallo de conexión al servidor de autenticación
- ❌ Error al validar sesión
- ❌ Timeout en peticiones de auth
- ❌ Error al refrescar usuario

En estos casos:
- Se muestra un toast informativo
- Se usa información en caché si está disponible
- La aplicación continúa funcionando

## 🔧 Testing

Para probar que funciona:

1. Forzar un error en desarrollo:
```javascript
// En cualquier componente
throw new Error('Test de error crítico');
```

2. Verificar:
   - Se muestra la pantalla amigable
   - Se envía el correo a patrimonioatotonilcoti@gmail.com
   - Los detalles técnicos son correctos

## 📝 Notas Importantes

- El endpoint `/api/error-report` es **opcional** - si no existe, el frontend solo mostrará la pantalla amigable sin enviar correo
- Los errores se registran en la consola del navegador incluso si el envío falla
- La aplicación nunca se "trunquea" completamente - siempre muestra una interfaz funcional

---

**Sistema de Gestión de Patrimonio • Municipio de Atotonilco El Alto**
