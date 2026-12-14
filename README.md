<p align="center">
    <img src="frontend/src/shared/brand/fintrack-os-symbol.png" alt="Logo de FinTrack OS" width="88" />
</p>

<h1 align="center">FinTrack OS</h1>

<p align="center">Tu dinero, mes a mes, con claridad.</p>

<p align="center">
    <a href="https://github.com/Juanm0331123/FinTrack-OS/actions/workflows/ci.yml"><img src="https://github.com/Juanm0331123/FinTrack-OS/actions/workflows/ci.yml/badge.svg" alt="Estado de CI" /></a>
</p>

FinTrack OS es una aplicación de finanzas personales que lleva el flujo de una hoja de cálculo mensual a una interfaz web: registra ingresos y gastos, organiza bolsillos, revisa tus deudas y entiende cuánto queda disponible frente a tu colchón mínimo.

**Estado:** beta gratuita para familiares y amigos, con registro abierto. La interfaz está en español y preparada para pesos colombianos. La configuración del despliegue y sus verificaciones se documentan por separado; este README no acredita que un entorno remoto esté operativo.

## Contenido

- [Qué puedes hacer](#qué-puedes-hacer)
- [Cómo funciona](#cómo-funciona)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Ejecutar en local](#ejecutar-en-local)
- [Configuración](#configuración)
- [Comandos](#comandos)
- [Pruebas y calidad](#pruebas-y-calidad)
- [Despliegue y operación](#despliegue-y-operación)
- [Seguridad y sesiones](#seguridad-y-sesiones)
- [Solución de problemas](#solución-de-problemas)
- [Documentación](#documentación)

## Qué puedes hacer

| Área | Funciones |
|---|---|
| **Hoja del mes** | Registrar ingresos y gastos por cuenta y categoría, marcar pagos, consultar el disponible y compararlo con el colchón mínimo. El ingreso se registra detallado (salario base, prestaciones y descuentos) o solo con lo que llega a la cuenta, y el pago puede ser mensual o quincenal; con pago quincenal, la hoja muestra qué pagar con cada quincena y cuánto queda. |
| **Bolsillos** | Asignar presupuesto a gastos variables y registrar sus consumos. El presupuesto se cuenta una sola vez en los gastos del mes. |
| **Deudas** | Agregar deudas con un asistente de cinco pasos en lenguaje simple, con la tasa mensual (M.V.) o anual (E.A.) que diga el extracto. Registrar saldos, tasas, cuota mínima, pagos y acuerdos compartidos, y comparar recomendaciones por mayor interés (avalancha), mayor cuota, menor cuota o estrategia recomendada. |
| **Buscar y ordenar deudas** | Buscar por nombre o entidad y ordenar columnas de forma ascendente o descendente. Cambia la vista, sin modificar la prioridad ni los totales del plan. |
| **Calendario** | Revisar vencimientos y estados de pago del mes. |
| **Categorías** | Ahorro, Bolsillo y Deuda son fijas. Las demás son tuyas: puedes crearlas, renombrarlas, cambiarles el color o archivarlas, y cada una es de tipo Gasto o Suscripción. |
| **Resumen anual** | Comparar ingresos y gastos entre meses mediante tabla y gráfica. |
| **Descargar en Excel** | Desde el resumen anual, descargar un archivo .xlsx con los meses que elijas: una hoja Resumen, una hoja por mes con sus totales en fórmulas y una hoja de Deudas. |
| **Configuración** | Administrar cuentas, categorías, preferencias financieras, colchón y seguridad de la cuenta. |
| **Acceso** | Registro con verificación de correo, inicio de sesión, recuperación de contraseña y OAuth con Google o GitHub cuando están configurados. |

Las ediciones recalculan la vista al instante y se guardan en segundo plano. El indicador distingue cambios pendientes, guardados y fallidos; los fallos pueden reintentarse o descartarse. Los botones «?» junto a los indicadores y campos explican cada término en lenguaje simple.

### Alcance actual

- Registro **manual**: no se conecta a bancos, no consulta movimientos ni realiza pagos.
- La copia de mes reutiliza filas, conserva las existentes en el destino y reinicia pagos y consumos del bolsillo.
- La exportación a Excel arma el archivo en el navegador y lo descarga sin enviarlo a ningún servidor. Editar ese archivo no cambia los datos de la app, y las deudas salen como estaban el día de la descarga.
- No hay importación de Excel desde la interfaz. El script administrativo de importación no es una función pública de la app.
- No ofrece un modo sin conexión: comprueba el estado de guardado antes de cerrar.
- El plan de deudas es una recomendación calculada con los datos registrados; requiere mantener saldos, tasas y cuotas al día.

## Cómo funciona

1. **Crea tu acceso.** Registra y verifica tu correo, o usa un proveedor OAuth habilitado.
2. **Prepara tu mes.** Configura cuentas y colchón, crea la hoja y registra ingresos y gastos previstos.
3. **Registra y revisa.** Marca pagos, agrega consumos, consulta el resumen y ajusta tus prioridades de deuda.

### Reglas financieras

La referencia es el flujo mensual del libro de cálculo original, con las adaptaciones aprobadas en [PRODUCT.md](PRODUCT.md):

- La interfaz captura y muestra pesos enteros; los importes persistidos y los cálculos monetarios conservan dos decimales, con mitades redondeadas alejándose de cero.
- Un tope de deuda vacío significa **sin tope**. Un `0` es un tope explícito; un tope inferior a la cuota mínima conserva el mínimo pagable y señala la incompatibilidad.
- La cuota mínima la ingresa el usuario según su extracto; no se deduce de un plazo de amortización.
- Las fechas de negocio usan `America/Bogota`; los meses admitidos van de 2000 a 2099.
- El modo de ingreso simple, el pago quincenal, la tasa E.A., las categorías propias y la exportación a Excel son extensiones aprobadas que el libro original no tiene; sus reglas están en [PRODUCT.md](PRODUCT.md).

La [paridad financiera](docs/qa-excel-paridad.md) explica las fórmulas compartidas, las diferencias aprobadas y sus pruebas con datos sintéticos. No se afirma identidad literal con todas las fórmulas del Excel.

## Tecnologías

| Capa | Stack |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, componentes shadcn/Radix y Lucide; ExcelJS, que solo se carga al exportar. |
| Backend | Node.js 24, Express 5, TypeScript ESM con imports `.ts`, Zod, `jose`, `bcryptjs` y Nodemailer. |
| Persistencia | PostgreSQL, Prisma 7 y `@prisma/adapter-pg`; Neon para los entornos remotos. |
| Calidad | Vitest en frontend, `node:test` en backend y automatización propia de Chrome por CDP. |
| Infraestructura | Dos proyectos Vercel Hobby, Neon Free y GitHub Actions; backups cifrados en otro repositorio privado. |

Hay un `package.json` y un lockfile de pnpm en **cada boundary**. No hay workspace ni instalación de dependencias en la raíz.

## Arquitectura

```mermaid
flowchart TD
    Visitor["Navegador"] -->|"HTTPS · API del mismo origen"| Front["Vercel · frontend/ · Next.js"]
    Front -->|"Proxy /api/* · secreto e IP autenticada"| Back["Vercel · backend/ · Express · iad1"]
    Back -->|"Prisma + pg · pooled · TLS"| DB["Neon PostgreSQL · production"]
    Local["Desarrollo local"] --> DevDB["PostgreSQL local o Neon · dev"]
    Actions["GitHub Actions · aprobación production"] -->|"Migraciones por conexión directa"| DB
    Actions -->|"Despliegue manual prebuilt"| Back
    DB -->|"Dump cifrado AES-256"| Backup["Releases · repositorio privado de backups"]
```

```text
frontend/
  src/app/                 Rutas, layouts y metadata de Next.js
  src/modules/auth/        Acceso y ciclo de sesión
  src/modules/finance/     Pantallas, estado y dominio financiero
  src/modules/home/        Landing y demos con datos de ejemplo
  src/shared/              UI, configuración y utilidades comunes
  qa/browser/              Arnés de navegador propio
backend/
  api/index.ts             Entrada Vercel: exporta Express sin abrir puerto
  src/server.ts            Entrada local/Docker y cierre ordenado
  src/modules/             Rutas, controllers, services y repositories
  src/config/              Entorno, Prisma, pool, logs y ciclo de vida
  src/middlewares/         Autenticación, autorización y validación
  prisma/                  Esquema y migraciones versionadas
  test/                    Integración, migraciones y soporte de QA
.github/workflows/         CI, despliegue manual y backup manual
docs/                      Guías, decisiones y evidencia de QA
```

El frontend consume la API pública. Las reglas puras de cálculo se separan de React; el backend valida entradas y aplica la autorización y la persistencia. Los boundaries no importan código entre sí.

## Ejecutar en local

### Requisitos

- Git.
- **Node.js 24**, desde `24.11.0` y menor que 25; CI usa `24.16.0`.
- **pnpm 11.27.1**: `npm install --global pnpm@11.27.1`.
- Una base PostgreSQL **de desarrollo**, local o rama `dev` de Neon. Docker con Compose es necesario para las suites de integración y migraciones.

Los ejemplos siguientes usan PowerShell. En Bash, `cp` sustituye a `Copy-Item` y las variables se exportan con `export NOMBRE=valor`.

### 1. Obtener el proyecto e instalar

```powershell
git clone https://github.com/Juanm0331123/FinTrack-OS.git
cd FinTrack-OS
pnpm --dir backend install --frozen-lockfile
pnpm --dir frontend install --frozen-lockfile
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Si ya existen tus `.env`, consérvalos en lugar de reemplazarlos. No se versionan.

### 2. Preparar la configuración de desarrollo

En `backend/.env`:

- `DATABASE_URL`: conexión de runtime a **desarrollo**. En Neon usa la URL pooled (`-pooler`) con `sslmode=verify-full`.
- `DIRECT_URL`: conexión directa a **la misma base de desarrollo**, sin `-pooler`, para Prisma. En PostgreSQL local pueden ser iguales.
- `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET`: valores aleatorios distintos, de al menos 32 caracteres. Genera cada uno con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- Mantén `NODE_ENV=development`, `PORT=4000`, `COOKIE_SECURE=false` y los orígenes locales del ejemplo.
- Para probar sin proveedor de correo, **elimina o comenta `EMAIL_PROVIDER=gmail`**. El backend imprimirá el correo y el código en su terminal. `EMAIL_PROVIDER=outbox` es exclusivo de pruebas automatizadas.
- Deja `EDGE_PROXY_SECRET` sin definir para el acceso local directo. En producción es obligatorio y compartido con el proxy.

En `frontend/.env`, conserva `NEXT_PUBLIC_BACKEND_URL=http://localhost:4000`. No necesitas `BACKEND_ORIGIN` para este modo local.

> [!IMPORTANT]
> Verifica el destino de ambas URLs antes de ejecutar migraciones. Usa una base vacía y exclusiva de desarrollo; **nunca la rama `production`** ni credenciales de producción para arrancar o probar en local.

### 3. Generar Prisma y aplicar las migraciones existentes

Desde la raíz, después de configurar la base de desarrollo:

```powershell
pnpm --dir backend prisma:generate
pnpm --dir backend db:check-migration
pnpm --dir backend prisma:migrate:deploy
```

El último comando prepara la base **de desarrollo** con las migraciones versionadas. Para crear una migración por un cambio deliberado del esquema, usa `pnpm prisma:migrate:dev --name nombre_del_cambio` dentro de `backend/`.

### 4. Iniciar ambos procesos

En dos terminales desde la raíz:

```powershell
# Terminal 1
pnpm --dir backend dev
```

```powershell
# Terminal 2
pnpm --dir frontend dev
```

Abre **http://localhost:3000**. La API local escucha en **http://localhost:4000**. Puedes comprobar `/api/health/live` y `/api/health/ready` en la API; readiness necesita que la base responda.

## Configuración

| Archivo | Qué configura |
|---|---|
| [backend/.env.example](backend/.env.example) | Base pooled/directa, pool y timeouts, JWT, cookies, límites de peticiones, correo y OAuth. |
| [frontend/.env.example](frontend/.env.example) | API del navegador, URL pública, backend del proxy y secreto de borde. |
| [backend/vercel.json](backend/vercel.json) | Entrada única, generación de Prisma, región, duración y bloqueo del deploy Git del backend. |
| [docs/despliegue.md](docs/despliegue.md) | Lista exacta de variables de Production y secretos de GitHub, configuración de proveedores y primer despliegue. |

Google y GitHub OAuth son opcionales para el desarrollo con correo y contraseña. Si los habilitas, configura clientes y callbacks locales propios; no reutilices secretos de producción. Gmail necesita contraseña de aplicación. Resend está soportado como alternativa HTTP con remitente autorizado.

> [!WARNING]
> Los valores locales del ejemplo no son una configuración de producción. Las variables `NEXT_PUBLIC_*` llegan al navegador: nunca deben contener secretos, contraseñas, URLs de base de datos o tokens privados.

## Comandos

Ejecuta cada comando **dentro del directorio indicado** o usa `pnpm --dir <directorio> ...` desde la raíz.

| Directorio | Comando | Uso |
|---|---|---|
| `frontend/` | `pnpm dev` | Desarrollo con Next.js. |
| `frontend/` | `pnpm lint` / `pnpm typecheck` / `pnpm test` | ESLint, TypeScript y Vitest. |
| `frontend/` | `pnpm build` / `pnpm start` | Compilar y servir la compilación de producción local. |
| `frontend/` | `pnpm qa:runner` | Comprobar el contrato del ejecutor de QA con Chrome instalado. |
| `backend/` | `pnpm dev` / `pnpm start` | API con recarga / API sin recarga. |
| `backend/` | `pnpm typecheck` / `pnpm test` | TypeScript y pruebas unitarias con `node:test`. |
| `backend/` | `pnpm prisma:generate` / `pnpm prisma:validate` | Generar el cliente y validar el esquema. |
| `backend/` | `pnpm db:check-migration` | Preflight de conflictos de migración, en solo lectura. |
| `backend/` | `pnpm test:integration` / `pnpm test:migrations` | Suites contra PostgreSQL aislado. |

El backend ejecuta TypeScript directamente en Node 24: no tiene scripts `build` ni `lint`. La entrada Vercel y la local tienen ciclos de vida distintos.

## Pruebas y calidad

### Comprobaciones habituales

```powershell
pnpm --dir frontend lint
pnpm --dir frontend typecheck
pnpm --dir frontend test
pnpm --dir frontend build
pnpm --dir backend prisma:generate
pnpm --dir backend typecheck
pnpm --dir backend test
pnpm --dir backend prisma:validate
```

No ejecutes `next build` sobre la misma salida que está usando `next dev`; detén ese proceso o compila en un checkout separado.

### Integración y migraciones con PostgreSQL aislado

Desde una terminal dedicada en la raíz, con Docker activo:

```powershell
docker compose -p fintrack-readme-qa -f backend/test/compose.yaml up -d --wait
$env:TEST_DATABASE_URL = 'postgresql://fintrack_test:fintrack_test_only@127.0.0.1:55433/fintrack_test'
$env:DATABASE_URL = $env:TEST_DATABASE_URL
$env:DIRECT_URL = $env:TEST_DATABASE_URL
$env:DOTENV_CONFIG_PATH = 'test/support/.env.none'
try {
    pnpm --dir backend prisma:generate
    if ($LASTEXITCODE -ne 0) { throw 'Falló prisma:generate' }
    pnpm --dir backend test:integration
    if ($LASTEXITCODE -ne 0) { throw 'Falló test:integration' }
    pnpm --dir backend test:migrations
    if ($LASTEXITCODE -ne 0) { throw 'Falló test:migrations' }
} finally {
    docker compose -p fintrack-readme-qa -f backend/test/compose.yaml down
    Remove-Item Env:TEST_DATABASE_URL, Env:DATABASE_URL, Env:DIRECT_URL, Env:DOTENV_CONFIG_PATH -ErrorAction SilentlyContinue
}
```

La contraseña de este bloque es un valor sintético del contenedor de pruebas. El puerto **55433** debe estar libre. Estas suites escriben, migran y limpian datos; su guarda exige una base local identificada como `test` o `qa`. Usa una terminal dedicada porque los overrides se eliminan al terminar. En Windows, la prueba que necesita un SIGTERM real se omite; CI la ejecuta en Linux.

### Navegador y CI

El arnés de [frontend/qa/browser](frontend/qa/browser) usa el Chrome instalado mediante Chrome DevTools Protocol; **no es Playwright**. Ejecuta escenarios sobre una build de producción, API real y PostgreSQL aislado, con correo y OAuth de prueba. El [procedimiento reproducible](docs/qa-frontend-remediacion.md#procedimiento-reproducible) detalla procesos, puertos y variables; la configuración actual de CI está en [ci.yml](.github/workflows/ci.yml).

CI comprueba frontend, backend, integración de navegador y la alternativa Docker. Los reportes conservan las versiones, resultados y límites de cada revisión; los contadores de pruebas cambian con el código y no son una garantía de ausencia de defectos.

## Despliegue y operación

La arquitectura activa usa **dos proyectos Vercel Hobby** y **Neon Free**. El backend se publica en `iad1`, cerca de Neon en AWS `us-east-1`. Las cuotas y condiciones vigentes están documentadas con sus fuentes en la [guía de despliegue](docs/despliegue.md).

- **Frontend:** raíz `frontend/`, preset Next.js. En producción, `NEXT_PUBLIC_BACKEND_URL` apunta al **propio origen del frontend**; `BACKEND_ORIGIN` es la URL del segundo proyecto, solo para el proxy servidor.
- **Backend:** raíz `backend/`, preset Other. Despliegues Git desactivados; build genera Prisma y no migra.
- **Producción:** [workflow manual](.github/workflows/deploy-backend.yml) con confirmación `DESPLEGAR`, environment `production` y aprobación: preflight → migraciones por URL directa → build prebuilt → deploy → smoke.
- **Backups:** [workflow manual](.github/workflows/backup-db.yml), volcado comprimido y cifrado AES-256 a Releases de otro repositorio **privado**. Retención de 90 días al ejecutar el flujo; cron semanal desactivado. La restauración se ensaya en un destino aislado.
- **Alternativa:** se conservan Docker y su smoke; Cloud Run, Artifact Registry y GCS no forman parte del despliegue activo.

Los entornos `dev` y `production`, los secretos y los datos de prueba deben permanecer separados. Que CI pase no demuestra la entrega de correo, los callbacks OAuth, las cookies ni la restauración del entorno remoto: requieren sus comprobaciones reales.

## Seguridad y sesiones

- Contraseñas con hash `bcryptjs`; JWT **firmados**, no cifrados.
- Access token en memoria del cliente; renovación mediante cookie HttpOnly, Secure en producción, con expiración por inactividad y vida absoluta de sesión.
- Rotación y revocación de sesiones; cambio de correo o contraseña con reautenticación.
- API con validación Zod, autorización por propietario, cabeceras de seguridad y límites por operación/cuenta/IP.
- En Vercel, el backend exige el secreto del proxy para rutas de negocio. Las sondas de salud son públicas; la IP usada por los límites se autentica desde el proxy, sin confiar en cabeceras arbitrarias del visitante.
- Conexiones Neon de producción con verificación TLS de certificado y host; credenciales y backups fuera del repositorio de código.

Los controles reducen riesgos, pero no sustituyen la revisión del entorno y sus dependencias. Al reportar un problema, comparte pasos reproducibles con datos ficticios; no publiques contraseñas, OTP, cookies, tokens ni datos financieros personales en issues o logs.

## Solución de problemas

| Síntoma | Qué revisar |
|---|---|
| Prisma indica que falta una columna o tabla | La base configurada puede tener migraciones pendientes. Confirma la rama y el estado del esquema; en desarrollo aplica las migraciones existentes. Producción se migra exclusivamente con su workflow. |
| No llega el código en local | Si no usas un proveedor, comenta `EMAIL_PROVIDER=gmail` y lee la terminal del backend. Con Gmail comprueba la contraseña de aplicación; con Resend, el remitente autorizado. |
| Registro devuelve `409` | El correo puede pertenecer a una cuenta activa. Usa el inicio de sesión o recuperación; no desactives la validación de duplicados. |
| Respuesta `429` / `AUTH_RATE_LIMITED` | Respeta el tiempo de espera y revisa la operación limitada. Evita repetir envíos y no elimines los límites como solución de despliegue. |
| `403 EDGE_PROXY_REQUIRED` en el backend remoto | Accede desde el frontend. Comprueba `BACKEND_ORIGIN` y el mismo secreto en ambos proyectos. |
| `503` del proxy o readiness | Comprueba configuración del proxy y disponibilidad de base; usa logs saneados del servidor. Los errores internos no deben mostrarse al usuario. |
| El frontend no encuentra la API | En local, backend en `4000` y URL del ejemplo; en producción, URL del navegador al frontend y origen privado del proxy al backend. Reinicia o recompila tras cambiar variables públicas. |
| Un cambio permanece pendiente o fallido | Revisa la conexión y el indicador de guardado; reintenta o descarta desde la app antes de cerrar. |

## Documentación

| Documento | Contenido |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Propósito, principios y contrato financiero. |
| [DESIGN.md](DESIGN.md) | Sistema visual, tokens, componentes y accesibilidad. |
| [Guía frontend](frontend/README.md) | Organización, rutas y comandos del cliente. |
| [Despliegue](docs/despliegue.md) | Configuración de Vercel/Neon/GitHub, despliegue, backup y restauración. |
| [Migración a Vercel](docs/qa-vercel-migracion.md) | Decisiones, validaciones locales y comprobaciones externas pendientes. |
| [Paridad financiera](docs/qa-excel-paridad.md) | Fórmulas, adaptaciones aprobadas y cobertura con fixtures. |
| [QA backend](docs/qa-backend-remediacion.md) | Hallazgos, correcciones y evidencia de las revisiones del servidor. |
| [Cierre QA frontend](docs/qa-frontend-cierre.md) | Correcciones posteriores a la revisión y límites de la comprobación. |
| [AGENTS.md](AGENTS.md) | Convenciones compartidas de trabajo y reglas por boundary. |
