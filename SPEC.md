# Especificación del Proyecto: La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña que permite a los usuarios escribir una carta dirigida a Santa Claus —indicando su nombre, ciudad y mensaje— y recibir de inmediato una respuesta personalizada en formato de postal del Polo Norte, además de consultar las cartas enviadas recientemente en el buzón compartido.

El proyecto está construido desde cero para ser ligero, responsivo y listo para desplegarse como contenedor en **Google Cloud Run**.

---

## 2. Stack técnico

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, salida `standalone`)
- **UI / Biblioteca:** React `19.3.1`
- **Lenguaje:** TypeScript (`^5`)
- **Estilos:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) y CSS personalizado para el marco postal (`.postal-border`)
- **Runtime / Contenedor:** Node.js (`node:22-alpine` en Docker)
- **Despliegue objetivo:** Google Cloud Run (puerto `8080`, `0.0.0.0`)

---

## 3. Funcionalidades

### Formulario de envío (`src/app/page.tsx`)
- Diseño responsivo en dos paneles (apilado en móvil, dos columnas en escritorio).
- Tres campos obligatorios:
  - **Tu nombre** (`nombre`)
  - **Tu ciudad** (`ciudad`)
  - **Tu carta para Santa** (`carta`), con contador de caracteres en vivo y límite máximo de **500 caracteres**.
- **Chips de sugerencias rápidas**: botones que insertan o complementan ideas festivas directamente en el área de texto respetando el límite de 500 caracteres.
- Validación tanto en cliente como en servidor, con mensajes de error claros si falta algún campo o se excede el límite.
- Botón principal **"Enviar carta al Polo Norte"** con estado de carga mientras se procesa la solicitud.

### Postal de Santa
- Al enviar el formulario, la vista muestra el estado de carga **"Los elfos están entregando tu carta..."**.
- Al recibir la respuesta de `POST /api/carta`, se despliega una **postal navideña** con borde rayado clásico, etiqueta de destinatario (`nombre` y `ciudad`), sello oficial del Polo Norte (`25 DIC ★ OFICIAL`), matasellos y el cuerpo de la respuesta de Santa.

### Cartas recientes
- Pestaña **"Cartas recientes"** dentro del buzón postal navideño (panel derecho), alimentada por `GET /api/carta`.
- Muestra un contador con la cantidad de cartas almacenadas, el nombre del remitente, su ciudad, la fecha/hora de envío y un extracto de la carta.
- Permite abrir cualquier carta reciente en la pestaña **"Postal de Santa"** para volver a leer la respuesta correspondiente.

---

## 4. Estructura de archivos

```text
correspondencia_santa/
├── .dockerignore              # Excluye node_modules, .next, .git, .env*, etc. del contexto Docker
├── .gcloudignore              # Excluye node_modules, .next, .git, .env*, etc. al desplegar en GCP
├── .gitignore                 # Reglas estándar de Next.js + exclusión de .env*
├── Dockerfile                 # Build multi-etapa para producción en Cloud Run (puerto 8080)
├── SPEC.md                    # Documentación y especificación del proyecto
├── next.config.ts             # Configuración de Next.js con output: 'standalone'
├── package.json               # Dependencias y scripts (dev, build, start, lint)
├── tsconfig.json              # Configuración de TypeScript
├── public/                    # Archivos estáticos públicos
└── src/
    ├── app/
    │   ├── api/
    │   │   └── carta/
    │   │       └── route.ts   # Endpoints POST (crear/responder) y GET (listar recientes)
    │   ├── globals.css        # Configuración Tailwind v4 y estilo .postal-border
    │   ├── layout.tsx         # Layout raíz en español y metadatos
    │   └── page.tsx           # Interfaz principal de dos paneles
    └── lib/
        └── santa.ts           # Plantillas de generarRespuesta() y almacén en memoria
```

---

## 5. Cómo correr en local

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Modo desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

3. **Modo producción local (simulando `standalone`):**
   ```bash
   npm run build
   npm run start
   ```
   También puedes verificar tipos y linter con:
   ```bash
   npx tsc --noEmit
   npm run lint
   ```

---

## 6. Cómo desplegar en Cloud Run

El proyecto incluye `output: "standalone"` en `next.config.ts`, un `Dockerfile` multi-etapa configurado en `0.0.0.0:8080` y los archivos `.dockerignore` y `.gcloudignore`.

### Opción A: Despliegue directo desde el código fuente (recomendada)
```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

### Opción B: Construir imagen con Docker / Cloud Build y desplegar
```bash
docker build -t gcr.io/TU_PROYECTO_ID/correspondencia-santa:latest .
docker push gcr.io/TU_PROYECTO_ID/correspondencia-santa:latest

gcloud run deploy correspondencia-santa \
  --image gcr.io/TU_PROYECTO_ID/correspondencia-santa:latest \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

---

## 7. Decisiones tomadas

- **Respuestas prediseñadas sin IA por ahora:** La generación de respuestas vive aislada en `generarRespuesta({ nombre, ciudad, carta })` dentro de `src/lib/santa.ts`. Se eligió una función `async` que selecciona entre 4 plantillas en español (con menciones a los elfos, Rodolfo y el trineo) para mantener una interfaz idéntica a la de una futura llamada a un modelo de lenguaje.
- **Almacenamiento en memoria:** Las cartas enviadas se guardan en un arreglo en memoria del servidor (`globalThis.__cartasSanta` en `src/lib/santa.ts`), con un tope de **50 cartas recientes** (`MAX_CARTAS_EN_MEMORIA`). Esto evita configurar una base de datos en esta primera versión y sobrevive recargas en desarrollo, aunque los datos se reinician cuando la instancia del servidor o contenedor se detiene o escala a cero.
- **Tipografías del sistema:** Se utilizan pilas de fuentes locales del sistema (`system-ui` / `Georgia`) en `src/app/globals.css` en lugar de descargar fuentes remotas en tiempo de compilación, lo que permite construir la aplicación y la imagen Docker sin depender de conectividad externa a Google Fonts.
- **Salida `standalone`:** Habilitada en `next.config.ts` para reducir drásticamente el tamaño de la imagen final en Cloud Run al copiar únicamente los archivos trazados necesarios y `server.js`.

---

## 8. Pendientes

- **Conectar un modelo de IA para las respuestas de Santa:** Reemplazar la selección de plantillas en `generarRespuesta()` (`src/lib/santa.ts`) por una integración con un modelo de IA (por ejemplo, Gemini API) que responda de forma personalizada al contenido específico de cada carta manteniendo el tono cálido y festivo.
- **Persistencia permanente de las cartas:** Migrar el almacén en memoria hacia una base de datos persistente (por ejemplo, Cloud Firestore, Cloud SQL o Redis/Memorystore) para conservar el historial entre reinicios y múltiples réplicas de Cloud Run.
- **Moderación y límites de uso:** Incorporar filtros de contenido antes de generar/mostrar cartas públicas y rate limiting en `POST /api/carta` cuando la aplicación pase a producción abierta.
