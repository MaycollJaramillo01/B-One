# B One by Butterfly

Portal de diagnósticos organizacionales en español. React y Vite componen la interfaz. Express sirve la interfaz y la API en el mismo origen. El servidor utiliza PostgreSQL, con PGlite persistente para la demostración en Windows. Cada cuenta corresponde a una organización.

## Instalación desde GitHub

Con Node.js 24 ejecuta `npm ci` y `npm run build`. La primera compilación descarga MiniLM desde una revisión fija de Hugging Face y verifica los archivos por SHA-256. Para crear el primer administrador en una instalación nueva, con el servidor local detenido, ejecuta `npm run admin -- tu-correo@ejemplo.com`. Guarda la contraseña que se muestra una sola vez. Inicia con `npm start`.

## Demo en Vercel

Usa un proyecto con PostgreSQL dedicado a Preview y la variable `DATABASE_URL` en ese entorno. Crea el administrador en esa misma base con `node --env-file=.vercel/.env.preview.local server/admin.js tu-correo@ejemplo.com` después de descargar las variables con `vercel env pull .vercel/.env.preview.local --environment=preview`. Elimina el archivo privado después de usarlo. Despliega con `vercel deploy`. Abre `/#tests` con una sesión de administrador. La demo utiliza compras simuladas. Usa datos ficticios y mantén la base de producción separada. El despliegue en VPS se describe más abajo.

## Abrir en este equipo

1. Haz doble clic en **Iniciar B One.cmd**. También puedes ejecutar `npm start` y abrir http://127.0.0.1:4317.
2. En Inicio selecciona **Iniciar test gratuito**. El test inicial incluye seis preguntas. Puedes registrar una cuenta al terminar o iniciar sesión con una existente.
3. Para probar el rol administrativo en esta copia, consulta el archivo privado `.data/Acceso-local.txt`. Cambia la contraseña en Configuración y retira ese archivo cuando ya hayas guardado la nueva clave en un lugar seguro. La copia de distribución se entrega sin esta cuenta.
4. Cierra el proceso con Ctrl+C. Usa una sola instancia para trabajar con `.data/postgres`. No subas esa carpeta al VPS.

## Biblioteca y certificados

La instalación inicial incluye 14 tests. Hay un diagnóstico de partida, cinco diagnósticos especializados, cuatro tests generales y cuatro pruebas de conocimientos con certificado de aprobación interno. Las ocho incorporaciones son gratuitas. Consulta la sección [certificados](docs/Tests-y-casos.md#certificados-internos) para configurar el criterio de aprobación y la verificación.

## Crear tests y gestionar casos

Entra como administrador y abre **Crear tests**. Puedes redactar un test, duplicar y editar uno existente o pedir a MiniLM que arme un borrador según el objetivo. Las preguntas, opciones, puntos y pesos se administran desde la interfaz. La IA local está incluida y funciona sin clave de API. Los clientes actualizan el caso desde **Planes de evolución**. El equipo atiende las derivaciones desde **Administración → Casos pendientes**.

Consulta [tests y casos](docs/Tests-y-casos.md) para conocer los criterios, el cálculo y el proceso de revisión.

## Manual breve

- **Inicio** permite filtrar, consultar detalles y combinar diagnósticos. El inicial viene seleccionado. Si se eligen también diagnósticos pagos, se puede regresar a la selección después del test. Las compras se revisan antes de confirmar. En la demo se puede aprobar o rechazar el pago local sin introducir datos bancarios.
- **Mis diagnósticos** muestra evaluaciones disponibles y completadas. Al responder, el avance parcial se guarda en la pestaña actual. Se elimina al terminar o cerrar sesión. Los diagnósticos generales conservan un resultado por cuenta. Las pruebas con certificado permiten reintentos hasta aprobar y guardan cada resultado.
- **Mi organización** guarda los datos de la empresa al confirmar el quinto paso. Las respuestas largas y el año son opcionales.
- **Mis reportes** ofrece el historial y la descarga de cada reporte en PDF. **Planes de evolución** permite cambiar de diagnóstico y marcar las tres iniciativas. El PDF se genera a partir de los resultados guardados.
- **Configuración** contiene los pagos, el cambio de contraseña y el cierre de sesión. **Ayuda y contacto** guarda las consultas y las envía por SMTP si está habilitado. Si la entrega falla, quedan visibles en Administración para atención manual.
- **Administración** permite consultar clientes, revisar perfiles, suspender o restablecer cuentas de clientes, buscar compras, descargar reportes y atender mensajes. La suspensión invalida las sesiones del cliente.

## Desarrollo y comprobación

Usa Node.js 24 o superior y npm. En una copia limpia ejecuta `npm ci`, `npm run build` y `npm start`. Repite la compilación al modificar la interfaz. Reinicia el servidor al cambiar la API. Para crear una cuenta administrativa local en otra copia, detén el proceso y ejecuta `npm run admin -- correo@ejemplo.com` con una dirección sin registrar.

- `npm test` verifica la API, los permisos, el procesamiento y las integraciones con datos de prueba. Usa PostgreSQL embebido en memoria y un servidor SMTP local. Simula las respuestas de Wompi y OpenAI.
- `npm run test:ui` requiere Chrome, la compilación y el puerto local 4321 libre. Playwright inicia el servidor temporal automáticamente, valida cliente y administrador y genera capturas en test-results.
- `server/catalog.js` contiene el catálogo piloto, los precios en COP, las preguntas y las acciones. Mantén los identificadores estables si ya hay compras.
- `server/services.js` contiene el cálculo, la consulta a IA, los correos y la pasarela. La escala inicial asigna 0, 25, 50, 75 y 100. Los tests admiten puntos y pesos propios. Se redondea el promedio ponderado. Los umbrales piloto son 35, 60 y 80 puntos. Los planes priorizan hasta tres dimensiones con menor puntuación. El seguimiento de IA ajusta la prioridad según el contexto y la evolución del caso. Los empates conservan el orden del cuestionario.
- `server/db.js` inicializa las tablas. La contraseña se deriva con scrypt y sal aleatoria. Las sesiones usan una cookie HttpOnly y un identificador aleatorio cuyo hash se conserva siete días. La sesión determina el propietario de cada operación.
- `server/pdf.js` genera la plantilla. `src/account.jsx` contiene el aviso de registro provisional. La versión actual carece de verificación automática del correo y de recuperación de contraseña por correo.

## Antes de usar datos reales

Validar con B One el banco piloto de 130 preguntas, la escala, los criterios, los precios, la duración estimada, el tratamiento de datos, las condiciones de uso y la marca recreada. Definir retención y atención de solicitudes de usuarios. Los resultados son orientativos. Las pruebas de integración en las cuentas del cliente y en el VPS siguen pendientes.

Consulta [instalación en VPS](docs/VPS.md) y [referencias de diseño](docs/Diseno.md).
