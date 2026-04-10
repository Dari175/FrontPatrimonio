import { createBrowserRouter } from 'react-router';
import { Root } from './layouts/Root';
import { MainLayout } from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Muebles from './pages/Muebles';
import Computo from './pages/Computo';
import Balistico from './pages/Balistico';
import Inmuebles from './pages/Inmuebles';
import VehiculosRender from './pages/VehiculosRender';
import Control from './pages/Control';
import Catalogo from './pages/Catalogo';
import AdminPanel from './pages/AdminPanel';
import Debug from './pages/Debug';
import NotFound from './pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Root,
    children: [
      // Ruta pública
      { path: 'login', Component: Login },

      // Layout protegido — ruta SIN path (pathless layout route)
      // No interfiere con el path matching del padre '/'
      {
        Component: MainLayout,
        children: [
          { index: true, Component: Dashboard },
          { path: 'muebles', Component: Muebles },
          { path: 'computo', Component: Computo },
          { path: 'balistico', Component: Balistico },
          { path: 'inmuebles', Component: Inmuebles },
          { path: 'vehiculos', Component: VehiculosRender },
          { path: 'control', Component: Control },
          { path: 'catalogo', Component: Catalogo },
          { path: 'admin', Component: AdminPanel },
          { path: 'debug', Component: Debug },
        ],
      },

      // 404
      { path: '*', Component: NotFound },
    ],
  },
]);