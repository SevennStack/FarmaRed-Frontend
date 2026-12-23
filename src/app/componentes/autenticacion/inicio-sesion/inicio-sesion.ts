import { Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AutenticacionService } from '../../../servicios/autenticacion.service';
import { leerError } from '../../../servicios/error-api';
import { Aviso } from '../../comunes/aviso';
import { Campo } from '../../comunes/campo';
import { errorDe, esValido, obligatorio } from '../../comunes/formularios';

@Component({
  selector: 'app-inicio-sesion',
  imports: [Aviso, Campo, ReactiveFormsModule],
  templateUrl: './inicio-sesion.html',
  styleUrl: './inicio-sesion.css',
})
export class InicioSesion {
  private readonly autenticacion = inject(AutenticacionService);
  private readonly router = inject(Router);
  private readonly pantalla = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly errorDe = errorDe;
  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombreUsuario: ['', obligatorio],
    contrasena: ['', obligatorio],
  });

  protected iniciar(): void {
    this.error.set('');
    if (this.enviando() || !esValido(this.formulario, this.pantalla)) {
      return;
    }
    this.enviando.set(true);
    const { nombreUsuario, contrasena } = this.formulario.getRawValue();
    this.autenticacion.iniciar(nombreUsuario, contrasena).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (falla) => {
        this.error.set(leerError(falla).mensaje);
        this.enviando.set(false);
      },
    });
  }
}
