import { TitleCasePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { leerError } from '../../servicios/error-api';
import { Traslado, TrasladosService } from '../../servicios/traslados.service';
import { Aviso } from '../comunes/aviso';

@Component({
  selector: 'app-envios-traslados',
  imports: [Aviso, RouterLink, TitleCasePipe],
  templateUrl: './envios-traslados.html',
})
export class EnviosTraslados {
  private readonly traslados = inject(TrasladosService);

  protected readonly aviso = signal('');
  protected readonly error = signal('');
  protected readonly enviando = signal<number | null>(null);
  protected readonly trasladosAprobados = signal<Traslado[]>([]);
  protected readonly cargando = signal(true);

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.traslados.consultarEnvios().subscribe({
      next: (respuesta) => {
        this.trasladosAprobados.set(respuesta.contenido);
        this.cargando.set(false);
      },
      error: (falla) => {
        this.error.set(leerError(falla).mensaje);
        this.cargando.set(false);
      },
    });
  }

  protected enviar(traslado: Traslado): void {
    if (this.enviando()) {
      return;
    }
    this.aviso.set('');
    this.error.set('');
    this.enviando.set(traslado.id);
    this.traslados.enviar(traslado.id).subscribe({
      next: (enviado) => {
        this.enviando.set(null);
        this.trasladosAprobados.update((lista) => lista.filter(({ id }) => id !== enviado.id));
        this.aviso.set(
          `El traslado quedó enviado: ${enviado.cantidad} ${enviado.cantidad === 1 ? 'unidad' : 'unidades'} de ${enviado.producto} para ${enviado.destino}.`,
        );
      },
      error: (falla) => {
        this.enviando.set(null);
        this.error.set(leerError(falla).mensaje);
        this.cargar();
      },
    });
  }
}
