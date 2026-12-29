import { Routes } from '@angular/router';

import { Pendiente } from './componentes/comunes/pendiente';
import { SinPermiso } from './componentes/comunes/sin-permiso';
import { Estructura } from './componentes/estructura/estructura';
import { RegistroLote } from './componentes/inventario/registro-lote';
import { OPCIONES } from './opciones';
import { conRolPermitido, soloBodeguero, soloGerente } from './servicios/rol.guard';
import { conSesionIniciada, sinSesionIniciada } from './servicios/sesion.guard';

export const routes: Routes = [
  {
    path: 'inicio-sesion',
    title: 'Inicia sesión - FarmaRed',
    canActivate: [sinSesionIniciada],
    loadComponent: () =>
      import('./componentes/autenticacion/inicio-sesion/inicio-sesion').then((m) => m.InicioSesion),
  },
  {
    path: '',
    component: Estructura,
    canActivate: [conSesionIniciada],
    canActivateChild: [conSesionIniciada],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'FarmaRed',
        loadComponent: () => import('./componentes/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'sin-permiso',
        title: 'Sin permiso - FarmaRed',
        component: SinPermiso,
      },
      {
        // Pantallas de cada rol. Los roles se definen en OPCIONES
        path: '',
        canActivateChild: [conRolPermitido],
        children: [
          {
            path: 'nueva-venta',
            title: 'Nueva venta - FarmaRed',
            loadComponent: () =>
              import('./componentes/ventas/nueva-venta/nueva-venta').then((m) => m.NuevaVenta),
          },
          {
            path: 'cierre-turno',
            title: 'Cierre de turno - FarmaRed',
            loadComponent: () =>
              import('./componentes/caja-reportes/cierre-turno').then((m) => m.CierreTurno),
          },
          {
            path: 'ventas',
            title: 'Ventas - FarmaRed',
            loadComponent: () => import('./componentes/ventas/ventas').then((m) => m.Ventas),
          },
          {
            path: 'lotes',
            title: 'Registrar lote - FarmaRed',
            component: RegistroLote,
          },
          {
            path: 'alertas',
            title: 'Alertas - FarmaRed',
            loadComponent: () => import('./componentes/inventario/alertas').then((m) => m.Alertas),
          },
          {
            path: 'existencias',
            title: 'Existencias - FarmaRed',
            loadComponent: () =>
              import('./componentes/inventario/existencias').then((m) => m.Existencias),
          },
          {
            path: 'productos',
            title: 'Productos - FarmaRed',
            loadComponent: () =>
              import('./componentes/catalogo/productos/productos').then((m) => m.Productos),
          },
          {
            path: 'productos/nuevo',
            title: 'Registrar producto - FarmaRed',
            loadComponent: () =>
              import('./componentes/catalogo/formulario-producto/formulario-producto').then(
                (m) => m.FormularioProducto,
              ),
          },
          {
            path: 'productos/:id/modificar',
            title: 'Modificar producto - FarmaRed',
            loadComponent: () =>
              import('./componentes/catalogo/formulario-producto/formulario-producto').then(
                (m) => m.FormularioProducto,
              ),
          },
          {
            path: 'proveedores',
            title: 'Proveedores - FarmaRed',
            loadComponent: () =>
              import('./componentes/catalogo/proveedores/proveedores').then((m) => m.Proveedores),
          },
          {
            path: 'proveedores/nuevo',
            title: 'Registrar proveedor - FarmaRed',
            loadComponent: () =>
              import('./componentes/catalogo/formulario-proveedor/formulario-proveedor').then(
                (m) => m.FormularioProveedor,
              ),
          },
          {
            path: 'sucursales',
            title: 'Sucursales - FarmaRed',
            loadComponent: () =>
              import('./componentes/catalogo/sucursales/sucursales').then((m) => m.Sucursales),
          },
          {
            path: 'sucursales/nueva',
            title: 'Registrar sucursal - FarmaRed',
            loadComponent: () =>
              import('./componentes/catalogo/formulario-sucursal/formulario-sucursal').then(
                (m) => m.FormularioSucursal,
              ),
          },
          {
            // El gerente solicita traslados; el bodeguero usa la ruta siguiente para enviarlos.
            path: 'traslados',
            title: 'Solicitar traslado - FarmaRed',
            canMatch: [soloGerente],
            loadComponent: () =>
              import('./componentes/traslados/solicitud-traslado').then((m) => m.SolicitudTraslado),
          },
          {
            path: 'traslados',
            title: 'Enviar traslados - FarmaRed',
            canMatch: [soloBodeguero],
            loadComponent: () =>
              import('./componentes/traslados/envios-traslados').then((m) => m.EnviosTraslados),
          },
          {
            path: 'traslados/solicitudes',
            title: 'Solicitudes recibidas - FarmaRed',
            canMatch: [soloGerente],
            loadComponent: () =>
              import('./componentes/traslados/solicitudes-recibidas').then(
                (m) => m.SolicitudesRecibidas,
              ),
          },
          {
            // Los demás roles no pasan por la ruta anterior
            path: 'traslados/solicitudes',
            redirectTo: '/sin-permiso',
          },
          {
            path: 'traslados/recepciones',
            title: 'Recibir traslados - FarmaRed',
            canMatch: [soloBodeguero],
            loadComponent: () =>
              import('./componentes/traslados/recepcion-traslados').then(
                (m) => m.RecepcionTraslados,
              ),
          },
          {
            // Los demas roles no pasan por la ruta anterior
            path: 'traslados/recepciones',
            redirectTo: '/sin-permiso',
          },
          {
            path: 'usuarios',
            title: 'Usuarios - FarmaRed',
            loadComponent: () =>
              import('./componentes/autenticacion/usuarios/usuarios').then((m) => m.Usuarios),
          },
          {
            path: 'usuarios/:id/modificar',
            title: 'Modificar usuario - FarmaRed',
            loadComponent: () =>
              import('./componentes/autenticacion/formulario-usuario/formulario-usuario').then(
                (m) => m.FormularioUsuario,
              ),
          },
          {
            path: 'usuarios/nuevo',
            title: 'Registrar usuario - FarmaRed',
            loadComponent: () =>
              import('./componentes/autenticacion/formulario-usuario/formulario-usuario').then(
                (m) => m.FormularioUsuario,
              ),
          },
          {
            path: 'reportes/productos-mas-vendidos',
            title: 'Productos más vendidos - FarmaRed',
            loadComponent: () =>
              import('./componentes/reportes/productos-mas-vendidos').then(
                (m) => m.ReporteProductosMasVendidos,
              ),
          },
          {
            path: 'reportes/ventas',
            title: 'Ventas por sucursal y fechas - FarmaRed',
            loadComponent: () =>
              import('./componentes/reportes/ventas-por-sucursal').then(
                (m) => m.ReporteVentasPorSucursal,
              ),
          },
          {
            path: 'reportes/traslados',
            title: 'Traslados pendientes - FarmaRed',
            loadComponent: () =>
              import('./componentes/reportes/traslados-pendientes').then(
                (m) => m.ReporteTrasladosPendientes,
              ),
          },
          {
            path: 'reportes/lotes-por-vencer',
            title: 'Lotes por vencer - FarmaRed',
            loadComponent: () =>
              import('./componentes/reportes/lotes-por-vencer').then(
                (m) => m.ReporteLotesPorVencer,
              ),
          },
          {
            path: 'reportes',
            pathMatch: 'full',
            title: 'Reportes - FarmaRed',
            loadComponent: () => import('./componentes/reportes/reportes').then((m) => m.Reportes),
          },
          ...OPCIONES.map((opcion) => ({
            path: opcion.ruta.slice(1),
            title: `${opcion.texto} - FarmaRed`,
            data: { opcion },
            component: Pendiente,
          })),
        ],
      },
      {
        path: 'guia-visual',
        title: 'Guía visual - FarmaRed',
        loadComponent: () =>
          import('./componentes/guia-visual/guia-visual').then((m) => m.GuiaVisual),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
