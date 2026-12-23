import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';

describe('App', () => {
  it('crea la aplicación', () => {
    // Dada la configuración de la aplicación
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] });

    // Cuando se crea, entonces existe
    expect(TestBed.createComponent(App).componentInstance).toBeTruthy();
  });
});
