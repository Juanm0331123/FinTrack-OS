# FinTrack OS — Frontend

Cliente web de FinTrack OS: landing, acceso y espacio de trabajo de finanzas personales. Usa **Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 y shadcn/Radix**.

La instalación completa, la preparación de PostgreSQL y las reglas financieras están en el [README principal](../README.md). Este directorio tiene su propio `package.json` y lockfile; no es un workspace de pnpm.

## Inicio local

Con Node 24, pnpm 11.27.1 y la API preparada en `http://localhost:4000`, ejecuta desde `frontend/`:

```powershell
pnpm install --frozen-lockfile
Copy-Item .env.example .env
pnpm dev
```

En Bash, usa `cp .env.example .env`. Conserva el archivo si ya existe y revisa `NEXT_PUBLIC_BACKEND_URL=http://localhost:4000`. Abre **http://localhost:3000**.

## Rutas

| Ruta | Pantalla |
|---|---|
| `/` | Landing con demos de ejemplo. |
| `/login`, `/register`, `/forgot-password` | Acceso, registro/verificación y recuperación. |
| `/auth/oauth/callback` | Finalización del acceso con proveedor externo. |
| `/dashboard` | Hoja del mes (mensual o por quincenas), gastos y bolsillos. |
| `/dashboard/debts` | Plan de deudas, asistente para agregar deudas, búsqueda y orden de la vista. |
| `/dashboard/calendar` | Vencimientos y pagos. |
| `/dashboard/summary` | Resumen anual y descarga en Excel. |
| `/dashboard/settings` | Cuentas, categorías, preferencias y seguridad. |

## Organización

- `src/app/`: rutas delgadas, layouts, metadata y estilos globales.
- `src/modules/home/`: landing, contenido y escenas visuales.
- `src/modules/auth/`: formularios y gestión de sesión.
- `src/modules/finance/`: pantallas, guardado y dominio financiero. Las fórmulas puras viven en `domain/` y no dependen de React.
- `src/modules/finance/export/`: arma el .xlsx en el navegador con ExcelJS (la versión para navegador, cargada solo al exportar). Cada total es una fórmula de Excel que guarda el resultado del dominio.
- `src/shared/`: componentes, marca, configuración y utilidades comunes.
- `src/proxy.ts`: proxy `/api/*` para el despliegue con cookie del mismo origen.
- `qa/browser/`: automatización propia de Chrome por CDP, sin Playwright.

No se importa código del backend. La API decide la autorización y la validez definitiva de los datos.

## Comandos

| Comando | Uso |
|---|---|
| `pnpm dev` | Servidor de desarrollo. |
| `pnpm lint` | ESLint. |
| `pnpm typecheck` | TypeScript sin emitir archivos. |
| `pnpm test` | Vitest: dominio, sesión, guardado, proxy y componentes cubiertos. |
| `pnpm build` | Compilación de producción. |
| `pnpm start` | Servir una compilación ya generada. |
| `pnpm qa:runner` | Contrato del ejecutor de QA; necesita Chrome instalado. |

No compiles sobre la misma salida de un `pnpm dev` activo. Los [recorridos integrados](../docs/qa-frontend-remediacion.md#procedimiento-reproducible) necesitan build de producción, API real y PostgreSQL aislado con correo/OAuth de prueba; `qa:runner` por sí solo no ejecuta ese recorrido completo.

## Configuración y despliegue

La referencia de variables es [.env.example](.env.example). En producción:

- `NEXT_PUBLIC_BACKEND_URL` apunta al **origen del frontend**, porque el navegador usa `/api/*` del mismo sitio.
- `NEXT_PUBLIC_SITE_URL` es la URL pública para metadata y enlaces canónicos.
- `BACKEND_ORIGIN` es el origen del proyecto Vercel del backend.
- `EDGE_PROXY_SECRET` es idéntico al del backend y solo existe en servidor.

No pongas claves privadas en variables `NEXT_PUBLIC_*` ni en el código. Cada cambio de configuración pública requiere recompilar. Los entornos de Preview y Development no deben reutilizar secretos de Production.

La [guía de despliegue](../docs/despliegue.md) explica proyectos, regiones, cookies, variables y verificaciones reales. [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md) y [AGENTS.md](AGENTS.md) definen contrato, sistema visual y convenciones del boundary.
