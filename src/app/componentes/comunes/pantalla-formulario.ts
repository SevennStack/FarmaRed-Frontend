import { ElementRef, inject, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { leerError } from '../../servicios/error-api';
import { errorDe, esValido, mostrarErrores } from './formularios';

/** Lo que comparten las pantallas que guardan un registro. */
export abstract class PantallaFormulario {
  private readonly router = inject(Router);
  private readonly pantalla = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly errorDe = errorDe;
  protected readonly error = signal('');
  protected readonly enviando = signal(false);

  protected abstract readonly formulario: FormGroup;

  /**
   * Si los campos son válidos, envía la solicitud y abre `destino` con el aviso.
   * Si la API la rechaza, muestra sus mensajes y conserva lo que se escribió.
   */
  protected enviar(
    solicitud: () => Observable<unknown>,
    destino: string,
    aviso: string,
    alCompletar?: (respuesta: unknown) => void,
  ): void {
    this.error.set('');
    if (this.enviando() || !esValido(this.formulario, this.pantalla)) {
      return;
    }
    this.enviando.set(true);
    solicitud().subscribe({
      next: (respuesta) => {
        if (alCompletar) {
          alCompletar(respuesta);
        } else {
          this.router.navigateByUrl(destino, { state: { aviso } });
        }
      },
      error: (falla) => {
        const { mensaje, campos } = leerError(falla);
        this.error.set(mensaje);
        this.enviando.set(false);
        mostrarErrores(this.formulario, campos, this.pantalla);
      },
    });
  }
}
