import { HttpErrorResponse } from '@angular/common/http';

/** Forma en que la API responde un error. */
export interface ErrorApi {
  codigo: string;
  mensaje: string;
  /** Mensaje de cada campo no válido. */
  campos: Record<string, string>;
}

/** Convierte cualquier falla de una solicitud en un error que se puede mostrar. */
export function leerError(falla: unknown): ErrorApi {
  if (falla instanceof HttpErrorResponse && falla.error?.mensaje) {
    return { campos: {}, ...falla.error };
  }
  return {
    codigo: 'SIN_CONEXION',
    mensaje: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    campos: {},
  };
}
