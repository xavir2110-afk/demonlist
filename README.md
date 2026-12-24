# Personal Demon List

Sitio de Geometry Dash servido por Node.js. El ranking solo publica victorias aprobadas; los videos pendientes se guardan fuera de los archivos públicos y se revisan desde **Ranking → Acceso de moderación**.

El ranking registra niveles completados: los intentos reportados no tienen un límite. Al aprobar un video, se acredita al jugador el puntaje de la carta correspondiente. La revisión y los videos pendientes requieren el token privado de administrador.

## Iniciar en local

Requiere Node.js 20 o posterior.

```sh
npm install
cp .env.example .env
```

Genera un token privado y reemplaza el valor de `ADMIN_TOKEN` en `.env`:

```sh
openssl rand -hex 32
```

Genera también un valor diferente para `AUTH_SECRET`; este cifra los contactos guardados y firma las sesiones:

```sh
openssl rand -hex 32
```

Configura el envío de códigos con los secretos de Resend (`RESEND_API_KEY`, `EMAIL_FROM`) y/o Twilio (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`). Para correo, `EMAIL_FROM` debe ser un remitente verificado en Resend; el teléfono de Twilio debe estar en formato internacional. Si el proveedor de un método no está configurado, la web mostrará un error claro al solicitar el código.

Para pruebas locales sin proveedores de correo o SMS, `.env` puede usar `ALLOW_DEV_AUTH=true`. El código aparecerá en la web y en la terminal del servidor. Nunca habilites esta opción con `NODE_ENV=production`.

Inicia el sitio:

```sh
npm start
```

Abre `http://127.0.0.1:3000`. Los videos aceptados son MP4, WebM y MOV, con un límite inicial de 100 MB. Una prueba rechazada se elimina; las pruebas aprobadas se muestran como enlaces públicos en el ranking.

Si abres el HTML con `file://` o con la extensión Live Server, la página puede mostrarse, pero los videos no se guardan: esos métodos no ejecutan la API Node. Ejecuta `npm start` y usa la dirección `http://127.0.0.1:3000`.

## Cuentas de jugadores

Los jugadores crean una cuenta con usuario de Geometry Dash, correo o teléfono y contraseña. El código enviado al contacto debe verificarse antes de crear la cuenta. Las contraseñas se almacenan como hashes scrypt y los contactos se cifran; no se muestran en el ranking. El usuario registrado aparece en el ranking. El usuario y las pruebas no constituyen por sí mismos una verificación oficial del perfil de Geometry Dash; las pruebas siguen siendo privadas hasta que el administrador las aprueba.

Para aceptar una victoria, la prueba debe ser una grabación continua de pantalla desde el intento hasta el 100%; debe incluir audio con los clics o pulsaciones y no debe presentar cortes, hacks, cheats, velocidad modificada ni herramientas que automaticen el nivel. El usuario registrado debe coincidir con el jugador que envía la prueba. La aprobación final corresponde a KOMYCKENLY y puede rechazarse si la grabación es incompleta o dudosa.

## Reto: La Cadena de Demons

El reto nuevo se anunciará con un spoiler y una cuenta regresiva, y se revelará el 1 de enero de 2027 a las 00:01 (UTC−6); no reemplaza la Ruleta. Parte de BuTiTi II y cada demon completado determina la letra inicial del siguiente. La página guarda el registro de la cadena localmente en el navegador. El jugador debe confirmar manualmente la verificación del nivel y su tier en GDDL/AREDL; el sitio no consulta esas listas en vivo.

## Despliegue

- Sube el proyecto a un proveedor que ejecute aplicaciones Node.js; GitHub Pages por sí solo solo sirve archivos estáticos y no puede recibir ni guardar los videos.
- Para empezar, crea un **Blueprint de Render** desde el repositorio; Render detectará el archivo `render.yaml` y configurará el Web Service. Introduce los secretos de Resend que solicite para activar el envío de códigos por correo. La aplicación sirve la página y la API desde el mismo origen; usa la URL `onrender.com` para entrar al ranking, no la URL de GitHub Pages.
- La configuración incluida usa el plan gratuito y almacenamiento temporal: Render puede detener el servicio y perder las cuentas, envíos y videos al reiniciar o volver a desplegar. Es solo para probar. Para conservar esos datos, cambia a un plan compatible y conecta un disco persistente en `/var/data`, ajustando `DATA_DIR=/var/data`.
- Render necesita un servicio de pago para adjuntar un disco persistente. Móntalo en `/var/data`; configura `DATA_DIR=/var/data`, `HOST=0.0.0.0`, `TRUST_PROXY=true` y `NODE_ENV=production`. El directorio mantiene las cuentas, los envíos y los videos entre reinicios. Un servicio sin disco persistente puede perder los datos.
- Usa HTTPS y configura `ADMIN_TOKEN` como secreto del entorno del servidor, no en el código ni en el navegador.
- Configura `AUTH_SECRET` como otro secreto aleatorio, distinto de `ADMIN_TOKEN`.
- Añade `RESEND_API_KEY` y `EMAIL_FROM` para acceso por correo; para SMS añade `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` y `TWILIO_FROM_NUMBER`. No pongas esos valores en archivos públicos ni los compartas en chats.
- Usa `DATA_DIR` en un volumen persistente con acceso restringido al usuario del proceso. Ese directorio contiene cuentas, códigos temporales, `submissions.json` y videos; no lo montes como carpeta estática pública.
- Ajusta `MAX_VIDEO_MB` al límite de subida del proveedor. Si el servidor está detrás de un proxy inverso de confianza, activa `TRUST_PROXY=true` para que el límite de envíos use la IP de origen.
- Respalda el directorio de datos de forma privada. La página y la API deben servirse desde el mismo origen.

El panel privado acepta el token mediante `Authorization: Bearer`. No se guarda en el navegador después de cerrar la sesión. Las solicitudes de video están limitadas y el servidor no ofrece una ruta pública para pruebas pendientes o rechazadas.
