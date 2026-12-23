import { Rol, Sesion } from './servicios/autenticacion.service';

/** Solo para pruebas: deja una sesión guardada. Se llama antes de crear el componente. */
export function conSesion(rol: Rol): Sesion {
  const sesion: Sesion = {
    token: 'token',
    nombreCompleto: 'Juan Pérez',
    rol,
    sucursal: rol === 'ADMINISTRADOR_GENERAL' ? null : 'Centro',
  };
  sessionStorage.setItem('farmared.sesion', JSON.stringify(sesion));
  return sesion;
}
