import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface ReporteDisponible {
  nombre: string;
  descripcion: string;
  ruta?: string;
}

@Component({
  selector: 'app-reportes',
  imports: [RouterLink],
  templateUrl: './reportes.html',
  styles: `
    .lista-reportes {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
      gap: 1rem;
    }
    .reporte {
      display: grid;
      align-content: start;
      gap: 0.75rem;
      min-height: 10rem;
      padding: 1.25rem;
      color: inherit;
      background: #fff;
      border: 1px solid var(--borde);
      border-radius: var(--redondeo-panel);
      text-decoration: none;
    }
    a.reporte:hover,
    a.reporte:focus-visible {
      border-color: var(--petroleo);
      box-shadow: 0 0 0 2px var(--petroleo);
    }
    .reporte h2,
    .reporte p {
      margin: 0;
    }
    .disponibilidad {
      align-self: end;
      color: var(--petroleo);
      font-weight: 700;
    }
    .no-disponible {
      color: var(--gris);
      background: var(--menta-claro);
    }
  `,
})
export class Reportes {
  protected readonly reportes: ReporteDisponible[] = [
    {
      nombre: 'Traslados',
      descripcion: 'Consulta traslados por estado y fecha de última actualización, y revisa su historial.',
      ruta: '/reportes/traslados',
    },
    {
      nombre: 'Ventas por sucursal y fechas',
      descripcion: 'Compara las ventas realizadas en todas las sucursales durante un rango de fechas.',
      ruta: '/reportes/ventas',
    },
    {
      nombre: 'Productos más vendidos',
      descripcion: 'Identifica los productos con mayor movimiento en la cadena.',
      ruta: '/reportes/productos-mas-vendidos',
    },
    {
      nombre: 'Lotes por vencer',
      descripcion: 'Consulta los lotes próximos a vencer para dar seguimiento al inventario.',
      ruta: '/reportes/lotes-por-vencer',
    },
  ];
}
