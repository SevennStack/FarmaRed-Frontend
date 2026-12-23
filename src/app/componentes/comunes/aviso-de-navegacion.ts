import { inject } from '@angular/core';
import { Router } from '@angular/router';

/** Aviso que dejó la pantalla anterior, por ejemplo después de guardar. */
export function avisoDeNavegacion(): string {
  return (inject(Router).currentNavigation()?.extras.state?.['aviso'] as string) ?? '';
}
