import { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { map } from 'rxjs';

type Detalle = { requiredLength: number };

const MENSAJES: Record<string, (detalle: never) => string> = {
  obligatorio: () => 'Este campo es obligatorio.',
  required: () => 'Este campo es obligatorio.',
  minlength: (detalle: Detalle) => `Usa ${detalle.requiredLength} caracteres o más.`,
  maxlength: (detalle: Detalle) => `Usa ${detalle.requiredLength} caracteres o menos.`,
  formato: (mensaje: string) => mensaje,
  api: (mensaje: string) => mensaje,
};

/** Rechaza también los textos que solo tienen espacios. */
export function obligatorio(control: AbstractControl): ValidationErrors | null {
  return String(control.value ?? '').trim() ? null : { obligatorio: true };
}

/** Exige que el texto tenga el formato; si no, muestra el mensaje. */
export function con(formato: RegExp, mensaje: string): ValidatorFn {
  return (control) => (formato.test(String(control.value).trim()) ? null : { formato: mensaje });
}

/** Mensaje del campo, o vacío si todavía no se ha tocado o no tiene errores. */
export function errorDe(control: AbstractControl): string {
  if (!control.touched || !control.errors) {
    return '';
  }
  const [tipo, detalle] = Object.entries(control.errors)[0];
  return MENSAJES[tipo]?.(detalle as never) ?? 'Revisa este campo.';
}

/** Lo que hay escrito en el formulario, para la vista previa. */
export function datosDe<T extends FormGroup>(formulario: T): Signal<ReturnType<T['getRawValue']>> {
  return toSignal(formulario.valueChanges.pipe(map(() => formulario.getRawValue())), {
    initialValue: formulario.getRawValue(),
  });
}

/** Comprueba todos los campos y lleva el foco al primero con error. */
export function esValido(formulario: FormGroup, pantalla: HTMLElement): boolean {
  // Borra los errores que respondió la API en el envío anterior
  Object.values(formulario.controls).forEach((control) => control.updateValueAndValidity());
  formulario.markAllAsTouched();
  if (formulario.invalid) {
    enfocarError(pantalla);
  }
  return formulario.valid;
}

/** Muestra en cada campo el error que respondió la API. */
export function mostrarErrores(
  formulario: FormGroup,
  campos: Record<string, string>,
  pantalla: HTMLElement,
): void {
  for (const [campo, mensaje] of Object.entries(campos)) {
    formulario.get(campo)?.setErrors({ api: mensaje });
    formulario.get(campo)?.markAsTouched();
  }
  enfocarError(pantalla);
}

function enfocarError(pantalla: HTMLElement): void {
  // Espera a que la pantalla marque los campos con error
  setTimeout(() => pantalla.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
}
