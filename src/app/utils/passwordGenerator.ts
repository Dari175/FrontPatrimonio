/**
 * Utilidad para generar contraseñas seguras dinámicas
 */

const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SPECIAL = '!@#$%&*-_+=?';

/**
 * Genera una contraseña segura aleatoria
 * @param length - Longitud de la contraseña (mínimo 8, por defecto 12)
 * @param options - Opciones de configuración
 * @returns Contraseña generada
 */
export function generateSecurePassword(
  length: number = 12,
  options: {
    includeUppercase?: boolean;
    includeLowercase?: boolean;
    includeNumbers?: boolean;
    includeSpecial?: boolean;
  } = {}
): string {
  // Validar longitud mínima
  const finalLength = Math.max(8, length);

  // Opciones por defecto
  const {
    includeUppercase = true,
    includeLowercase = true,
    includeNumbers = true,
    includeSpecial = true,
  } = options;

  // Construir el conjunto de caracteres disponibles
  let charset = '';
  const requiredChars: string[] = [];

  if (includeUppercase) {
    charset += UPPERCASE;
    requiredChars.push(UPPERCASE[Math.floor(Math.random() * UPPERCASE.length)]);
  }

  if (includeLowercase) {
    charset += LOWERCASE;
    requiredChars.push(LOWERCASE[Math.floor(Math.random() * LOWERCASE.length)]);
  }

  if (includeNumbers) {
    charset += NUMBERS;
    requiredChars.push(NUMBERS[Math.floor(Math.random() * NUMBERS.length)]);
  }

  if (includeSpecial) {
    charset += SPECIAL;
    requiredChars.push(SPECIAL[Math.floor(Math.random() * SPECIAL.length)]);
  }

  // Si no hay caracteres disponibles, usar todos
  if (charset.length === 0) {
    charset = UPPERCASE + LOWERCASE + NUMBERS + SPECIAL;
    requiredChars.push(
      UPPERCASE[Math.floor(Math.random() * UPPERCASE.length)],
      LOWERCASE[Math.floor(Math.random() * LOWERCASE.length)],
      NUMBERS[Math.floor(Math.random() * NUMBERS.length)]
    );
  }

  // Generar caracteres aleatorios para completar la longitud
  const remainingLength = finalLength - requiredChars.length;
  const randomChars: string[] = [];

  for (let i = 0; i < remainingLength; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    randomChars.push(charset[randomIndex]);
  }

  // Combinar caracteres requeridos y aleatorios
  const allChars = [...requiredChars, ...randomChars];

  // Mezclar los caracteres usando Fisher-Yates shuffle
  for (let i = allChars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allChars[i], allChars[j]] = [allChars[j], allChars[i]];
  }

  return allChars.join('');
}

/**
 * Valida si una contraseña cumple con los requisitos de seguridad
 * @param password - Contraseña a validar
 * @returns Objeto con el resultado de la validación y detalles
 */
export function validatePassword(password: string): {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'medium' | 'strong';
} {
  const errors: string[] = [];

  // Validar longitud
  if (password.length < 8) {
    errors.push('La contraseña debe tener al menos 8 caracteres');
  }

  // Validar mayúsculas
  if (!/[A-Z]/.test(password)) {
    errors.push('Debe incluir al menos una letra mayúscula');
  }

  // Validar minúsculas
  if (!/[a-z]/.test(password)) {
    errors.push('Debe incluir al menos una letra minúscula');
  }

  // Validar números
  if (!/[0-9]/.test(password)) {
    errors.push('Debe incluir al menos un número');
  }

  // Calcular fuerza
  let strength: 'weak' | 'medium' | 'strong' = 'weak';
  if (errors.length === 0) {
    const hasSpecial = /[!@#$%&*\-_+=?]/.test(password);
    const isLong = password.length >= 12;

    if (isLong && hasSpecial) {
      strength = 'strong';
    } else if (password.length >= 10 || hasSpecial) {
      strength = 'medium';
    } else {
      strength = 'medium';
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    strength,
  };
}

/**
 * Genera una contraseña temporal para nuevos usuarios
 * Formato: PalabraAleatoria + Número + Símbolo
 * Ejemplo: Temporal2024$
 */
export function generateTemporaryPassword(): string {
  const words = [
    'Temporal', 'Acceso', 'Inicio', 'Prueba', 'Sistema',
    'Sesion', 'Usuario', 'Cuenta', 'Portal', 'Ingreso'
  ];
  
  const word = words[Math.floor(Math.random() * words.length)];
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 100);
  const symbols = ['!', '@', '#', '$', '%', '&', '*'];
  const symbol = symbols[Math.floor(Math.random() * symbols.length)];
  
  return `${word}${year}${random}${symbol}`;
}

/**
 * Copia texto al portapapeles
 * @param text - Texto a copiar
 * @returns Promise que se resuelve cuando se copia exitosamente
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback para navegadores antiguos
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const result = document.execCommand('copy');
      textArea.remove();
      return result;
    }
  } catch (error) {
    return false;
  }
}
