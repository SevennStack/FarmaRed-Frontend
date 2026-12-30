import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { leerError } from '../../servicios/error-api';
import { CajaService, DatosTurno, ResultadoCierre } from '../../servicios/caja.service';
import { AutenticacionService } from '../../servicios/autenticacion.service';
import { Aviso } from '../comunes/aviso';
import { Campo } from '../comunes/campo';

const PATRON_MONTO = /^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/;
const MAXIMO_CENTAVOS = 9_999_999_999n;

function montoValido(control: AbstractControl): { monto: true } | null {
  const valor: unknown = control.value;
  if (typeof valor !== 'string') return { monto: true };
  if (!PATRON_MONTO.test(valor)) return { monto: true };
  const [enteros, decimales = ''] = valor.split('.');
  const centavos = BigInt(enteros) * 100n + BigInt(decimales.padEnd(2, '0') || '0');
  return centavos <= MAXIMO_CENTAVOS ? null : { monto: true };
}

@Component({
  selector: 'app-cierre-turno',
  imports: [Aviso, Campo, DecimalPipe, ReactiveFormsModule],
  templateUrl: './cierre-turno.html',
  styleUrl: './cierre-turno.css',
})
export class CierreTurno {
  private readonly caja = inject(CajaService);
  private readonly autenticacion = inject(AutenticacionService);
  private readonly destruir = inject(DestroyRef);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly botonConfirmar =
    viewChild.required<ElementRef<HTMLButtonElement>>('botonConfirmar');

  protected readonly sesion = this.autenticacion.sesion;
  protected readonly turno = signal<DatosTurno | null>(null);
  protected readonly cargando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');
  protected readonly confirmadoEnEstaSesion = signal(false);
  protected readonly resultadoIncierto = signal(false);
  protected readonly efectivo = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, montoValido],
  });

  constructor() {
    this.consultarTurno();
  }

  protected consultarTurno(): void {
    if (this.cargando() || this.enviando()) return;
    this.cargando.set(true);
    this.error.set('');
    this.caja
      .consultarTurno()
      .pipe(
        takeUntilDestroyed(this.destruir),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (turno) => {
          this.turno.set(turno);
          this.confirmadoEnEstaSesion.set(false);
          this.resultadoIncierto.set(false);
          this.mensaje.set('');
        },
        error: (falla: unknown) => this.error.set(this.mensajeDeError(falla)),
      });
  }

  protected abrirConfirmacion(): void {
    if (!this.puedeCerrar()) return;
    this.dialogo().nativeElement.showModal();
    queueMicrotask(() => this.botonConfirmar().nativeElement.focus());
  }

  protected cancelarConfirmacion(): void {
    if (this.enviando()) return;
    this.dialogo().nativeElement.close();
  }

  protected evitarCierreDuranteEnvio(evento: Event): void {
    if (this.enviando()) evento.preventDefault();
  }

  protected puedeCerrar(): boolean {
    return (
      !this.cargando() &&
      !this.enviando() &&
      !this.resultadoIncierto() &&
      this.turno()?.estado === 'ABIERTO' &&
      this.efectivo.valid
    );
  }

  protected confirmarCierre(): void {
    if (!this.puedeCerrar()) return;
    const declarado = Number(this.efectivo.value);
    if (!Number.isFinite(declarado)) return;
    this.enviando.set(true);
    this.error.set('');
    this.caja
      .cerrarTurno({ efectivoDeclarado: declarado })
      .pipe(
        takeUntilDestroyed(this.destruir),
        finalize(() => this.enviando.set(false)),
      )
      .subscribe({
        next: (turno) => {
          this.dialogo().nativeElement.close();
          this.turno.set(turno);
          this.confirmadoEnEstaSesion.set(true);
          this.resultadoIncierto.set(false);
          this.mensaje.set('El cierre de turno se registró correctamente.');
        },
        error: (falla: unknown) => this.procesarFallaDeCierre(falla),
      });
  }

  protected fechaVisible(fecha: string): string {
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  protected efectivoParaDialogo(): number {
    return this.efectivo.valid ? Number(this.efectivo.value) : 0;
  }

  protected textoResultado(turno: DatosTurno): string {
    if (turno.resultado === 'CUADRADA') return 'Caja cuadrada';
    const monto = Math.abs(turno.diferencia ?? 0);
    return `${turno.resultado === 'FALTANTE' ? 'Faltante' : 'Sobrante'} de Q${monto.toFixed(2)}`;
  }

  protected tonoResultado(resultado: ResultadoCierre | null): string {
    return resultado === 'CUADRADA' ? 'resultado-cuadrado' : 'resultado-diferencia';
  }

  private procesarFallaDeCierre(falla: unknown): void {
    this.dialogo().nativeElement.close();
    const error = leerError(falla);
    if (error.codigo === 'CIERRE_TURNO_DUPLICADO') {
      this.resultadoIncierto.set(true);
      this.recuperarTurno(
        'Ya existe un cierre para esta fecha. Se consultó el resultado guardado.',
      );
      return;
    }
    if (error.codigo === 'TOTAL_VENDIDO_FUERA_DE_RANGO') {
      this.error.set(error.mensaje || 'El total vendido supera el límite monetario permitido.');
      return;
    }
    if (falla instanceof HttpErrorResponse && falla.status === 0) {
      this.resultadoIncierto.set(true);
      this.recuperarTurno(
        'No se pudo confirmar el resultado de la solicitud. Se consultó el turno antes de permitir otro intento.',
      );
      return;
    }
    this.error.set(this.mensajeDeError(falla));
  }

  private recuperarTurno(aviso: string): void {
    this.caja
      .consultarTurno()
      .pipe(takeUntilDestroyed(this.destruir))
      .subscribe({
        next: (turno) => {
          this.turno.set(turno);
          this.confirmadoEnEstaSesion.set(false);
          this.resultadoIncierto.set(false);
          this.mensaje.set(
            turno.estado === 'CERRADO'
              ? aviso
              : 'El turno sigue abierto; puedes revisar el monto e intentar de nuevo.',
          );
          if (turno.estado === 'CERRADO') this.dialogo().nativeElement.close();
        },
        error: (falla: unknown) => {
          this.error.set(this.mensajeDeError(falla));
          this.mensaje.set(
            'No se pudo verificar el resultado. Actualiza el estado antes de intentar cerrar de nuevo.',
          );
          this.dialogo().nativeElement.close();
        },
      });
  }

  private mensajeDeError(falla: unknown): string {
    if (falla instanceof HttpErrorResponse && falla.status === 401)
      return 'Tu sesión ya no es válida. Inicia sesión de nuevo.';
    if (falla instanceof HttpErrorResponse && falla.status === 403)
      return 'No tienes permiso para consultar o cerrar este turno.';
    return leerError(falla).mensaje;
  }
}
