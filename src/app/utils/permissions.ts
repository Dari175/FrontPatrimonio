/**
 * Sistema de Permisos Basado en Backend
 * ======================================
 * 
 * El frontend NO calcula permisos.
 * Solo interpreta el array de permisos que viene del backend.
 * 
 * Estructura del usuario:
 * {
 *   permisos: [
 *     { modulo: "usuarios", acciones: ["crear", "leer", "editar", "eliminar"] },
 *     { modulo: "muebles", acciones: ["leer"] },
 *     ...
 *   ]
 * }
 */

import type { User } from '../services/auth';

/**
 * Verifica si un usuario puede realizar una acción en un módulo específico
 * 
 * @param user - Usuario autenticado
 * @param modulo - Nombre del módulo (ej: "usuarios", "muebles", "computo")
 * @param accion - Acción a verificar (ej: "crear", "leer", "editar", "eliminar")
 * @returns true si el usuario tiene permiso, false en caso contrario
 * 
 * @example
 * // Verificar si puede ver el módulo de usuarios
 * puede(user, "usuarios", "leer")
 * 
 * // Verificar si puede crear muebles
 * puede(user, "muebles", "crear")
 * 
 * // Verificar si puede eliminar vehículos
 * puede(user, "vehiculos", "eliminar")
 */
export function puede(
  user: User | null | undefined,
  modulo: string,
  accion: string
): boolean {
  if (!user) {
    console.log('❌ [puede] No hay usuario');
    return false;
  }
  
  console.log(`🔍 [puede] Verificando: modulo="${modulo}", accion="${accion}"`);
  console.log(`🔍 [puede] user.nivel = ${user.nivel}`);
  console.log(`🔍 [puede] user.roles =`, user.roles?.map(r => r.nombre));
  console.log(`🔍 [puede] user.permisos =`, user.permisos);
  
  // ADMINISTRADOR: Verificar si tiene rol con nivel 1 o rol llamado "ADMIN"
  const esAdmin = user.roles?.some(r => r.nivel === 1 || r.nombre === 'ADMIN');
  
  if (esAdmin) {
    console.log('✅ [puede] Usuario ADMIN (nivel 1 en rol) - ACCESO TOTAL');
    return true;
  }
  
  // Verificar en el array de permisos que viene del backend
  const tienePermiso = user.permisos?.some(
    (p) => p.modulo === modulo && p.acciones.includes(accion)
  ) ?? false;
  
  console.log(`${tienePermiso ? '✅' : '❌'} [puede] Resultado: ${tienePermiso}`);
  
  return tienePermiso;
}

/**
 * Verifica si un usuario tiene acceso a un módulo (puede leerlo)
 */
export function puedeVerModulo(user: User | null | undefined, modulo: string): boolean {
  return puede(user, modulo, 'leer');
}

/**
 * Verifica si un usuario puede crear en un módulo
 */
export function puedeCrear(user: User | null | undefined, modulo: string): boolean {
  return puede(user, modulo, 'crear');
}

/**
 * Verifica si un usuario puede editar en un módulo
 */
export function puedeEditar(user: User | null | undefined, modulo: string): boolean {
  return puede(user, modulo, 'editar');
}

/**
 * Verifica si un usuario puede eliminar en un módulo
 */
export function puedeEliminar(user: User | null | undefined, modulo: string): boolean {
  return puede(user, modulo, 'eliminar');
}

/**
 * Obtiene todos los módulos a los que el usuario tiene acceso (puede leer)
 */
export function getModulosVisibles(user: User | null | undefined): string[] {
  if (!user) return [];
  
  // Administrador ve todos los módulos (verificar nivel en roles)
  const esAdmin = user.roles?.some(r => r.nivel === 1 || r.nombre === 'ADMIN');
  
  if (esAdmin) {
    return [
      'dashboard',
      'usuarios',
      'roles',
      'muebles',
      'computo',
      'balistico',
      'inmuebles',
      'vehiculos',
      'control',
      'catalogo',
    ];
  }
  
  // Retornar módulos donde tiene permiso de "leer"
  return user.permisos
    ?.filter((p) => p.acciones.includes('leer'))
    .map((p) => p.modulo) ?? [];
}

/**
 * Cuenta cuántos módulos de inventario tiene asignados el usuario
 */
export function contarModulosInventario(user: User | null | undefined): number {
  if (!user) return 0;
  
  // Administrador tiene todos (verificar nivel en roles)
  const esAdmin = user.roles?.some(r => r.nivel === 1 || r.nombre === 'ADMIN');
  
  if (esAdmin) return 7;
  
  const modulosInventario = [
    'muebles',
    'computo',
    'balistico',
    'inmuebles',
    'vehiculos',
    'control',
    'catalogo',
  ];
  
  return user.permisos?.filter(
    (p) => modulosInventario.includes(p.modulo) && p.acciones.includes('leer')
  ).length ?? 0;
}