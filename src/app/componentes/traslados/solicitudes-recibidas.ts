import { TitleCasePipe } from '@angular/common';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';

import { leerError } from '../../servicios/error-api';
import { Traslado, TrasladosService } from '../../servicios/traslados.service';
import { Aviso } from '../comunes/aviso';
import { Campo } from '../comunes/campo';
import { Detalle } from '../comunes/detalle';
import { errorDe, esValido, mostrarErrores, obligatorio } from '../comunes/formularios';
import { Ilustracion } from '../comunes/ilustracion';
import { Paginacion } from '../comunes/paginacion';
import { Vitrina } from '../comunes/vitrina';

@Component({
  selector: 'app-solicitudes-recibidas',
  imports: [
    Aviso,
    Campo,
    Detalle,
    Ilustracion,
    Paginacion,
    ReactiveFormsModule,
    RouterLink,
    TitleCasePipe,
    Vitrina,
  ],
  templateUrl: './solicitudes-recibidas.html',
})
export class SolicitudesRecibidas {
  private readonly traslados = inject(TrasladosService);
  private readonly pantalla = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly detalle = viewChild(Detalle);
  private consulta?: Subscription;

  protected readonly errorDe = errorDe;
  protected readonly aviso = signal('');
  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected readonly rechazando = signal(false);
  protected readonly solicitudes = signal<Traslado[]>([]);
  protected readonly paginaActual = signal(0);
  protected readonly totalPaginas = signal(0);
  /** Vacío mientras llega la primera respuesta. */
  protected readonly total = signal<number | null>(null);
  protected readonly tamanioPagina = 10;
  private readonly idElegida = signal<number | null>(null);
  /** Nada se elige solo: así un doble clic no decide también la siguiente solicitud. */
  protected readonly elegida = computed(() =>
    this.solicitudes().find(({ id }) => id === this.idElegida()),
  );
  protected readonly formulario = inject(NonNullableFormBuilder).group({
    motivo: ['', [obligatorio, Validators.maxLength(250)]],
  });

  constructor() {
    this.cargar();
  }

  protected elegir(traslado: Traslado): void {
    if (traslado.id !== this.idElegida()) {
      this.cancelarRechazo();
    }
    this.idElegida.set(traslado.id);
    this.detalle()?.abrir();
  }

  protected pedirMotivo(): void {
    this.rechazando.set(true);
    // Espera a que aparezca el campo
    setTimeout(() => this.pantalla.querySelector<HTMLElement>('#motivo')?.focus());
  }

  protected cancelarRechazo(): void {
    this.rechazando.set(false);
    this.formulario.reset();
  }

  protected aprobar({ id }: Traslado): void {
    this.decidir(id, this.traslados.aprobar(id), 'aprobado');
  }

  protected rechazar({ id }: Traslado): void {
    if (esValido(this.formulario, this.pantalla)) {
      const motivo = this.formulario.getRawValue().motivo.trim();
      this.decidir(id, this.traslados.rechazar(id, motivo), 'rechazado');
    }
  }

  protected cargar(pagina = 0): void {
    this.consulta?.unsubscribe();
    this.consulta = this.traslados.consultarSolicitudes(pagina, this.tamanioPagina).subscribe({
      next: (resultado) => {
        // La última página desaparece al decidir su única solicitud
        if (!resultado.contenido.length && pagina > 0) {
          this.cargar(Math.max(Math.min(pagina, resultado.totalPaginas) - 1, 0));
          return;
        }
        this.solicitudes.set(resultado.contenido);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.total.set(resultado.totalElementos);
      },
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }

  private decidir(id: number, solicitud: Observable<Traslado>, resultado: string): void {
    if (this.enviando()) {
      return;
    }
    this.aviso.set('');
    this.error.set('');
    this.enviando.set(true);
    solicitud.subscribe({
      next: ({ cantidad, producto, destino }) => {
        this.enviando.set(false);
        this.quitar(id);
        this.aviso.set(
          `El traslado quedó ${resultado}: ${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'} de ${producto} para ${destino}.`,
        );
      },
      error: (falla) => {
        const { codigo, mensaje, campos } = leerError(falla);
        this.enviando.set(false);
        this.error.set(mensaje);
        if (codigo === 'ESTADO_TRASLADO_INVALIDO') {
          this.quitar(id);
        } else if (campos['motivo']) {
          mostrarErrores(this.formulario, campos, this.pantalla);
        } else {
          // En pantallas angostas el detalle tapa el mensaje
          this.detalle()?.cerrar();
        }
      },
    });
  }

  /** La solicitud ya no está pendiente: deja de ofrecerla y actualiza la lista. */
  private quitar(id: number): void {
    this.detalle()?.cerrar();
    if (this.idElegida() === id) {
      this.cancelarRechazo();
    }
    this.solicitudes.update((lista) => lista.filter((traslado) => traslado.id !== id));
    this.cargar(this.paginaActual());
  }
}
