import { Dibujo, Tono } from '../comunes/ilustracion';

/** El primero que coincide con el nombre o la presentación es el que se usa. */
const DIBUJOS: [RegExp, Dibujo][] = [
  [/jarabe|suspensi[oó]n/i, 'jarabe'],
  [/\bgel\b/i, 'gel'],
  [/crema|ung[uü]ento|tubo/i, 'tubo'],
  [/sobre/i, 'sobre'],
  [/c[aá]psula|bl[ií]ster/i, 'blister'],
  [/frasco/i, 'frasco'],
];

const TONOS: Tono[] = ['verde', 'coral', 'menta', 'agua'];

export function dibujoDe(producto: { nombre: string; presentacion: string }): Dibujo {
  const texto = `${producto.nombre} ${producto.presentacion}`;
  return DIBUJOS.find(([formato]) => formato.test(texto))?.[1] ?? 'caja';
}

/** Los productos de una misma categoría llevan el mismo color. */
export function tonoDe(producto: { categoria: string; activo?: boolean }): Tono {
  if (producto.activo === false) {
    return 'gris';
  }
  const letras = [...producto.categoria.trim().toLowerCase()];
  return TONOS[letras.reduce((suma, letra) => suma + letra.charCodeAt(0), 0) % TONOS.length];
}
