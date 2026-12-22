# FarmaRed-Frontend

Aplicación web en Angular (TypeScript) que consume la API REST del backend.

Parte del proyecto **FarmaRed** — Sistema de gestión para una cadena de farmacias (Análisis y Diseño de Sistemas 1, CUNOC).

## Flujo de trabajo (Git Flow)

| Rama | Propósito | Nace de | Se integra en |
|---|---|---|---|
| `main` | Versión estable entregable. No se trabaja directo aquí. | — | — |
| `develop` | Integración del sprint. | `main` | `main` (vía release) |
| `feature/FARM-XX-descripcion` | Una historia de usuario o tarea de Jira. | `develop` | `develop` (Pull Request) |
| `release/vX.Y.Z` | Preparación de una entrega. | `develop` | `main` y `develop` |
| `hotfix/FARM-XX-descripcion` | Corrección urgente sobre lo entregado. | `main` | `main` y `develop` |

### Reglas
- Nunca hacer push directo a `main` ni a `develop`: todo entra por Pull Request revisado por al menos otro integrante.
- No reescribir historial (`push --force`) en `main` ni `develop`.
- Ramas y commits incluyen la clave de Jira, p. ej. `feature/FARM-12-registro-lote` y `FARM-12: registrar lote con fecha de vencimiento`.
- Una historia pasa a **Hecho** solo con criterios de aceptación cumplidos, pruebas unitarias y pipeline de Jenkins en verde.
- No subir compilados, `.env`, credenciales ni contraseñas reales.

### Inicio rápido
```bash
git checkout develop
git pull
git checkout -b feature/FARM-XX-descripcion
# ...cambios...
git commit -m "FARM-XX: descripción clara"
git push -u origin feature/FARM-XX-descripcion
# abrir Pull Request hacia develop
```
