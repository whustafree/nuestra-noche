# Nuestra Noche · v0.1

Postales, invitaciones y planes para parejas. Todo offline, sin cuenta y sin servidor.

## Estado

- [x] Motor de postales: 52 postales en 6 packs, PDF A6 a 300 ppp, imprimir/compartir
- [x] Cuota real de 3 postales al mes (persistida en SQLite) y VIP ilimitado
- [x] Licencias Ed25519 offline, un código para los dos teléfonos
- [x] Planificador: planes con día, hora, lugar, nota, modo sorpresa y cuenta atrás
- [x] Encuesta «Conoce a tu pareja»: 12 preguntas, respuestas por miembro y aciertos
- [x] Motor de regalos: cruza las respuestas de los dos con 26 regalos etiquetados, filtra por presupuesto
- [x] Momento del día: pregunta diaria, respuestas ciegas hasta que contestan los dos, racha
- [x] Modo discreto: avisos neutros (bandera persistida)
- [x] Marca de agua en la postal gratis, PDF limpio en VIP
- [x] Postal con foto y firma dibujada
- [x] Ruleta de planes
- [x] Resultado del test como imagen para compartir
- [x] Bloqueo biométrico en modo discreto
- [x] Carta animada por enlace (GitHub Pages, gratis)
- [x] Widget de Android y icono camuflado
- [ ] Postales físicas con envío (requieren imprenta y franqueo: coste por unidad)
- [x] Packs sueltos de $1,99
- [x] Mapa integrado con MapLibre + OpenStreetMap/CARTO (sin clave)

## Arrancar

```bash
npm install
npx expo start
```

Abre con Expo Go en el mismo WiFi. El archivo `src/app/` es la raíz de Expo Router.

## Licencias

```bash
npm run license:keygen                                        # solo la primera vez
npm run license:sign -- --id cliente-01 --email cliente@x.com # emite un código VIP ligado al correo
```

- Formato v2: `v2|id|vip|emitida|vence|sha256(correo en minúsculas)`, firmado con Ed25519.
- El correo **no se guarda en la nube**: viaja como hash dentro del código y la app comprueba localmente que el correo introducido coincide. Sirve solo para verificar que la cuenta VIP está activa.
- Los códigos v1 (sin correo) siguen siendo válidos por compatibilidad.
- La clave privada está en `keys/secret.hex` (ignorada por git). **Guárdala bien.**
- La pública va embebida en `src/license.ts`.

Licencia de prueba ligada a `prueba@ejemplo.com`:

```
NN1.76327c7072756562612d6c6f63616c7c7669707c323032362d31312d32335432313a34333a32322e3734335a7c6e6f6e657c38623137633266316363353133646539333139343231656166643765376363633739376664663863646663303163373235316335356463633862363935333765.0bc47ff00bf91b5e1d945b40e0204037be0b3a94792823dddfe744dfe08ae102a0ef6a66fc161b1c5ffd20f2bc36acc9c1d77eda9524d1a9d3e28ffad36e1500
```

Para probarla: Ajustes → escribe `prueba@ejemplo.com` y el código → Activar VIP. El mismo código vale en el otro teléfono con el mismo correo.

## Generar el APK en GitHub (sin cuenta de Expo ni EAS)

El repositorio ya incluye `.github/workflows/build-apk.yml`. Un runner de Ubuntu trae Java y el SDK de Android instalados, así que la compilación es gratis.

```bash
# 1. Crea un repo vacío en github.com y copia su URL
git remote add origin https://github.com/TU_USUARIO/nuestra-noche.git
git push -u origin master
```

En GitHub: **Actions → Build APK → Run workflow**. Cuando termine, entra en el run y descarga el artefacto **`nuestra-noche-apk`**. Dentro del ZIP está `app-debug.apk`: cópialo al móvil e instálalo (hay que permitir «instalar apps desconocidas»).

El APK de debug sirve para probar. Para vender conviene generar un release firmado con tu propio keystore; eso se añadirá como secreto de GitHub cuando tengas el repo.

También puedes descargarlo sin abrir GitHub con:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\download-apk.ps1
```

El resultado queda en `apk\app-debug.apk` (compilado solo para `arm64-v8a`, compatible con el POCO X3 Pro).
Repo: https://github.com/whustafree/nuestra-noche

## Widget e icono camuflado

- Widget de Android («Nuestra Noche»): se añade desde el lanzador; al tocarlo abre la app. Definido en `widget/` y registrado en `index.ts` antes de `expo-router/entry`.
- Icono camuflado: Ajustes → Privacidad → «Icono camuflado». Cambia el icono de lanzador por uno que parece una app de notas. El plugin `plugins/withDisguiseIcon.js` crea los `activity-alias` y copia el PNG en todos los `mipmap-*`.

## Mapa integrado

Pestaña **Cerca**: pide permiso de ubicación, consulta la API de Overpass (OpenStreetMap) y muestra floristerías, tiendas de regalo y moteles en un mapa MapLibre con teselas de CARTO. Sin clave de API y sin servidor propio. Al tocar un sitio se abre una hoja con Google Maps / Uber / DiDi / enviar dirección.

> MapLibre solo funciona con la **nueva arquitectura** de React Native (ya activada en `gradle.properties`) y necesita la build nativa generada por el workflow; no funciona en Expo Go.

## Packs sueltos ($1,99)

Cada pack se vende por separado con una licencia `pack:<id>`:

```bash
npm run license:sign -- --id cliente-02 --pack retos --email cliente@x.com
```

- El usuario pega el código en Ajustes → «Activar un código» (o pulsa el precio del pack y se precarga).
- En ese teléfono se desbloquea **solo ese pack**; los demás siguen pidiendo VIP o su propio código.
- La licencia VIP desbloquea todo y vale para los dos teléfonos.
- Varias licencias conviven en el mismo móvil (VIP + varios packs).
- Para probar: pack `retos` con correo `pack@ejemplo.com`:

```
NN1.76327c7061636b2d746573747c7061636b3a7265746f737c323032362d31312d32345430333a30343a31302e3737335a7c6e6f6e657c33363938646238666161643861353038636330336532346434373834333531333061306335306161663664313062343830313034633164373666373432336262.57c47a3e756b33a0e0f1ad00d12300295ee6fbe906ef037a0ca1c3d2156a69e9635f4750fb4ae0dea909df9ebd429ec2b683dfd8cf16f7944a6a83434b1b5e0c
```

## Carta animada

El botón «Enviar carta animada» del editor genera un enlace con **todo el mensaje dentro del hash** (`#c=<JSON>`). Quien lo abre ve el sobre animado en el navegador sin instalar la app y sin que se guarde nada en ningún servidor.

- Web: https://whustafree.github.io/nuestra-noche-carta/
- Código de la web: repo público `nuestra-noche-carta` (el código de la app sigue privado)
- Origen del enlace: `src/utils/cartaLink.ts`

## Aviso de versión nueva

La app consulta GitHub Releases al abrirse (y en Ajustes → «Buscar actualizaciones»). Si hay una versión mayor, muestra un aviso con botón **Descargar** que abre el APK de la release.

Para que salte el aviso, en cada release nueva hay que:
1. Subir el número en `app.json` (`version`, por ejemplo `0.1.1`).
2. Publicar la release en GitHub con tag `v0.1.1` y el APK adjunto.

Sin esos dos pasos la app no detecta cambios. El aviso aparece como máximo una vez al día por versión.

## Verificación

```bash
npx tsc --noEmit     # OK
npx eslint .         # OK
npx expo-doctor      # 20/20
npx expo export --platform android
```

## Estructura

- `src/app/` — pantallas (Expo Router)
- `src/data/content.ts` — postales, preguntas y catálogo de regalos
- `src/gifts.ts` — motor de recomendaciones (sin IA, sin red)
- `src/db/store.ts` — SQLite: cuota, planes, encuesta, momento del día
- `src/license.ts` — verificación Ed25519
- `src/utils/postcardHtml.ts` — HTML A6 para `expo-print`
- `maqueta-v01.html` / `maqueta-v01.png` — maqueta visual completa
