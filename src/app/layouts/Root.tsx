import { Outlet } from 'react-router';

/**
 * Componente raíz del router.
 * AuthProvider y Toaster están en App.tsx, por encima de RouterProvider,
 * garantizando que el contexto esté disponible para TODOS los componentes
 * del árbol incluido el ErrorBoundary por defecto de React Router.
 */
export function Root() {
  return <Outlet />;
}