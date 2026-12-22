import { Component, signal } from '@angular/core';

import { Aviso } from '../comunes/aviso';
import { Campo } from '../comunes/campo';
import { Confirmacion } from '../comunes/confirmacion';
import { Dibujo, Ilustracion, Tono } from '../comunes/ilustracion';
import { Vitrina } from '../comunes/vitrina';

/** Pantalla de ejemplo con todas las piezas del diseño, para reutilizarlas en cada módulo. */
@Component({
  selector: 'app-guia-visual',
  imports: [Aviso, Campo, Confirmacion, Ilustracion, Vitrina],
  templateUrl: './guia-visual.html',
  styleUrl: './guia-visual.css',
})
export class GuiaVisual {
  protected readonly colores = [
    { nombre: 'Petróleo', valor: '#0b5d5b', uso: 'Títulos y botones' },
    { nombre: 'Verde farmacia', valor: '#12857a', uso: 'Estados activos' },
    { nombre: 'Menta', valor: '#6ccbb0', uso: 'Líneas sobre petróleo' },
    { nombre: 'Menta claro', valor: '#e9f7f2', uso: 'Fondos suaves' },
    { nombre: 'Coral', valor: '#f2705b', uso: 'Errores y dibujos' },
    { nombre: 'Gris', valor: '#5b6b6e', uso: 'Texto secundario' },
  ];
  protected readonly dibujos: { dibujo: Dibujo; tono: Tono; escala: number }[] = [
    { dibujo: 'caja', tono: 'coral', escala: 1 },
    { dibujo: 'frasco', tono: 'verde', escala: 1 },
    { dibujo: 'jarabe', tono: 'petroleo', escala: 1 },
    { dibujo: 'tubo', tono: 'menta', escala: 1 },
    { dibujo: 'gel', tono: 'agua', escala: 1 },
    { dibujo: 'blister', tono: 'verde', escala: 1 },
    { dibujo: 'sobre', tono: 'coral', escala: 1 },
    { dibujo: 'proveedor', tono: 'menta', escala: 1 },
    { dibujo: 'persona', tono: 'verde', escala: 1 },
    { dibujo: 'sucursal', tono: 'verde', escala: 0.5 },
    { dibujo: 'venta', tono: 'coral', escala: 1 },
    { dibujo: 'recibo', tono: 'petroleo', escala: 1 },
    { dibujo: 'traslado', tono: 'menta', escala: 1 },
    { dibujo: 'alerta', tono: 'coral', escala: 1 },
    { dibujo: 'reporte', tono: 'verde', escala: 1 },
  ];
  protected readonly resultado = signal('');
}
