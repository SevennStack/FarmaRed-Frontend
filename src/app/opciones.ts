import { Dibujo, Tono } from './componentes/comunes/ilustracion';
import { Rol } from './servicios/autenticacion.service';

export interface Opcion {
  texto: string;
  ruta: string;
  roles: Rol[];
  dibujo: Dibujo;
  tono: Tono;
}

/** Opciones del menú y los roles que las usan (RN-11). */
export const OPCIONES: Opcion[] = [
  {
    texto: 'Productos',
    ruta: '/productos',
    roles: ['ADMINISTRADOR_GENERAL'],
    dibujo: 'frasco',
    tono: 'verde',
  },
  {
    texto: 'Proveedores',
    ruta: '/proveedores',
    roles: ['ADMINISTRADOR_GENERAL'],
    dibujo: 'proveedor',
    tono: 'menta',
  },
  {
    texto: 'Sucursales',
    ruta: '/sucursales',
    roles: ['ADMINISTRADOR_GENERAL'],
    dibujo: 'sucursal',
    tono: 'verde',
  },
  {
    texto: 'Usuarios',
    ruta: '/usuarios',
    roles: ['ADMINISTRADOR_GENERAL'],
    dibujo: 'persona',
    tono: 'petroleo',
  },
  {
    texto: 'Reportes',
    ruta: '/reportes',
    roles: ['ADMINISTRADOR_GENERAL'],
    dibujo: 'reporte',
    tono: 'coral',
  },
  { texto: 'Nueva venta', ruta: '/nueva-venta', roles: ['CAJERO'], dibujo: 'venta', tono: 'coral' },
  {
    texto: 'Cierre de turno',
    ruta: '/cierre-turno',
    roles: ['CAJERO'],
    dibujo: 'recibo',
    tono: 'verde',
  },
  {
    texto: 'Recepción de mercadería',
    ruta: '/recepcion',
    roles: ['BODEGUERO'],
    dibujo: 'proveedor',
    tono: 'menta',
  },
  { texto: 'Lotes', ruta: '/lotes', roles: ['BODEGUERO'], dibujo: 'caja', tono: 'coral' },
  {
    texto: 'Existencias',
    ruta: '/existencias',
    roles: ['GERENTE'],
    dibujo: 'frasco',
    tono: 'verde',
  },
  { texto: 'Alertas', ruta: '/alertas', roles: ['GERENTE'], dibujo: 'alerta', tono: 'coral' },
  { texto: 'Ventas', ruta: '/ventas', roles: ['GERENTE'], dibujo: 'recibo', tono: 'petroleo' },
  {
    texto: 'Traslados',
    ruta: '/traslados',
    roles: ['GERENTE', 'BODEGUERO'],
    dibujo: 'traslado',
    tono: 'menta',
  },
];

export const NOMBRES_DE_ROL: Record<Rol, string> = {
  ADMINISTRADOR_GENERAL: 'Administrador general',
  GERENTE: 'Gerente',
  CAJERO: 'Cajero',
  BODEGUERO: 'Bodeguero',
};

/** El color de la bata de cada rol en los dibujos. */
export const TONOS_DE_ROL: Record<Rol, Tono> = {
  ADMINISTRADOR_GENERAL: 'agua',
  GERENTE: 'petroleo',
  CAJERO: 'menta',
  BODEGUERO: 'coral',
};

export function opcionesDe(rol: Rol | undefined): Opcion[] {
  return OPCIONES.filter((opcion) => rol && opcion.roles.includes(rol));
}
