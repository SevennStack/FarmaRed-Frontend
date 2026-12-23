# FarmaRed-Frontend

Aplicación web en Angular (TypeScript) que consume la API REST del backend.

Parte del proyecto **FarmaRed** — Sistema de gestión para una cadena de farmacias (Análisis y Diseño de Sistemas 1, CUNOC).

## Flujo de trabajo (Git Flow)

| Rama                         | Propósito                                               | Nace de   | Se integra en            |
| ---------------------------- | ------------------------------------------------------- | --------- | ------------------------ |
| `main`                       | Versión estable entregable. No se trabaja directo aquí. | —         | —                        |
| `develop`                    | Integración del sprint.                                 | `main`    | `main` (vía release)     |
| `feature/KAN-XX-descripcion` | Una historia de usuario o tarea de Jira.                | `develop` | `develop` (Pull Request) |
| `release/vX.Y.Z`             | Preparación de una entrega.                             | `develop` | `main` y `develop`       |
| `hotfix/KAN-XX-descripcion`  | Corrección urgente sobre lo entregado.                  | `main`    | `main` y `develop`       |

### Reglas

- Nunca hacer push directo a `main` ni a `develop`: todo entra por Pull Request revisado por al menos otro integrante.
- No reescribir historial (`push --force`) en `main` ni `develop`.
- Ramas y commits incluyen la clave de Jira, p. ej. `feature/KAN-12-registro-lote` y `KAN-12: registrar lote con fecha de vencimiento`.
- Una historia pasa a **Hecho** solo con criterios de aceptación cumplidos, pruebas unitarias y pipeline de Jenkins en verde.
- No subir compilados, `.env`, credenciales ni contraseñas reales.

### Inicio rápido

```bash
git checkout develop
git pull
git checkout -b feature/KAN-XX-descripcion
# ...cambios...
git commit -m "KAN-XX: descripción clara"
git push -u origin feature/KAN-XX-descripcion
# abrir Pull Request hacia develop
```

## Ejecutar en local

Necesitas Node 22.22.3 o superior, o Node 24.15 o superior. La API debe estar corriendo.

```bash
npm ci
npm start
```

La aplicación abre en http://localhost:4200. Inicia sesión con un usuario de ejemplo, que están en `db/README.md` del backend.

| Comando                     | Qué hace                               |
| --------------------------- | -------------------------------------- |
| `npm start`                 | Levanta la aplicación para desarrollo. |
| `npm test -- --watch=false` | Ejecuta las pruebas una vez.           |
| `npm run build`             | Compila la aplicación en `dist/`.      |

La dirección de la API se cambia en `src/environments/`.

## Estructura

| Carpeta                        | Contenido                                                               |
| ------------------------------ | ----------------------------------------------------------------------- |
| `src/app/componentes/`         | Pantallas, una carpeta por módulo.                                      |
| `src/app/componentes/comunes/` | Campo, aviso, dibujos y panel de detalle, que usan todas las pantallas. |
| `src/app/servicios/`           | Llamadas a la API. Los componentes no la llaman directamente.           |
| `src/environments/`            | Dirección de la API en desarrollo y en la versión compilada.            |

## Agregar una pantalla

1. Crea el componente en la carpeta de su módulo.
2. En `src/app/app.routes.ts`, agrega su ruta dentro de las pantallas de cada rol, antes de `OPCIONES.map`, que solo muestra un aviso provisional.
3. Si es una opción nueva del menú, agrégala en `src/app/opciones.ts` con su dibujo y los roles que la usan. De ahí salen el menú y los permisos de las rutas.

## Diseño

Los colores, botones, campos y tablas están en `src/styles.css`. La pantalla `/guia-visual` muestra cada pieza. Antes de crear una nueva, revisa si ya existe ahí.
