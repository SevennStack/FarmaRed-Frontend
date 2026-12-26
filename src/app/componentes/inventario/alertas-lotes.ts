import { Component, inject, signal } from '@angular/core';

import { leerError } from '../../servicios/error-api';
import { AlertaLote, LotesService } from '../../servicios/lotes.service';
import { Aviso } from '../comunes/aviso';

/** Lotes con existencia de la sucursal del gerente que ya vencieron o vencen en 30 días o menos. */
@Component({
  selector: 'app-alertas-lotes',
  imports: [Aviso],
  templateUrl: './alertas-lotes.html',
})
export class AlertasLotes {
  protected readonly error = signal('');
  /** Vacío mientras llega la respuesta. */
  protected readonly alertas = signal<AlertaLote[] | null>(null);

  constructor() {
    inject(LotesService)
      .consultarAlertas()
      .subscribe({
        next: (alertas) => this.alertas.set(alertas),
        error: (falla) => this.error.set(leerError(falla).mensaje),
      });
  }

  /** Por ejemplo, «12 días», «Vence hoy» o «Venció hace 1 día». */
  protected plazoDe({ diasRestantes }: AlertaLote): string {
    if (diasRestantes === 0) {
      return 'Vence hoy';
    }
    const dias = Math.abs(diasRestantes);
    const texto = `${dias} ${dias === 1 ? 'día' : 'días'}`;
    return diasRestantes < 0 ? `Venció hace ${texto}` : texto;
  }

  protected estadoDe({ estado }: AlertaLote): string {
    return estado === 'VENCIDO' ? 'Vencido' : 'Por vencer';
  }
}
