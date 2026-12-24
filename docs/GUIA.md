# Guía de Onyx Client (todo gratis con GitHub)

> **Resumen rápido (noviembre 2026)**
> - **Desde la 1.9.0 todo se llama Onyx Client (de Onyx Studios).** Antes se llamaba Kopi. Por dentro se mantienen algunos identificadores antiguos a propósito, para que nadie pierda nada: los ids `kopi-team`, `kopi-beta`, `kopi-creator` de las insignias, el id `kopi` de la capa Onyx y el campo `kopiSkins` de las instancias. Los mods del launcher (`kopi-skins-*`, `kopi-perf-*`, `kopi-friends-*`) y la carpeta Imágenes/Kopi Client se renombran solos.
> - **Plugins del servidor:** `KopiGuard.jar` pasa a ser `OnyxGuard.jar` (1.1.0) y `KopiSkins` pasa a `OnyxSkins` (1.1.0). Copian solos la clave y los ajustes, y apagan el antiguo si sigue puesto. Los antiguos siguen funcionando.
> - **Código y descargas:** todo en `kewinnsinhoo/onyx-client`. Se compila con GitHub Actions **en este mismo repo** (lo que acordamos con GitHub Support al recuperar la cuenta: nada de compilar el código desde otro repo ni de borrar ejecuciones).
> - **Publicar una versión de Onyx:** sube `version` en `package.json`, sube los cambios y en `onyx-client` → Actions → **Publicar nueva versión** → Run workflow. Los launchers 1.2.x y 1.3.x se actualizan solos desde aquí.
> - **Launchers de marca:** se crean y compilan desde el panel (Launchers). Se fabrican con **Launcher de marca** en este repo y se publican en la release `brand-<id>`.
> - **Secretos:** `GITHUB_TOKEN` en Cloudflare `onyx-panel` (mandar fabricar marcas: token fine-grained de `onyx-client` con **Actions: lectura y escritura** y **Contents: lectura**).
> - `onyx-client-releases` ya no se usa.
> - Notificaciones, creadores, studios y términos del launcher: `web/data/` (se publican en `onyxclient.site/data/`).
> - Instancias, códigos, eventos y referidos: en Onyx Panel. El sistema antiguo de `onyx-data` ya no se usa.
> - **Capas de Onyx (1.4.7):** en Skins → Capas hay un apartado con capas exclusivas del cliente, animadas y dibujadas por código en `src/renderer/js/capes.js` (pixel art 10×16, como Minecraft). Se pueden «Probar» en el muñeco 3D. Por ahora ninguna se puede conseguir; aún no se ven dentro del juego.
> - **Regalar capas (panel):** en Onyx Panel → **Capas de Onyx** (solo el Creador) pulsas una capa, escribes uno o varios nombres de Minecraft (separados por comas) y **Regalar**. Ahí ves quién la tiene y quién la lleva puesta, y puedes quitarla. Para el juego, el panel fabrica la capa animada en `panel.onyxclient.site/capes/<nombre>.png` (para el mod Cape Provider en Fabric) y una quieta para CustomSkinLoader. El dibujo de las capas está dos veces, en `src/renderer/js/capes.js` (launcher) y `panel/public/js/cape-art.js` (panel): si cambias una, cambia la otra (una prueba lo avisa). En el launcher (Skins → Capas) el jugador ve «Tus capas» y pulsa **Ponérmela**. En las instancias **Fabric** el launcher pone solo el mod **Cape Provider** (y **Fabric API** si la instancia no la trae), como `mods/onyx-skins-*.jar`, y lo configura para pedir las capas al panel: así se ven **animadas** (en Fabric 1.21.1 o más nuevo). En el resto se ven quietas con CustomSkinLoader. Si el studio ya trae otro mod de capas (MinecraftCapes, Capes…), no se pone Cape Provider porque no pueden ir juntos.
> - **Instancia bloqueada con pre-descarga:** si el studio bloquea la instancia pero deja la pre-descarga, el launcher enseña «Instancia bloqueada» arriba y una tarjeta «Pre-descarga abierta» con «Descargar ya».
> - **Skins de Onyx en el juego (sin tocar el servidor):** en las instancias con Fabric, Quilt, Forge o NeoForge el launcher pone solo el mod **CustomSkinLoader** (de Modrinth, la versión que toca) como `mods/onyx-skins-*.jar` y lo configura en este orden: la skin que mande el servidor, luego Onyx (`panel.onyxclient.site/csl/`, skins elegidas en el launcher) y luego Mojang (premium). Guarda la última skin conocida de cada jugador por si Mojang dice "demasiadas peticiones" (429). Se puede desactivar por instancia en el panel (Juego → Skins de Onyx). En Vanilla no hay mods: ahí sirven los plugins de servidor.
> - **Onyx Skins (plugins de servidor, opcional):** plugins en `server-plugins/` para Paper/Purpur/Folia, Velocity y BungeeCord/Waterfall. Se compilan en Actions → **Onyx Skins (plugins)** (marca «publicar» para sacar los .jar en la release `onyx-skins-v…`). Premium: su skin real. No premium: la que eligen en Onyx Client (el launcher la sube al panel y el panel la convierte con MineSkin; secreto opcional `MINESKIN_API_KEY` en Cloudflare `onyx-panel`).
> - **Antes de hacer privado este repo** hay que mover las descargas fuera de GitHub (por ejemplo a Cloudflare R2): en un repo privado nadie podría descargar ni actualizar.


En esta carpeta hay dos proyectos:

| Carpeta | Para qué sirve | ¿Cada cuánto lo tocas? |
|---|---|---|
| `onyx-client` | El programa (el launcher). GitHub lo compila solo para Windows, Mac y Linux. | Solo cuando quieras sacar una versión nueva |
| `onyx-data` | El contenido: códigos, instancias, creadores, avisos, estudios y términos. El launcher lo lee de internet. | Siempre que quieras añadir cosas |

Si cambias algo en `onyx-data`, **todos los launchers lo ven en 1-5 minutos sin reinstalar nada.**

---

## Paso 1 · Cuenta de GitHub y GitHub Desktop
1. Crea una cuenta gratis en **github.com**.
2. Instala **GitHub Desktop** (desktop.github.com) e inicia sesión con tu cuenta. Así subes las carpetas sin usar comandos.

## Paso 2 · Subir los dos repositorios (públicos)
Repite esto con `onyx-client` y después con `onyx-data`:
1. En GitHub Desktop: **File → Add local repository…** y elige la carpeta.
2. Te dirá que no es un repositorio: pulsa **"create a repository"** y después **Create repository**.
3. Pulsa **Publish repository**. **Quita la marca de "Keep this code private"** (tiene que ser público para que las descargas y las actualizaciones sean gratis).
4. Los nombres tienen que ser exactamente **`onyx-client`** y **`onyx-data`**.

> No tienes que escribir tu usuario de GitHub en ningún archivo: al compilar se rellena solo.

## Paso 3 · Login premium con Microsoft (Azure, gratis)
1. Entra en **portal.azure.com** con tu cuenta de Microsoft.
   - Si te deja entrar y ves el buscador de arriba, sigue al punto 2.
   - Si sale un error (por ejemplo "Interaction required" o algo del inquilino "Microsoft Services"), tu cuenta todavía no tiene "directorio". Crea la **cuenta gratuita de Azure** en **azure.microsoft.com/free** con la misma cuenta de Microsoft. Pide teléfono y una **tarjeta de crédito o débito normal** (no prepago): solo es para verificar que eres una persona. Puede aparecer una retención temporal de 1 USD que luego se devuelve. Registrar la app no cuesta nada.
2. Busca **"Microsoft Entra ID"** → **Registros de aplicaciones** → **Nuevo registro**.
   - Nombre: `Onyx Client`
   - Tipos de cuenta: **"Solo cuentas personales de Microsoft"**
   - URI de redirección: elige **"Cliente público/nativo (móvil y escritorio)"** y pega:
     `https://login.microsoftonline.com/common/oauth2/nativeclient`
   - Después, en **Administrar → Autenticación**, dentro de "Aplicaciones móviles y de escritorio" añade otra URI: `http://localhost` y guarda. Es la que usa el launcher para iniciar sesión **en tu navegador** (la primera sirve para la ventana de reserva).
3. Pulsa **Registrar**. En la página que se abre copia dos datos:
   - **"Id. de aplicación (cliente)"** → es el Client ID que va en el launcher.
   - **"Id. de directorio (inquilino)"** → lo pide el formulario de Mojang.
4. En **Autenticación**, activa **"Permitir flujos de clientes públicos" = Sí** y guarda. No hace falta crear ningún "secreto".
5. **Pide permiso a Mojang** en este formulario: **https://aka.ms/mce-reviewappid**. Acepta las condiciones y pon tu correo, el nombre `Onyx Client`, el Client ID y el Id. de directorio. Explica que es el launcher de tu estudio. Mojang revisa cada solicitud a mano y no da plazos. Mientras no te aprueben, el login premium muestra "Mojang aún no ha aprobado…". Las cuentas offline siguen funcionando.
6. Puedes poner el Client ID en el launcher (paso 5) antes de que llegue la aprobación. Cuando Mojang te apruebe, el login funcionará solo, sin publicar otra versión.

## Paso 4 · Discord (gratis)
1. Entra en **discord.com/developers/applications** → **New Application** → nombre `Onyx Client`.
2. En **OAuth2 → Redirects** añade exactamente: `http://127.0.0.1:53682/discord` y guarda.
3. Copia el **Client ID** (está en OAuth2).
4. Crea una invitación permanente de tu servidor de Discord (para el botón "Discord" del inicio).

## Paso 5 · Configurar `onyx-client/onyx.config.json`
Ábrelo con el Bloc de notas y cambia solo esto:
```json
"microsoftClientId": "el Id. de aplicación de Azure",
"discordClientId": "el Client ID de Discord",
"discordInvite": "https://discord.gg/tu-invitacion",
"reportWebhook": ""
```
- **Informes (botón ⚠ «Enviar informe») → Discord:** el launcher los manda al panel y el panel los reenvía a tu canal. En Discord: ajustes del canal → **Integraciones → Webhooks → Nuevo webhook → Copiar URL**. En Cloudflare → Workers → `onyx-panel` → Configuración → Variables y secretos → **Agregar** → tipo **Secreto**, nombre `DISCORD_REPORT_WEBHOOK`, valor la URL. (Así la URL no va dentro del launcher y nadie puede llenarte el canal de spam; además, máximo un informe por minuto por jugador.) `reportWebhook` aquí solo se usa si el panel no responde; mejor dejarlo vacío. Si nada funciona, el informe se guarda en el PC del jugador.

Después, en GitHub Desktop: escribe un mensaje abajo a la izquierda (por ejemplo "configuración"), pulsa **Commit to main** y luego **Push origin**.

## Paso 6 · Crear el launcher (los instaladores)
1. Entra en `github.com/TU-USUARIO/onyx-client` → pestaña **Actions**. Si te lo pide, pulsa "I understand… enable them".
2. Elige **"Publicar nueva versión"** → botón **Run workflow** → **Run workflow**.
3. Tarda unos 10-20 minutos. Cuando termine, en la página del repo entra en **Releases**:
   - Windows: `Onyx-Client-Setup-1.0.0.exe`
   - Mac: `Onyx-Client-1.0.0-arm64.dmg` (Mac M1/M2/M3/M4) o `-x64.dmg` (Mac Intel)
   - Linux: `Onyx-Client-1.0.0.AppImage`

Ese enlace de Releases es el que compartes con tus jugadores.

## Paso 7 · Sacar actualizaciones
1. En `onyx-client/package.json` sube el número de `"version"` (por ejemplo `1.0.0` → `1.0.1`).
2. Haz **Commit** y **Push** en GitHub Desktop.
3. Vuelve a ejecutar **Run workflow**.

Los launchers abiertos verán "Buscando actualizaciones…", la descargarán y se reiniciarán solos (como en el video).
Para una versión beta usa un número como `1.1.0-beta.1`: solo la recibirán quienes elijan el canal **Beta** en Ajustes → Acerca de.

---

## Onyx Panel (panel.onyxclient.site)

Desde la versión 1.2.0 las instancias, los códigos, los horarios y los eventos se gestionan en el **panel**, sin tocar archivos. Lo de `onyx-data` sigue funcionando para las instancias antiguas.

### Ponerlo en marcha (una sola vez)

1. **Cloudflare → Workers y Pages → Crear → Importar un repositorio** → elige `onyx-client`.
   - Nombre: `onyx-panel`
   - **Ruta / directorio raíz: `panel`**
   - Deja el comando de despliegue como viene (`npx wrangler deploy`). La base de datos (D1), el almacén de archivos (KV) y el dominio `panel.onyxclient.site` se crean solos.
2. **Discord Developer Portal → tu aplicación → OAuth2 → Redirects** → añade `https://panel.onyxclient.site/auth/callback`.
3. En la misma página copia el **Client Secret**. En Cloudflare → `onyx-panel` → **Configuración → Variables y secretos → Añadir** → tipo **Secreto**, nombre `DISCORD_CLIENT_SECRET`, pega el valor. (No lo pegues en ningún chat.)
4. Añade otro **Secreto** llamado `CREATOR_DISCORD_IDS` con tu ID de Discord (Discord → Ajustes → Avanzado → Modo desarrollador; luego clic derecho en tu perfil → *Copiar ID*). Varios IDs se separan con comas.
5. Abre `panel.onyxclient.site` y entra con Discord. Verás *Creador* en tu perfil y el studio **Onyx Studios** ya creado.

### Uso

- **Studios** (solo el Creador): crea studios nuevos; te da un enlace de invitación para su dueño.
- **Equipo**: invita a gente a tu studio con un rol (Lector, Editor, Administrador, Dueño).
- **Instancias → Nueva instancia**: nombre, versión y loader, aspecto y acceso. Al terminar te da el primer código.
- **Estado de los servicios**: `panel.onyxclient.site/status` (se comprueba cada 5 minutos).
- **Calendario público**: los eventos marcados como públicos salen en `onyxclient.site/calendario.html`.
- **Referidos**: el código de tu studio aparece en *Referidos*; los jugadores lo escriben en el launcher.

## Instancias y códigos de acceso (`onyx-data`)
**Código de prueba incluido:** `ONYX-DEMO-2026` → abre la instancia de ejemplo "Survival Onyx" (Minecraft 1.21.1 con Fabric).

### Crear una instancia
1. Copia `instances/ejemplo-survival.json` y renómbralo, por ejemplo `instances/eventos.json`.
2. Cambia `"id"` por el mismo nombre (`"eventos"`) y rellena el resto:
```json
{
  "id": "eventos",
  "name": "Eventos Onyx",
  "description": "Texto que verán los jugadores",
  "icon": "https://raw.githubusercontent.com/TU-USUARIO/onyx-data/main/img/eventos-icono.png",
  "banner": "https://raw.githubusercontent.com/TU-USUARIO/onyx-data/main/img/eventos-banner.png",
  "studio": { "name": "Onyx Studios", "logo": "https://raw.githubusercontent.com/TU-USUARIO/onyx-data/main/img/studio-logo.png" },
  "about": "Texto largo para la sección 'Sobre esta instancia'. Separa párrafos con una línea en blanco.",
  "premium": true,
  "minecraft": "1.21.1",
  "loader": { "type": "fabric", "version": "latest" },
  "server": { "address": "play.tuservidor.com", "port": 25565, "autoJoin": true },
  "files": [
    { "path": "mods/sodium.jar", "url": "https://cdn.modrinth.com/data/.../sodium.jar", "sha1": "opcional" }
  ]
}
```
- `premium: true` → solo pueden entrar cuentas de Microsoft (las offline no).
- `loader.type`: `vanilla`, `fabric`, `quilt`, `forge` o `neoforge`.
- `loader.version`: `"latest"` (la más nueva estable), `"recommended"` (solo Forge: la recomendada) o una versión exacta. Ejemplos:
  - Fabric / Quilt: `"0.16.5"`
  - Forge: `"47.3.0"` (para Minecraft 1.20.1) o `"10.13.4.1614"` (para 1.7.10)
  - NeoForge: `"21.1.77"` (para Minecraft 1.21.1). Para 1.20.1 usa el número de su web, p. ej. `"47.1.106"`.
- Funciona con todas las versiones de Minecraft de Mojang (también las antiguas y las snapshots). Forge desde la 1.6.4; NeoForge desde la 1.20.1. La primera vez que se abre una instancia con Forge o NeoForge tarda un poco más porque el launcher lo instala ("Instalando el loader").
- `server.autoJoin: true` → el juego entra directamente a tu servidor al abrirse.
- `files` → mods, configs o resource packs. Para los mods, copia el enlace de descarga del archivo en modrinth.com. Si quitas un archivo de la lista, el launcher también lo borra de los jugadores. Los mods que ponga el propio jugador no se tocan.
- Las imágenes las puedes subir a la carpeta `img/` del repo.
- `"maintenance": "Volvemos a las 18:00"` bloquea la instancia temporalmente.
- `studio` muestra "por Onyx Studios" arriba de la instancia, y `about` es el texto de "Sobre esta instancia".
- Si hay `server.address`, la instancia muestra los **jugadores conectados** en vivo (ej. 12 / 100).

### Packs `.onyxpack`
Un `.onyxpack` es un `.zip` con una carpeta `overrides/` dentro (por ejemplo `overrides/mods/`, `overrides/config/`, `overrides/resourcepacks/`).
En la página de una instancia: botón **⋯ → Instalar desde .onyxpack** copia todo eso dentro de la instancia. Sirve para pasar mods o configs a mano sin subirlos a GitHub.

### Crear un código
1. Abre `onyx-data/herramientas/generar-codigo.html` con doble clic (se abre en tu navegador).
2. Escribe el id (`eventos`), pulsa **Aleatorio** y luego **Generar línea**.
3. Pega la línea dentro de `codes.json`, separada por comas:
```json
{
  "28ae428a19e3370c9fa29bc4b890f4dc0d55e2d7199a7baa375eaad113422477": "ejemplo-survival",
  "la-linea-nueva...": "eventos"
}
```
4. **Commit → Push**. Comparte el código con tus jugadores. Para anular un código, borra su línea.

> En GitHub solo se guarda la "huella" del código, no el código. Aunque el repositorio es público, nadie puede adivinarlo.

### Otros archivos de `onyx-data`
| Archivo | Qué hace |
|---|---|
| `creators.json` | Pantalla **Creadores**: nombre, @usuario, `username` de Minecraft (para la skin 3D) y redes (`instagram`, `discord`, `x`, `tiktok`, `youtube`, `twitch`, `github`, `web`). |
| `notifications.json` | La campanita **Avisos**. `kind` puede ser `success`, `warn` o `danger`. Opcional: `url`. |
| `studios.json` | Estudios para el sistema de **Referidos** (código, nombre, logo). |
| `terms/es.md`, `terms/en.md` | Términos y condiciones. Se pueden editar cuando quieras. |

## Referidos con conteo automático (opcional, gratis)
Sin configurar nada, el ranking muestra los números que pongas a mano en `studios.json` (`players` y `monthly`).
Para que se cuenten solos:
1. Crea un proyecto gratis en **supabase.com**.
2. Ve a **SQL Editor**, pega el contenido de `onyx-client/supabase.sql` y pulsa **Run**.
3. En **Project Settings → API** copia la **Project URL** y la clave **anon public** en `onyx.config.json` → `supabase`.
4. Saca una versión nueva (Paso 7).

---

## Protección de mods (desde la 1.5.1)

- **El launcher no abre nunca la carpeta del juego**: no hay botón de carpeta en las instancias, ni «Carpeta de datos» en Ajustes, y «Capturas» lleva a la Galería del launcher.
- **Mods bajo llave (1.5.2):** mientras no se juega, los mods de cada instancia (todos los `.jar` de `mods/`, menos los públicos de Onyx) se guardan **cifrados** en `<carpeta de datos>/vault/<instancia>/`, con nombres al azar. En `mods/` no queda nada.
  - Al pulsar **Jugar** se abren (paso «Abriendo los mods»), se sincroniza con el studio y empieza el juego. Al **cerrar el juego** vuelven bajo llave.
  - Si el PC se apaga o el launcher se cierra con el juego abierto, se cierran solos la próxima vez que se abre el launcher.
  - La llave es una por ordenador y la protege Windows/macOS: copiar la carpeta `vault` a otro PC no sirve. Si la llave se pierde, los mods se vuelven a descargar al jugar.
  - **Mientras se juega (1.5.3, Fabric 0.14 o más nuevo):** la carpeta `mods/` sigue vacía. Los mods se abren en una carpeta temporal del sistema con nombre al azar (y cada mod con nombre al azar), Fabric los carga desde ahí (`-Dfabric.addMods`, que no sale en los registros) y al cerrar el juego se borra. En Forge/NeoForge/Quilt, mientras se juega están en `mods/` como siempre.
  - **Lo que no se puede evitar:** mientras el juego está abierto, los mods tienen que estar sin cifrar (Minecraft los necesita). Es una protección muy fuerte contra quien busca en la carpeta, pero ningún launcher puede impedirlo al 100 %.

## OnyxGuard: el anticheat (desde la 1.6.0)

- **Se activa en cada instancia:** Onyx Panel → editor de la instancia → pestaña **Protección**. Opciones: expulsar al momento a quien use un programa de trampas, permitir paquetes de texturas/shaders y avisar en un canal de Discord (webhook).
- **Qué vigila el launcher mientras se juega** (y la instancia lleva la etiqueta «OnyxGuard» en el launcher):
  - **Mod:** mods que no son del studio (al empezar o añadidos durante la partida). Los mods de Onyx (skins, rendimiento) no cuentan.
  - **Paquete:** paquetes de texturas o de shaders que no son del studio (si no se permiten).
  - **Archivo:** un archivo del studio cambiado durante la partida, o uno nuevo en `config/`. Lo que escribe el propio juego (opciones, servidores, registros, capturas, mundos) no cuenta, y se espera 1 minuto a que el juego termine de arrancar.
  - **Programa:** autoclickers, grabadores de macros, Cheat Engine, inyectores, editores de procesos… Solo se envían los que coinciden con la lista (`PROGRAMS` en `panel/src/guard.js`, se amplía sin sacar otra versión del launcher). Las ventanas de navegadores, Discord, OBS, etc. no cuentan aunque digan «auto clicker».
- **Página OnyxGuard del panel:** números, pestañas por tipo y estado, gravedad, búsqueda, instancia y fechas. Al pulsar una detección se abre el detalle (datos técnicos, mods cargados) con **Revisar**, **Descartar**, **Sancionar** (ban en esa instancia y se le cierra el juego) y **Expulsar** (solo si está jugando).
- **Límites:** como mucho 60 detecciones por partida y la misma cosa una vez cada 10 minutos. Los latidos pasan a ser cada 20 s para expulsar más rápido.
- **Foto y vídeo (1.7.0):** cada detección importante (no las leves, y como mucho 6 por partida) llega con una foto y un vídeo de 10 s **solo de la ventana de Minecraft** (sin sonido). Se ven en el detalle de la detección y se borran solos a los 30 días (se guardan en el KV `MEDIA`).
- **Cámaras en directo (1.7.0):** menú **Cámaras** del panel (editores, administradores y dueño). Cuadrícula de quien está jugando en instancias con OnyxGuard (imagen nueva cada ~5 s) y, al pulsar a alguien, se le ve en grande (~1–2 imágenes por segundo, más nítidas), con **Guardar captura**, **Pantalla completa** y **Expulsar**. La primera imagen tarda hasta 20 s (llega con el latido). No se graba nada: el panel solo guarda la última imagen de cada partida y la borra al acabar. El launcher solo manda imágenes mientras alguien mira.
  - En Mac hace falta que el jugador dé permiso para grabar la pantalla; si no, sale «Este equipo no permite capturar el juego». En Linux con Wayland no hay capturas.
- **Plugin del servidor (OnyxGuard 1.0.0, launcher 1.7.4):** `server-plugins/guard`. Vuelo, velocidad, alcance, clics y golpes a varios; no cuenta empujones, explosiones, cargas de viento, caídas, slime, tridente, élitros, agua, escaleras, vehículos, /fly ni lag. Cada instancia tiene una clave (panel → Protección → Plugin del servidor; tabla `guard_keys`). Avisa a `POST /api/srv/guard`; si el jugador juega con Onyx Client, la detección va a su partida y el siguiente latido pide foto y vídeo al launcher (`plays.snap`). Release: `onyx-guard-v1.0.0` (workflow «OnyxGuard (plugin del servidor)»). Más en `server-plugins/README.md`.

## Estadísticas del panel (desde la 1.7.4)

- Menú **Estadísticas** (cualquier miembro del studio). 7, 30 o 90 días y por instancia; todo en la hora de quien mira.
- Jugadores distintos, horas jugadas, jugadores nuevos (su primera partida) y los que vuelven (del periodo anterior), con flechas que comparan con el periodo anterior.
- Jugadores cada día (también como tabla), mapa de calor de a qué hora juega la gente con «la hora con más gente» (buena para eventos), horas por instancia y los 10 que más juegan.
- El cálculo está en `panel/src/studio-stats.js` (`computeStats`, probado con datos fijos).
- Está explicado en los términos del launcher (punto 8), en los 4 idiomas.

## Arreglo de cierres (desde la 1.7.5)

- Si Minecraft se cierra con un error (no cuando lo cierra el jugador ni cuando el studio le expulsa), el launcher lee el registro del juego, el informe de `crash-reports/` y el de Java (`hs_err_pid*.log`) de esa partida y explica qué pasó en una ventana, con un botón para arreglarlo.
- Qué reconoce (`src/main/crash.js`, probado con mensajes reales): sin memoria (sube la RAM), demasiada memoria para el PC (la baja), argumentos de Java que no valen (los quita), Java equivocada (vuelve a la automática), mod que falta / versión que no vale / mod repetido (reparar archivos o avisar al studio), archivo dañado (reparar), el modo rendimiento choca (lo apaga), un mod choca con otro, controlador de la tarjeta gráfica (AMD, Intel, NVIDIA: abre su página de descargas) y el resto con lo que dice el informe de Minecraft.
- Siempre hay «Enviar el error al studio» (el informe de siempre, ya con el error escrito) y «Ver detalles» con las líneas importantes.

## Novedades de la instancia (desde la 1.7.5)

- Panel → instancia → pestaña **Novedades**: el studio escribe lo nuevo (las líneas con «-» salen como lista). Se guardan las 30 últimas; al launcher le llegan las 10 últimas.
- Los cambios de archivos (mods que entran, salen o se actualizan) **ya no se apuntan solos** (desde el 23/11/2026): a los jugadores solo les llega lo que escribe el studio. Los apuntes automáticos viejos ya no se envían al launcher.
- En el launcher: botón **Novedades** con un contador en la instancia y un puntito en su icono del lateral. Desde la 1.8.12 ya no se abren solas: el jugador las abre con el botón si quiere. Las de antes de añadir la instancia no cuentan como nuevas.

## Novedades del launcher (desde la 1.7.6)

- La primera vez que se abre el launcher después de actualizarse sale una ventana «¡Onyx Client se ha actualizado!» con lo que trae la versión nueva (y las que se saltó, hasta 4). Recién instalado no sale nada.
- Se pueden volver a ver en Ajustes → Acerca de → **Novedades del launcher**.
- Están en `src/renderer/js/changelog.js`, contadas para el jugador y en es, en, ca y fr. **Cada versión nueva tiene que tener su entrada arriba del todo**: si no, la prueba «Novedades del launcher al día» falla y no se puede publicar sin darse cuenta.
- **Solo lo que de verdad le interesa a un jugador** (cosas nuevas que puede usar o arreglos que notará). Nada de cosas de studios, del panel, de OnyxGuard por dentro ni de los launchers de otros studios. Si una versión no trae nada así, su entrada va con `items: []` y no sale ningún aviso al actualizar.

## Jugar con amigos (desde la 1.7.7)

- En la instancia: botón **⋯ → Jugar con amigos → Activar**. Solo hace falta en el ordenador de quien abre el mundo.
- El launcher pone el mod **e4all** (o **e4mc** si no hay versión) como `mods/onyx-friends-*.jar`. Funciona con Fabric, Quilt, Forge y NeoForge; en vanilla no.
- Dentro del mundo: **Esc → Abrir en LAN**. El launcher ve la dirección (algo como `abc.e4mc.link`), **la copia sola** y la enseña en la instancia con un botón **Copiar**.
- Tus amigos la ponen en **Conexión directa**, o en el launcher: **Jugar con amigos → Únete a tu amigo** y entran directos.
- Si tus amigos no son premium, al abrir en LAN pon **Online Mode en OFF** (lo da e4all).

## Cuenta atrás (desde la 1.7.9)

- En el panel: **Instancia → Juego → Horario y bloqueo**. Pon la fecha en **Abre el** y deja encendida **Cuenta atrás grande en el launcher**. Opcional: el texto de encima, por ejemplo «IGNITE 4 empieza en».
- En el launcher:
  - La página de la instancia enseña días, horas, minutos y segundos en grande, con animación.
  - Los últimos 10 segundos laten.
  - Al llegar a cero sale confeti y «¡Ya está abierta!», y se puede jugar. Si el launcher está en segundo plano, llega un aviso de Windows o Mac.
  - En **Inicio** sale una cuenta atrás pequeña encima del botón Jugar.
- Si la instancia ya está abierta, cuenta hasta el **próximo evento** del calendario de esa instancia (público y en los próximos 60 días). Ejemplo: «Gran final IGNITE empieza en».

## Perfil público en la web (desde la 1.7.8)

- En el launcher: **Mi perfil → Tu perfil en la web → activar**. Sale el enlace `onyxclient.site/u/TuNombre`, con botones **Copiar** y **Abrir**.
- La página enseña:
  - la skin en 3D con la capa de Onyx animada;
  - Premium, «Jugando ahora» y «En directo» (si está emitiendo mientras juega);
  - las 3 insignias de la vitrina y todas las que tiene;
  - horas jugadas, racha más larga y desde cuándo juega;
  - sus canales.
- Está en español e inglés y se ve bien en el móvil.
- Si el jugador no lo activa (o lo apaga), la página dice «Este perfil no existe o es privado».
- Cómo funciona: la web tiene un pequeño programa (`web/worker.js`) que sirve `/u/<nombre>` con los datos del panel ya dentro. Así el enlace se ve bonito al pegarlo en Discord o Twitter.
- Algunos archivos de la web son copias de los del launcher. Si cambias uno, copia también el otro (una prueba lo comprueba):
  - `badges-ui.js`
  - `skin3d.js`
  - `onyx-capes.js`
  - `skinview3d.bundle.js`

## Insignias (desde la 1.7.7)

- **Jugadores**: en el launcher, **Mi perfil → Insignias**. Las ganan jugando y eligen 3 para su **vitrina**, que sale en su tarjeta. Cuando ganan una nueva, aparece una animación.
- **De Onyx** (salen solas):
  - Horas: 1, 10, 100, 500 y 1000.
  - Rachas de 7 y 30 días.
  - Explorador: 5 y 15 instancias.
  - **Juego limpio**: 50 h con OnyxGuard sin sanciones.
  - **Pionero**: empezó antes de 2027.
  - **Aniversario**: un año.
  - **Apoyo a un studio**.
  - **Staff de studio**.
  - Secretas: **Noctámbulo** y **Madrugador**.
- **Eventos**: quien juega la instancia de un evento mientras está en marcha gana la insignia de ese evento.
- **Del studio**: en el panel, **Jugadores → Insignias → Nueva insignia**. Pones nombre, icono, color y rareza, y eliges cómo se gana: **a mano** (escribes los nombres) o **sola** (X horas en una instancia, o jugarla).
- **Especiales** (solo el Creador, en esa misma página): **Equipo Onyx** y **Beta tester**.
- Todo se calcula en el panel con las partidas: nadie puede darse una insignia desde el launcher.

## Directos: Twitch, TikTok y Kick (desde la 1.7.7)

- **Jugadores**: en el launcher, **Mi perfil → Tus directos** ponen su canal. También sale en su tarjeta de perfil.
- **Studio**: en el panel, **Instancia → Directos**:
  - **Canales oficiales**: el canal donde emitís el evento. Cuando está en directo, sale el primero.
  - **En directo ahora**: quién está emitiendo esa instancia en este momento.
- En el launcher, la instancia enseña **«En directo ahora»** con miniatura, espectadores y un clic para abrir el directo.
- Se mira cada 5 minutos, solo de quien está jugando (y los oficiales).
- **Twitch** y **Kick** funcionan sin claves. Opcional, para más precisión: `TWITCH_CLIENT_ID` + `TWITCH_CLIENT_SECRET` y `KICK_CLIENT_ID` + `KICK_CLIENT_SECRET` como secretos del Worker.
- **TikTok** no deja comprobarlo siempre. Mientras juega, el jugador tiene un botón **«Estoy en directo en TikTok»** (dura 6 horas o hasta que deja de jugar).

## Instancias siempre al día (desde la 1.7.7)

- Mientras el launcher está abierto, descarga en segundo plano lo nuevo de tus instancias. Al darle a Jugar ya está todo.
- Se puede apagar en **Ajustes → Instancias siempre al día**.

## Editor de skins (desde la 1.7.7)

- **Skins → Editar** (la skin que llevas) o **Crear una skin**. Lápiz, goma, cuentagotas, cubo, espejo, capas, deshacer y vista 3D. Se guarda en tu biblioteca.

## Fichas de jugadores (panel)

- En el panel: **Jugadores → Fichas**. Busca un nombre y entra en su ficha.
- La ficha enseña horas jugadas, días que vino en el último mes, instancias, avisos de OnyxGuard, bans, grupos, reportes, insignias y directos.
- Desde la ficha puedes meterle en un grupo o sacarle.

## Grupos de jugadores (panel)

- En el panel: **Jugadores → Grupos**. Crea un grupo (por ejemplo «VIP» o «Testers») y añade nombres de Minecraft.
- En **Instancia → Acceso** enciende los grupos que pueden entrar. Solo ellos (y el staff) verán la instancia en el launcher.
- Si sacas a alguien del grupo o borras el grupo, deja de verla.

## Actualizar mods (panel)

- En **Instancia → Archivos → mods**, el botón **Buscar actualizaciones** mira en Modrinth si hay versiones nuevas para tu versión de Minecraft y tu loader.
- Marca las que quieras y pulsa **Actualizar**.

## Reportes de jugadores (desde la 1.8.1)

- En el launcher: en la instancia, botón **⋯ → Denunciar a un jugador**. Solo sale si has jugado a esa instancia.
  - Se elige a quién (salen los que están jugando ahora), el motivo (trampas, insultos, romper construcciones, aprovechar fallos u otro), un texto y una captura.
  - Captura: «Captura del juego ahora» o una de las hechas con **F2**.
  - Para evitar abusos: hay que haber jugado hoy, máximo 10 reportes por hora y no se puede repetir el mismo jugador en 10 minutos.
- En el panel: **Jugadores → Reportes**. Ves la captura en grande, el texto y cuántas veces han denunciado a ese jugador.
  - Botones: **Revisado**, **Descartar** o **Tomar medidas** (con una nota para el resto del staff). Queda en **Actividad**.
  - Las capturas se guardan 60 días.

## Rendimiento por instancia (desde la 1.8.1)

- En el panel: **Instancia → Rendimiento**. Se ven los últimos 30 días.
- Qué mide el launcher en cada partida (Minecraft no le da los FPS, así que no salen):
  - Cuánto tarda en cargar.
  - Cuánta memoria usa, comparada con la asignada y con la del PC.
  - Si se cierra con un error y por qué mod.
  - El PC del jugador: RAM, procesador y gráfica.
- Arriba salen **consejos**, por ejemplo «El mod iris ha cerrado el juego 6 veces» o «11 partidas se cerraron por falta de memoria».
- Solo cuenta a jugadores con Onyx Client 1.8.1 o más nuevo, en instancias del panel.

## Actualizaciones en Mac (desde la 1.8.2)

- En Mac el launcher no tiene certificado de Apple, y sin él el sistema normal de Mac no instala las actualizaciones: se quedaban en «Instalando actualización…».
- Desde la 1.8.2 el launcher descarga la versión nueva, comprueba que está bien, cambia la app por la nueva y se vuelve a abrir solo.
- Si no puede (por ejemplo, si se abrió desde el instalador .dmg en vez de desde Aplicaciones), lo explica y deja **Descargar a mano** o **Seguir sin actualizar**.
- Quien tenga una versión anterior a la 1.8.2 en Mac tiene que instalar la nueva a mano **una vez**. Desde ahí, se actualiza sola.
- **Compilar para Mac (23-11-2026):** GitHub casi no tenía Macs con chip Apple libres («capacity constraints») y cancelaba el Mac tras esperar. Ahora se compila primero en un **Mac Intel** (`macos-15-intel`, otra cola), que saca igual las dos versiones (Intel y chip Apple). Los reintentos alternan Intel y Apple. Las marcas usan Intel por defecto (`mac_runner`).
- La limpieza de las marcas ya **no borra los instaladores que aún nombra un `latest*.yml`**: si un sistema no se compila, sus jugadores siguen con su versión y su descarga.

## Errores de conexión (desde la 1.8.2, mejor en la 1.8.3)

- Antes salía «fetch failed», sobre todo en PCs con antivirus que revisan las webs (Avast, Kaspersky, ESET…), VPN o proxies.
- Desde la 1.8.3 el launcher se conecta igual que Google Chrome (usa los certificados y el proxy de Windows y Mac). Si así no puede, prueba con la otra forma y, en las descargas, lo intenta otra vez tras una pausa.
- Solo si falla todo dice qué web falló (Mojang, Microsoft, Modrinth, el panel…) y qué hacer.
- La prueba **Prueba de red** (en GitHub → Actions) comprueba todo esto en Windows, Mac y Linux con conexiones reales.

## Skins en instancias vanilla (desde la 1.8.4)

- Desde Minecraft 1.20.2, el juego **sin cuenta premium** no enseña las skins que manda el servidor: los no premium veían a todos con la skin por defecto.
- En instancias con Fabric, Quilt, Forge o NeoForge ya se arreglaba con el mod de skins (CustomSkinLoader).
- En instancias **vanilla**, a los jugadores **no premium** el launcher les pone ahora Fabric por debajo, solo con el mod de skins. Los premium siguen en vanilla.
- No hay que tocar nada en el servidor. Si el servidor bloquea clientes con Fabric, el studio puede apagarlo en **Instancia → Juego → Skins de Onyx**.
- Probado con Minecraft 1.21.1 real y cuenta no premium (prueba **Prueba del juego** en GitHub → Actions).

## Cámaras en vídeo (desde la 1.8.5)

- Antes las cámaras eran fotos sueltas que pasaban por el panel: ~1 imagen por segundo y con retraso.
- Ahora, al abrir a un jugador **en grande** en **Jugadores → Cámaras**, el vídeo va **directo del PC del jugador al navegador del staff** (WebRTC, como Discord o Meet): **720p a 30 imágenes por segundo**, con menos de 1 segundo de retraso. Arriba se ve la calidad real («En directo · 720p · 30 img/s»).
- Tarda unos segundos en conectar (lo que tarda el launcher en enterarse de que alguien mira). Mientras tanto, y si la conexión directa no se puede hacer, se ven las imágenes de siempre.
- **Guardar captura** guarda la imagen del vídeo a tamaño real.
- La cuadrícula de todas las cámaras sigue con imágenes pequeñas cada 12 s (para no gastar internet de los jugadores ni el límite diario de la base de datos).
- Hace falta Onyx Client 1.8.5 o más nuevo en el jugador. Solo se ve la ventana del juego, nunca la pantalla entera ni el sonido.
- En Mac el vídeo va en H.264 (lo hace el chip de vídeo del Mac).
- Opcional: con un TURN de Cloudflare (variables `TURN_KEY_ID` y `TURN_KEY_TOKEN` en el panel) conecta incluso con routers muy cerrados.
- Prueba **Prueba de cámaras** (GitHub → Actions): mide el vídeo de verdad en Windows, Mac y Linux.

## DNS seguro y fallos de conexión (desde la 1.8.6)

- Algunas compañías de internet o filtros de red cambian la dirección de ciertas webs (pasa con dominios nuevos como `.site` o `.xyz`). Entonces sale «No se pudo conectar … de forma segura» aunque el internet vaya bien.
- Desde la 1.8.6 la conexión tipo Chrome del launcher pregunta las direcciones con **DNS seguro** (Cloudflare y Google por HTTPS). Si en esa red no se puede, se usa el DNS normal.
- Cuando una conexión falla del todo, el launcher avisa al panel de **qué web y qué error** (sin nombre ni IP del jugador). El resumen se ve en `panel.onyxclient.site/api/public/neterrs?h=24` (web, error, país y compañía de internet). Se borra a las 2 semanas.

## Límite diario de la base de datos (importante)

- El panel usa la base de datos de Cloudflare (D1) en el **plan gratis**: unas **100.000 escrituras al día**. Si se pasan, todo lo que guarda algo falla (empezar partida, OnyxGuard, cámaras…) hasta las **00:00 UTC (7 p. m. en Colombia)**. El launcher lo explica con un aviso claro.
- El 22-11-2026 pasó con ~19 jugadores en ColonizadoSMP S3. Desde ese día el panel escribe mucho menos: el latido como mucho cada 45 s, la cuadrícula de cámaras una imagen cada 12 s y «quién está mirando» cada 8 s.
- Solución definitiva: **Workers Paid** de Cloudflare (5 $/mes): incluye 10 millones de peticiones y 50 millones de escrituras al mes. **Activado el 22-11-2026.**

## Alertas de OnyxGuard en Discord con foto y vídeo (desde el 22-11-2026)

- En **Instancia → Protección**, en «Avisar en un canal de Discord», se pega un webhook de Discord.
- Cada detección llega al canal: primero el aviso con el jugador y qué se detectó, y unos segundos después **la foto** (se ve en grande) y **el vídeo** del momento (se reproduce en Discord). Solo las detecciones importantes llevan foto y vídeo, igual que en el panel.

## Mover un launcher de marca a otro studio (Creador)

- En **Launchers → Todos los launchers de marca**, botón **Mover** en cada launcher → elegir el studio nuevo.
- Conserva su nombre, su enlace de descarga (`panel.onyxclient.site/l/<launcher>`) y sus instaladores, y se recompila solo para quedar conectado al studio nuevo.
- Un studio solo puede tener un launcher. Si el studio no existe, se crea antes en **Onyx → Studios → Nuevo studio**.

## «Este nombre lo usa otro jugador» (desde la 1.9.2)
Las cuentas no premium se protegen con una clave secreta que guarda el launcher, para que nadie le cambie la skin, la capa o el perfil a otro.

- **Cambia de launcher en el mismo PC:** el nuevo encuentra la clave del anterior (carpeta de datos del otro launcher o `onyx-keys.json`) y la usa solo.
- **Cambia de PC o pierde los datos, con el mismo internet:** el panel lo reconoce por la conexión (guarda una huella, no la IP) si el dueño entró desde ella en los últimos 30 días.
- **Ninguna de las dos:** panel → **Capas** → abajo del todo, **Soltar nombre**. Conserva skin, capas y perfil; el próximo launcher que entre con ese nombre se lo queda.

## Si se borra un studio con launcher propio (desde la 1.9.1)
Quien tenga su launcher instalado ve una pantalla «<studio> ya no está disponible» con el botón **Descargar Onyx Client** (también en su página de descarga). Sale al abrirlo y, si estaba abierto, en menos de un minuto o dos. Hace falta que el launcher se haya actualizado a la 1.9.1 o más nueva. Si solo quieres cambiarlo de studio, usa **Launchers → Mover** antes de borrar.

## Launcher de marca: todo con la marca (desde la 1.8.8)

- Los textos dicen el nombre de la marca: «Onyx Client» → nombre completo (p. ej. «Nova Launcher»), «Onyx» → nombre corto («Nova»), «OnyxGuard» → «NovaGuard». Solo dos frases siguen hablando de Onyx a propósito: «con la tecnología de Onyx Client» y «Este código es de otro studio. Úsalo en Onyx Client.».
- En vez del pulpo de Onyx sale el **logo** de la marca (o su icono si no tiene logo): inicio de sesión y tarjeta del perfil.
- Fondos, tarjetas, bordes y brillos usan el color principal de la marca. Con colores claros (como el blanco) el texto de los botones va oscuro para que se lea.
- La página del navegador al iniciar sesión con Microsoft dice el nombre del launcher.
- **Discord («Jugando …»):** ese nombre es el de la aplicación de Discord. Para que ponga el nombre del launcher: en discord.com/developers/applications → **New Application** con el nombre del launcher → en **OAuth2** añadir el redirect `http://127.0.0.1:53682/discord` → copiar el **Application ID** → pegarlo en **Launchers → Aplicación de Discord** → **Guardar** y **Compilar launcher**.
- Las capas se siguen llamando como en Onyx (p. ej. la capa «Onyx» sale como «Nova»), pero el dibujo es el mismo.

## Marcos y fondos de perfil (desde la 1.8.15)

- **Marco:** va alrededor de la cara del jugador (avatar de la barra lateral, menú, tarjeta de «Mi perfil» y su perfil de la web). **Fondo:** detrás de su tarjeta (launcher y web). Todos son SVG animados.
- El dibujo está en `src/renderer/js/cosmetics.js`, con **dos copias iguales**: `panel/public/js/cosmetics.js` y `web/assets/onyx-cosmetics.js`. Si cambias uno, cópialo a los otros (hay prueba).
- Quién tiene qué: los **gratis** (Plata, Noche estrellada) todo el mundo; los **de insignia** (marco Creador y fondo Trono → insignia «Creador»; marco Equipo Onyx → «Equipo Onyx») quien la tenga; el resto **se regala** desde el panel → **Marcos y fondos** (solo el Creador). Más adelante también la ruleta.
- El jugador se los pone en **Mi perfil → Marcos y fondos**. Los que no tiene salen con candado y cómo conseguirlos; los de insignia no salen si no los tiene.
- Panel: tablas `look_owned` y `look_worn`; rutas `/api/l/looks`, `/api/l/look`, `/api/onyx/looks/...`; el perfil público lleva `look: { frame, bg }`.

## Capas personales y capas HD (desde la 1.8.17)

- **NickooVXS** (1.8.17): sacada de un paquete de texturas de CreateTextures (los 32 fotogramas estaban dentro del shader). Se guarda como pixel art 10×16 («pal» + «px», un carácter por píxel).
- **Tachanaki v2** (1.8.18): capa **HD** (8 veces más detalle). Una capa con `hd: { scale, sheet, still }` trae su textura de Minecraft de verdad (imágenes en data URL): `sheet` = animada, fotogramas de 64·k × 32·k uno debajo de otro a 100 ms (lo que pide Cape Provider); `still` = la quieta (para CustomSkinLoader). El launcher, el panel y la web la dibujan con todo el detalle; mientras carga, la versión pequeña (`pal`/`px`).
- Las dos son **exclusivas**: están en `NO_CAPES` de `panel/src/spin.js` (no salen en la ruleta). Se regalan en el panel → Capas de Onyx.
- Para añadir otra HD: usar el PNG animado (fotogramas apilados) y el quieto del zip, y copiar el bloque de `tachanaki2` en las tres copias de las capas.

## Ruleta diaria (desde la 1.8.16)

- En el launcher: menú → **Ruleta diaria** (un puntito dorado en tu cara cuando está lista). Una tirada por día del jugador (según su zona horaria) y como mínimo 6 h entre una y otra.
- Probabilidades (en `panel/src/spin.js`, `SPIN_ODDS`): 45 % «¡Casi!» (nada), 42 % rara, 10 % épica, 3 % legendaria (bajadas el 25-11-2026; antes 35/33/22/10). Se enseñan en la ruleta.
- El premio lo decide el panel: una capa, un marco o un fondo **que el jugador no tenga** de esa rareza (si ya los tiene todos, baja de rareza). Nunca salen los exclusivos: TACHAMANIKA, los gratis ni los de insignia (Creador, Trono, Equipo Onyx). Las comunes cuentan como raras.
- Lo ganado se guarda como si fuera un regalo con «por Ruleta» (se ve en el panel, en Capas de Onyx y en Marcos y fondos). Tabla `spins`; rutas `GET/POST /api/l/spin`.
- Para cambiar las probabilidades o quitar algo de la ruleta: `SPIN_ODDS` y `NO_CAPES` en `panel/src/spin.js`.

## Rol de Discord para jugar (desde la 1.8.20)
Para eventos: solo pueden jugar una instancia quienes tienen un rol concreto en tu Discord (por ejemplo «Nova Extremo»).

1. En Discord: Ajustes de usuario → Avanzado → activa **Modo desarrollador**.
2. Clic derecho en el icono de tu servidor → **Copiar ID del servidor**. Ajustes del servidor → Roles → clic derecho en el rol → **Copiar ID del rol**.
3. En el panel: Instancia → **Acceso** → activa **Rol de Discord para jugar** y pega los dos números. Pon el nombre del rol (lo ve el jugador) y, si quieres, la invitación del servidor.
4. Guarda. Al pulsar Jugar, el launcher pide al jugador vincular su Discord (una sola vez, en el navegador) y comprueba el rol. Sin el rol, no entra y ve qué le falta.

- El staff de la instancia entra siempre.
- Si a alguien le dan el rol, pulsa «Comprobar» y entra (como mucho tarda unos segundos).
- El servidor de Minecraft no bloquea por sí solo a quien entre sin Onyx; para eso usa la lista blanca del servidor o OnyxGuard.

## Cosas a saber
- **Windows** mostrará "Windows protegió su PC" porque el .exe no está firmado (la firma cuesta dinero). Hay que pulsar **Más información → Ejecutar de todas formas**.
- **Mac**: la primera vez, clic derecho sobre la app → **Abrir**. Si no deja, ve a **Ajustes del Sistema → Privacidad y seguridad → Abrir igualmente**. Si sale «Onyx Client está dañado» (versiones hasta la 1.4.8 sin la firma ad-hoc, o si macOS se pone pesado), abre **Terminal** y escribe `xattr -cr "/Applications/Onyx Client.app"` y pulsa Enter; después ya abre. Desde la 1.4.8 la app de Mac lleva una firma «ad-hoc» gratuita para que no salga ese aviso de «dañado». Sin firma de Apple, en Mac las actualizaciones automáticas no se instalan solas: hay que descargar la nueva versión desde Releases.
- **Loaders:** ahora mismo funcionan Vanilla, Fabric y Quilt. Forge y NeoForge se pueden añadir más adelante.
- **Skins:** en cuentas de Microsoft se cambian de verdad en Minecraft (64×64 o 64×32). En cuentas offline solo se ven dentro del launcher.
- **Probar en tu PC sin compilar** (opcional): instala Node.js 20, abre una terminal en `onyx-client` y ejecuta `npm install` y después `npm start`.
- Las carpetas de datos del juego están en `%APPDATA%\.onyxclient` (Windows), `~/Library/Application Support/onyxclient` (Mac) y `~/.onyxclient` (Linux).
