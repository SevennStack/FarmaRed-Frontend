import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';

import { ProductosService } from './productos.service';
import { ProveedoresService } from './proveedores.service';
import { SucursalesService } from './sucursales.service';
import { UsuariosService } from './usuarios.service';

export interface Resumen {
  /** Texto de cada opción del menú, por su ruta. */
  conteos: Record<string, string>;
  categorias: { nombre: string; total: number }[];
  personal: { sucursal: string; activos: number }[];
}

/** Cuenta los registros de los catálogos para el inicio del administrador general. */
@Injectable({ providedIn: 'root' })
export class ResumenService {
  private readonly productos = inject(ProductosService);
  private readonly proveedores = inject(ProveedoresService);
  private readonly sucursales = inject(SucursalesService);
  private readonly usuarios = inject(UsuariosService);

  consultar(): Observable<Resumen> {
    return forkJoin({
      productos: this.productos.consultar(),
      proveedores: this.proveedores.consultar(),
      sucursales: this.sucursales.consultar(),
      usuarios: this.usuarios.consultar(),
    }).pipe(
      map(({ productos, proveedores, sucursales, usuarios }) => {
        const totales = new Map<string, number>();
        for (const { categoria } of productos) {
          totales.set(categoria, (totales.get(categoria) ?? 0) + 1);
        }
        return {
          conteos: {
            '/productos': contar(productos, 'de baja', 'de baja'),
            '/proveedores': `${proveedores.length} en total`,
            '/sucursales': `${sucursales.length} en total`,
            '/usuarios': contar(usuarios, 'inactivo', 'inactivos'),
          },
          categorias: [...totales]
            .map(([nombre, total]) => ({ nombre, total }))
            .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre)),
          personal: sucursales.map(({ id, nombre }) => ({
            sucursal: nombre,
            activos: usuarios.filter((u) => u.activo && u.sucursalId === id).length,
          })),
        };
      }),
    );
  }
}

/** Por ejemplo, «13 activos, 1 inactivo». */
function contar(registros: { activo: boolean }[], inactivo: string, inactivos: string): string {
  const activos = registros.filter((registro) => registro.activo).length;
  const resto = registros.length - activos;
  const partes = [`${activos} ${activos === 1 ? 'activo' : 'activos'}`];
  if (resto) {
    partes.push(`${resto} ${resto === 1 ? inactivo : inactivos}`);
  }
  return partes.join(', ');
}
