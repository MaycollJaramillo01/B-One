# Instalación en un VPS Linux

## 1. Preparar el servidor

Usa un dominio que apunte al servidor, Docker Engine con el complemento Compose v2 y los puertos TCP 80 y 443 disponibles. La configuración incluye Caddy. Si existe un proxy que ya utiliza esos puertos, integra allí las reglas equivalentes y ajusta la red antes de arrancar. La aplicación espera un proxy de confianza delante del servidor. Evita publicar PostgreSQL o el puerto de la aplicación.

Descomprime B-One-VPS.zip en un directorio nuevo, por ejemplo /opt/b-one. El ZIP tiene los archivos en su raíz. La carpeta de Windows contiene información privada local y no debe copiarse al servidor.

```sh
cd /opt/b-one
umask 077
cp -n .env.example .env
chmod 600 .env
openssl rand -hex 32
```

Guarda el valor aleatorio en POSTGRES_PASSWORD dentro de .env antes de iniciar la base por primera vez. Usa solo caracteres hexadecimales para que sea válido en la URL de conexión. Define DOMAIN con el dominio sin protocolo ni barra final. Mantén el mismo nombre del proyecto, datos y contraseña entre despliegues. Cambiar la contraseña en .env no modifica el rol de PostgreSQL ya creado.

## 2. Configurar servicios

- Para la primera validación, usa un dominio de pruebas y una base independiente. Configura WOMPI_PUBLIC_KEY, WOMPI_EVENTS y WOMPI_INTEGRITY del mismo entorno. En Wompi registra la URL de eventos `https://TU_DOMINIO/api/wompi`. La redirección a `/pago` se incluye al crear cada orden. El servidor comprueba el evento y consulta la transacción al proveedor, valida referencia, moneda e importe y habilita los productos aprobados. Los pagos sin confirmar permanecen pendientes. Las órdenes abandonadas se conservan en el historial. Si una orden queda pendiente después de un cargo, revisa los eventos del comercio antes de volver a pagar.
- La configuración vacía deshabilita el checkout en el VPS. La simulación de botones solo existe en la demo local. Usa las [llaves por ambiente](https://docs.wompi.co/docs/colombia/ambientes-y-llaves/), el [Checkout Web](https://docs.wompi.co/docs/colombia/widget-checkout-web/) y la [validación de eventos](https://docs.wompi.co/docs/colombia/eventos/) de Wompi. Al pasar a producción crea un entorno limpio para que las compras sandbox no otorguen accesos reales.
- MiniLM se ejecuta en la CPU del VPS, sin API externa. El contenedor incorpora la carpeta models. Para comenzar, dimensiona el conjunto con 2 vCPU y 4 GB de RAM y mide el consumo con la carga real. La primera consulta carga el modelo en memoria. El arranque añade la tabla definitions y las columnas reports.timeline y reports.attempt. La unicidad pasa de cuenta y test a cuenta, test e intento, sin eliminar los resultados existentes. El QR apunta al dominio configurado en la instancia que lo genera. Haz un respaldo antes de actualizar.
- OPENAI_API_KEY habilita resúmenes adicionales en los tests y la opción de redactar preguntas nuevas en el editor. OPENAI_MODEL admite un modelo compatible con [salidas estructuradas](https://platform.openai.com/docs/guides/structured-outputs). El servidor envía el nombre del diagnóstico, puntuaciones, preguntas de referencia y criterios, sin correo ni perfil. Al generar preguntas originales se envía el objetivo escrito. El cálculo de puntos es determinista. Si no hay clave o la respuesta falla se guarda una evaluación por criterios. El informe guardado no se recalcula al activar la IA.
- SMTP_URL contiene una URL SMTP con usuario y contraseña codificados para URL. Para TLS implícito usa `smtps://usuario:clave@host:465`. MAIL_FROM es el remitente autorizado y CONTACT_TO el buzón de B One. El usuario recibe un aviso al generarse su reporte. Las consultas quedan registradas aunque falle el correo. No hay reintento automático.

## 3. Iniciar y verificar

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail 50 app proxy backup
docker compose exec app npm run admin -- responsable@ejemplo.com
```

Sustituye la dirección de ejemplo por una dirección propia sin cuenta previa. Copia la contraseña generada y cámbiala al entrar. El comando no eleva cuentas registradas. Caddy solicita el certificado cuando el dominio es accesible. Comprueba `https://TU_DOMINIO/health`. Debe responder con el indicador ok en true.

1. Registra dos clientes de prueba y verifica que los resultados estén separados. Completa el perfil y comprueba el acceso del administrador.
2. Valida los flujos de aprobación y rechazo en Wompi sandbox, la llegada del evento y la habilitación automática. Prueba también cerrar la pestaña antes de regresar desde Wompi.
3. Completa un diagnóstico de pago y comprueba la etiqueta de IA, el PDF, la notificación y la recepción del contacto en el buzón.
4. Comprueba el respaldo y ensaya una restauración aislada. Activa las llaves reales solo después de validar contenidos, privacidad e integraciones. Al cambiar variables ejecuta `docker compose up -d`.

## 4. Operación y recuperación

El servicio backup guarda un archivo comprimido al iniciar y luego cada 24 horas en ./backups. Conserva aproximadamente 14 días. El almacenamiento en el mismo VPS no cubre la pérdida del servidor. Configura también una copia cifrada fuera del host y supervisa los registros y el espacio. Protege el directorio de copias y los secretos. Para obtener una copia manual usa un nombre nuevo.

```sh
umask 077
docker compose exec -T db pg_dump -U bone -d bone -Fc > "manual-$(date -u +%Y%m%d-%H%M%S).dump"
```

Ensaya la restauración en una base vacía con un nombre nuevo. Reemplaza el nombre del respaldo por el archivo elegido. Ejecuta los comandos por separado y detente ante cualquier error.

```sh
docker compose exec -T db createdb -U bone ensayo_bone
docker compose exec -T db pg_restore -U bone -d ensayo_bone --exit-on-error --no-owner < backups/ARCHIVO.dump
docker compose exec -T db psql -U bone -d ensayo_bone -c 'SELECT count(*) FROM reports'
```

Para actualizar, respalda primero, conserva .env, backups y los volúmenes, reemplaza los archivos del proyecto y ejecuta `docker compose up -d --build`. Evita eliminar volúmenes. El esquema inicial se crea al arrancar. Futuros cambios de esquema requerirán migraciones explícitas.
