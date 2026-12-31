# Moment — documentación técnica

> Guía completa del proyecto para cualquier persona que vaya a continuar el
> desarrollo. Describe qué hace la app, cómo está construida, por qué se tomaron
> las decisiones que se tomaron y qué hay que respetar al tocarla.
>
> **Antes de leer esto, `AGENTS.md`**: reglas, cómo publicar, decisiones y pendientes.
>
> La versión vigente está en `APP_VERSION` (`www/js/base.js`) y en `FUNCIONES.md`.
> Los números entre paréntesis (3.87, 4.12…) dicen en qué versión llegó cada cosa.
>
> La app se llama **Moment**. «Momento para ti» sigue siendo el nombre de la
> **función** con la que cada persona crea sus propios momentos: son cosas distintas.

---

## 0. Autoría y encuadre

**Moment** es una herramienta de **Jordi Beold**, y forma parte de **El Novè Camí**.
No es un producto independiente: es un instrumento que facilita ese camino, la
práctica cotidiana convertida en algo que cabe en el día.

Esto tiene consecuencias prácticas para quien desarrolle:

- El contenido —las prácticas, las citas, los textos del Noveno Camino— **no es
  intercambiable**. Responde a un cuerpo de conocimiento propio, no a una
  colección genérica de ejercicios de bienestar.
- Las decisiones de producto se toman desde ahí: la app no busca crecer ni
  monetizar, sino acompañar. Por eso es gratuita, sin cuentas y sin rastreo.
- El código es abierto (AGPL v3); el contenido mantiene sus derechos reservados
  por su autor.

Responsable y contacto: **jordibeold@jordibeold.com**

## 1. Qué es

Aplicación Android de bienestar y exploración personal. A lo largo del día propone
prácticas breves —de menos de tres minutos— mediante avisos del sistema. La persona
las hace, las marca, las pospone o las ignora.

**Tres principios que condicionan todo el diseño técnico:**

1. **Todo vive en el dispositivo.** Sin cuentas, sin servidores, sin telemetría,
   sin rastreo. Nada sale del móvil salvo que la persona lo envíe explícitamente.
2. **Sin afirmaciones sanitarias.** Ni la app ni ninguna práctica diagnostica,
   previene ni trata condición alguna. Esto no es preferencia estética: es un
   requisito legal (ver §10).
3. **Cada práctica se hace en solitario**, sin materiales y sin guía externa.

---

## 2. Arquitectura

Aplicación web envuelta en **Capacitor 6** para Android, y publicada también
como web en Cloudflare (`wrangler.jsonc` publica la carpeta `www`; las cabeceras de seguridad están en `www/_headers`). No hay framework, ni compilador, ni paso de construcción
para el código web: los archivos se ejecutan tal cual.

```
moment/
├── AGENTS.md                   por dónde empezar (CLAUDE.md remite aquí)
├── www/                        ← la aplicación
│   ├── index.html              estructura de la página, política de contenido y orden de carga
│   ├── js/                     la lógica, un módulo por área (ver abajo)
│   ├── i18n.js                 diccionario de idiomas (ES/EN)
│   ├── contenido.js            aviso legal, textos del Noveno Camino, citas, plantilla
│   ├── estilos.css             hojas de estilo
│   ├── practices.js            biblioteca de prácticas (datos)
│   ├── sw.js                   service worker (versión web/PWA)
│   ├── _headers                cabeceras de seguridad de la web (Cloudflare)
│   ├── manifest.webmanifest
│   ├── icon-192.png · icon-512.png
│   └── noveno-es.png · noveno-en.png
├── tools/
│   ├── prepare-android.js      inyecta el código nativo tras generar el proyecto
│   ├── set-version.js          fija versionName/versionCode
│   ├── setup-signing.js        configura la firma del release
│   └── auditoria/              analizadores y batería de pruebas
├── .github/workflows/
│   ├── build-apk.yml           compila y publica el APK como Release
│   ├── build-release.yml       genera el AAB para Google Play
│   ├── publicar-web.yml        publica la web cada noche, si hay cambios
│   ├── limpiar-artefactos.yml  libera almacenamiento de GitHub
│   └── validar-idioma.yml      revisa las traducciones que se proponen
├── idiomas/                    generados por tools/exportar-idiomas.js
├── wrangler.jsonc              publicación de la web en Cloudflare
├── capacitor.config.json
└── package.json
```

**Datos separados de la lógica.** `i18n.js`, `contenido.js` y `estilos.css` contienen
solo constantes y estilos, y se cargan antes que el código. Editar un texto legal o
añadir una cita no obliga a bucear en la lógica. **Si se añade otro archivo a `www/`,
hay que incluirlo en la lista `FILES` de `sw.js`** o la versión web dejará de
funcionar sin conexión.

**Módulos (`www/js/`).** Hasta la 3.86 toda la lógica vivía dentro de `index.html`
(unas 4.200 líneas). En la 3.87 se repartió, sin cambiar una sola línea de código,
en módulos por área. Son scripts clásicos, sin compilar: comparten el ámbito
global y `index.html` los carga en este orden:

| Módulo | Qué contiene |
|---|---|
| `base.js` | almacén, entorno (APK o web), constantes, estado compartido, utilidades |
| `registro.js` | registro de incidencias, diagnóstico y estadísticas locales |
| `saneado.js` | revisión de todo lo que entra de fuera (copias, prácticas, enlaces) |
| `idioma.js` | textos, idiomas importados y traducir desde la app |
| `configuracion.js` | el patrón, las migraciones y las categorías |
| `adjuntos.js` | audios, imágenes y vídeos de las prácticas propias |
| `plan.js` | qué se propone cada día y a qué hora; rotación 4:1 (`rotCuentas`, `rotPausadasDe`, `rotRegistrar`: se rehace desde el historial `mpt_rot` {fecha: [pid]}, así reconstruir un día no lo cuenta dos veces) y `sinRepetidasDelDia` |
| `azar.js` | el modo al azar: el sorteo diario y sus controles (bienvenida y Ajustes) |
| `dia.js` | «Abrir y cerrar el día» (`diaEntradas`: mañana, recuerdo de sí y noche; bloques `DIA_BLOQUES`; preguntas que rotan por fecha; respuestas de la mañana en `mpt_diario`), días libres (`esDiaLibre`, `horasBasicas`), la caja «Resto de la semana» de la Agenda y el aviso previo de «Cuerpo y temblor» (`avisoPractica`) |
| `avisos.js` | notificaciones, posponer, puntualidad y sonido; límite de avisos por hora (`avisosSilenciados`, `cfg.avisos` {max, prio}: lo usan `nativeReschedule`, `nativeScheduleSlot`, `tick` y el calendario) |
| `reloj.js` | el reloj táctil |
| `bienvenida.js` | primer arranque y aceptación |
| `momentos.js` | «Momento para ti» |
| `vistas.js` | navegación, Agenda y práctica a pantalla completa. `verCaja` lleva una caja a la parte alta tras plegar o desplegar; `conservarPos(repintar)` repinta sin mover la pantalla (para editar: cambiar una hora, un día, una opción) |
| `biblioteca.js` | la biblioteca y las prácticas propias |
| `archivos.js` | importar y exportar |
| `compartir.js` | invitar, textos legales y suscripción |
| `noveno.js` | la pestaña de El Noveno Camino |
| `despertar.js` | Materia: `renderMateria` (cuadrados por función, `matSub`: null / `cuerpo` / `despertar` / `noche` / `habitos`, con `pushView({tab:'body', sub})`) y el despertar con música: `cfg.despertar` {on, h, modo `lista`/`fija`/`archivos`, url = id de vídeo, orden `azar`/`fijo`, arch = fichas de audio propios}. El aviso (`despertarAvisos`, `id` 80000+d, `actionTypeId` `MUS`, `extra.mus`) lleva el botón «Escuchar» (`arranque.js` lo registra y llama a `despTocado`); tocar el aviso solo abre la app. `despEscuchar`: con YouTube, `despAbrirUrl` abre `watch?v=ID[&list=…]` fuera de la app (en nativo, `location.href`: Capacitor lo entrega por intent a la app de YouTube); **no hay iframe ni conexión de la app** (CSP `frame-src 'none'`, `connect-src 'self'`). `DESP_CANCIONES` guarda id y título de las 94 canciones de la lista (a mano: si la lista cambia, hay que actualizarlo). Con archivos: se guardan en IndexedDB con `ADJ` (`despAnadir`, máx. 30), `despCola` arma la cola (azar u orden) y el panel `#musov` los reproduce con `<audio>` desde un `blob:`. `DESP_REFS`: estudios con DOI, comprobados |
| `noche.js` | «Noche sin pantallas» (4.12), tercer cuadrado de Materia: `nocheHTML` (tres pasos, ayudas y estudios), `NOCHE_REFS` (8 estudios con DOI, comprobados en PubMed). **Modo noche**: `nocheToggle` guarda `mpt_noche` (clave propia, no va en `cfg`; `restaurarTodo` la borra) y pone la clase `noche` en `<html>`; el CSS (`html.noche{filter:url(#noche-filtro)}`) usa el filtro SVG de `index.html` (`feColorMatrix`: R = 1,15·(1 − luminosidad), G = B = 0), que invierte la luminosidad y dibuja todo solo con rojo; las imágenes se invierten antes (`brightness(.7) invert(1)`) y lo que era oscuro (carga, splash, barra inferior, aviso) se pinta claro de partida. Sin permisos ni red. **Recordatorio (4.13)**: `cfg.noche` {on, h} (`nochePorDefecto`: apagado, 21:30; migración v16; `sanearCfg`); `nocheAvisos` suma un aviso por día (`id` 81000+d, sin acción, tocarlo solo abre la app) a la lista de `nativeReschedule`; `nocheRecToggle` / `nocheRecHora`. `nocheAjuste(tipo)` llama a `abrirPantalla('luz_nocturna' \| 'atenuacion')` (solo en nativo) |
| `habitos.js` | «Hábitos digitales» (4.14), cuarto cuadrado de Materia: `habitosHTML` con la recomendación de Olauncher (`HAB_LANZADOR`: enlaces a F-Droid, Google Play y GitHub, comprobados). Solo enlaces externos con `rel="noopener noreferrer"`: no instala nada ni se conecta a internet |
| `cuerpo.js` | el cuerpo físico, ahora un subapartado de Materia (antes la pestaña Físico): maniquí propio (SVG, cada forma por media silueta reflejada y suavizada con Catmull-Rom), zonas, calentamientos, enlaces a MuscleWiki y DAREBEE, plan semanal (`planCuerpo`: cada zona dos días distintos) y/o programa de DAREBEE (4.17: `cuerpo` = `{sel, usa:{mw,db}, prog, hor:{dias (1–7), misma, h, horas}, agenda}`: uno o los dos sistemas y UN solo horario (`sanearHorario`, `horarioHTML`, manejadores `czH*`); cada día de `hor.dias` es una sesión con las zonas de ese día y/o el programa; `sanearCuerpo` convierte los formatos de 4.14 y 4.15), y su paso a la Agenda (`czSincronizar`: prácticas propias y momentos semanales marcados con `fis`, que no entran en el patrón ni en el azar). Apartados plegables (`czCollapsed`, `czPlegar`, `toggleAllCZ`, `secCuerpo`: mismo patrón que `secAjustes`; cabecera `matCabecera` de despertar.js: «Volver» y «Plegar todo» en una fila, también en Noche con `nocCollapsed`/`secNoche`); cada edición se repinta con `conservarPos`. El calentamiento general enlaza a DAREBEE (`DB_CALENTAR`): el blog de ACSM que se citaba ya no existe en su web (comprobado en 2026-12) y sus páginas solo están en inglés. Al final de la pestaña va la caja «Seguir el Noveno Camino» (`ncSocialBlock`), como en las demás pestañas. Estado en `mpt_cuerpo`, saneado con `sanearCuerpo`. Solo enlaza: no copia ni guarda ejercicios |
| `ajustes.js` | la pantalla de Ajustes |
| `calendario.js` | el calendario descargable (solo web) |
| `arranque.js` | lo que se ejecuta al abrir; va siempre el último |

**Regla del orden:** un módulo solo puede *usar al cargarse* lo que esté definido
en los anteriores; lo que se ejecuta al abrir la app va en `arranque.js`. Las
funciones pueden llamarse entre módulos sin restricción, porque se llaman después.
`tools/auditoria/carga.js` comprueba esta regla cargando cada archivo por separado.
**Si se añade un módulo**, hay que ponerlo en `index.html` y en `FILES` de `sw.js`
(una prueba lo vigila).

---

## 2 bis. Identidad de la aplicación

| Dato | Valor | Se puede cambiar |
|---|---|---|
| Nombre visible | **Moment** | Sí (`capacitor.config.json` → `appName`, `manifest.webmanifest`, `app_title`) |
| Subtítulo de portada | Momento para ti | Sí (clave `app_sub`) |
| Identificador | `com.novecami.moment` | **No, una vez publicada en Google Play** |
| Paquete Java | `com.novecami.moment` | Se deriva del identificador; `prepare-android.js` lo usa en sus rutas |

> El identificador es la identidad de la app para Android y para Google Play.
> Cambiarlo crea **una aplicación distinta**: la anterior no se actualiza, sino que
> conviven las dos, y se pierden instalaciones, valoraciones e historial. Si se
> cambia antes de publicar, quien tenga el APK antiguo debe exportar su copia de
> seguridad, desinstalar e instalar la nueva.
>
> Si se toca el identificador, hay que actualizar **también** las rutas del paquete
> Java en `tools/prepare-android.js` (secciones 3 y 4): Capacitor genera la carpeta
> `android/app/src/main/java/<ruta del identificador>/` y el script escribe ahí.

## 3. Modelo de datos

Todo se guarda mediante el ayudante `LS` (`get`/`set`/`remove`, con JSON y captura
de errores). En la app va siempre a `localStorage`. En la web depende de lo que la
persona haya elegido (`mpt_guardado`): `navegador` escribe en `localStorage`, y
`copia` y `nada` guardan en memoria, que vive mientras la pestaña esté abierta.
`fijarGuardado(modo)` traslada lo que ya hay de un sitio al otro y vacía el
navegador cuando se deja de usar. Ningún módulo toca `localStorage` por su cuenta.
Claves:

| Clave | Contenido |
|---|---|
| `mpt_cfg` | Configuración: `startH`, `startM`, `freq`, `span`, `favPerDay`, `visDia`, `catsPref`, `constIni/Med/Fin`, `constNo`, `constSem` (`{on, filas:[{d, h, pid}]}`: de 1 a 7, día 0-6, hora en minutos y constelación o `null` = al azar), `patron` (sí/no), `azar` (`{on, ini, fin, min, max, sep, excl}`), `dia` (`{on, mModo 'primera'|'hora', mh, dOn, dModo 'cada'|'azar', dCada 1-6, dN 1-99, nModo 'hora'|'ultima', nh}`), `libres` (`{rangos:[{a, b}], basicas 0-3, finde, fest:[ids de FESTIVOS]}`, fechas AAAA-MM-DD), `momentos` (sí/no: apagados, los momentos propios quedan en pausa; las sesiones de Físico no), `v` |
| `mpt_diario` | Lo que se escribe por la mañana en «Abrir y cerrar el día»: `{AAAA-MM-DD: {m}}`, 31 días como mucho. Viaja en la copia de seguridad (`sanearDiario`); nunca en métricas ni correos |
| `mpt_day` | Plan del día en curso: `{date, used, plan[]}` |
| `mpt_plans` | Caché de planes de días futuros |
| `mpt_events` | Momentos propios creados por la persona |
| `mpt_evpaused` | Momentos propios en pausa |
| `mpt_favs` · `mpt_paused` | Prácticas favoritas y pausadas |
| `mpt_userlib` | Prácticas creadas por la persona |
| `mpt_stats` · `mpt_donelog` | Estadísticas de uso e historial |
| `mpt_lang` | Idioma elegido (`es` / `en` / uno importado) |
| `mpt_idiomas` | Idiomas importados (§14.3) |
| `mpt_cuerpo` | Cuerpo físico: zonas, sistemas, horario y su paso a la Agenda (`sanearCuerpo`) |
| `mpt_noche` | Modo noche de Moment activado |
| `mpt_rot` | Historial de la rotación 4:1: `{fecha: [pid]}` |
| `mpt_adjlib` | Archivos que la persona añade a prácticas de la biblioteca (el archivo, en IndexedDB) |
| `mpt_log` | Las 40 últimas incidencias técnicas (§10 bis) |
| `mpt_accept` | Aceptación de responsabilidad (sin ella la app se bloquea) |
| `mpt_guardado` | Solo web: dónde quiere la persona que se guarden sus datos (`navegador`, `copia` o `nada`) |
| `mpt_alarm` · `mpt_notifOn` | Modo alarma y avisos activados |
| `mpt_install` · `mpt_ver` · `mpt_update` | Fechas de instalación y versión |
| `mpt_lastProg` · `mpt_statsRemind` · `mpt_guiaVista` | Control interno |

Una entrada del plan del día:

```js
{ time: 600,          // minutos desde medianoche
  pid: 'p042',        // id de práctica
  ev: 'e17849…',      // id del momento propio, si lo es
  dm: 'm',            // «Abrir y cerrar el día»: 'm' mañana, 'd' recuerdo de sí, 'n' noche
  done: false,
  snoozes: 0,
  snoozeUntil: null,
  muted: false }
```

---

## 4. La biblioteca (`practices.js`)

Tres piezas, separadas a propósito para poder añadir idiomas sin tocar los datos:

```js
CATEGORIAS = [{id:'armonizacion', es:'Armonización', en:'Harmonization'}, …]
PRACTICAS  = [{id:'p001', cat:'armonizacion', link:'…'}, …]   // sin texto
TEXTOS     = { es:{p001:{t:'título', x:'texto'}, …}, en:{…} }
```

**La categoría es un código**, no un texto traducido. Así el filtrado, las
categorías preferidas y las estadísticas no dependen del idioma. La etiqueta
visible sale de `CATEGORIAS`.

**Los textos se indexan por identificador**, no por posición. Antes eran dos
listas paralelas que debían ir en el mismo orden: con tres idiomas eso se rompe.

`construirPracticas(lang, respaldo)` arma la lista de un idioma y **rellena con el
idioma de respaldo lo que falte**, de modo que una traducción incompleta nunca deja
huecos. De ahí salen `PRACTICES_ES` y `PRACTICES_EN`, que conservan la forma
anterior (`id`, `cat`, `catLabel`, `title`, `text`, `link`) para que el resto del
código no cambie.

Estado actual: **226 prácticas** en 10 categorías. 62 con vídeo enlazado. Las de Perdón Radical (p216-p219) y «Cuerpo y temblor» (p220-p226) enlazan a su fuente: se explican con palabras propias porque perdonradical.es se reserva todos los derechos y TRE™ es marca registrada.

**Archivos de la biblioteca (3.89).** Una práctica puede llevar audio, imagen o
vídeo, igual que las propias. Van **dentro de la app**, en `www/medios/`, y se
declaran en su línea de `PRACTICAS`:

```js
{id:'p001', cat:'armonizacion', adj:[
  {tipo:'audio', src:'medios/p001-es.mp3', idioma:'es'},
  {tipo:'audio', src:'medios/p001-en.mp3', idioma:'en'},
  {tipo:'image', src:'medios/p001.jpg'}
]}
```

`adjuntosDe()` se queda solo con los de `medios/` (nada de internet: lo impide
además la política de contenido) y con los del idioma activo; si no hay, los del
idioma de respaldo. `construirPracticas()` los deja en `p.adjs` y `adjuntoHTML()`
los pinta con los de las prácticas propias. El service worker no los guarda en
caché: el audio y el vídeo se piden a trozos. Cada archivo engorda el APK.

Dos constantes gobiernan comportamientos especiales:

- `VIS_ID` — la práctica que entra con «una visualización cada día».
- `ESPECIALES` — prácticas para una hora fija; Ajustes ofrece crear un momento propio con cada una.

**Añadir un idioma** = añadir un bloque a `TEXTOS` con las mismas claves y una
etiqueta por categoría en `CATEGORIAS`. No hay que reordenar nada.

> Los ids siguen siendo posicionales al **generar** el archivo: si se elimina una
> práctica hay que renumerar y revisar `VIS_ID` y `ESPECIALES`.

## 5. El motor del día

Cómo se construye el plan (`buildDayEntries`):

1. `slotTimes()` calcula las franjas horarias desde `startH:startM`, cada `freq`
   horas, durante `span` horas. **Se incluyen la primera y la última**, así que
   hay una franja más que horas configuradas.
2. `eventOccurrences(fecha)` obtiene los momentos propios de ese día, incluidos
   los **arrastres**: una repetición que pasa de medianoche cae al día siguiente
   (`eventTimes` devuelve minutos crudos que pueden superar 1439).
3. **Tres fuentes que se combinan**: el patrón (`cfg.patron`), los momentos propios
   y las prácticas al azar (`cfg.azar.on`, en `azar.js`). Con el patrón y el azar
   apagados, el día son **únicamente** los momentos propios; si no hay ninguno, el
   día queda vacío: es lo que se ha pedido. (Hasta la 3.87 esto era
   `cfg.soloEventos`; la migración v10 lo convierte en `patron: false`.)
4. `pickPractices()` elige el resto evitando repetir, respetando pausas y
   reservando el cupo de favoritas (`favPerDay`).
5. Cadena de colocación:
   `placeVisualization(placeCategoryPrefs(placeConstellations(elegidas)))`
6. Las horas marcadas como exclusivas por un momento propio (`ev.excl`) pierden
   su propuesta del patrón. **Esa decisión se guarda en el momento, no en el día**,
   así que se respeta también mañana.
7. **Constelaciones «x por semana»** (`constSemanaDe`), solo con el patrón: cada
   fila trae su día, su hora y su constelación (`pid`) o `null` = al azar. La
   elegida se propone aunque esté en pausa (la ha escogido la persona); si ya sale
   ese día, no se repite; si ya no existe
   (una propia que se borró), vuelve a ser al azar. Si cae a la hora de una
   propuesta del patrón, la sustituye.
8. **Prácticas al azar** (`azarEntradas`), al final y solo si el modo está activo:
   cada día se sortea cuántas (entre `min` y `max`), a qué horas (a cualquier
   minuto de la franja, con al menos `sep` minutos entre una y otra, 13 de
   partida) y cuáles (de las categorías no excluidas, sin las pausadas ni las ya
   propuestas ese día). El sorteo de horas reparte por igual entre todas las
   combinaciones válidas. Respecto al patrón y a los momentos se buscan también
   `sep` minutos: se prueban varios sorteos; si en un día muy lleno ninguno lo
   consigue, se eligen entre los minutos libres (`azarLibres`, `azarVoraz`) y, si
   ni así caben, vale el sorteo con menos choques.
9. **Días libres** (`esDiaLibre`: un rango, sábado o domingo si `finde`, o un
   festivo nacional elegido en `fest`; `festivoDe()` reconoce los de `FESTIVOS`,
   con Viernes Santo calculado desde la Pascua): esos días no entran ni el patrón ni las
   constelaciones de la semana ni el azar. Si `libres.basicas` > 0, salen de 1 a 3
   prácticas sobre las horas del patrón guardado (`horasBasicas`), aunque esté
   apagado. Los momentos propios y «Abrir y cerrar el día» siguen.
10. **«Abrir y cerrar el día»** (`diaEntradas`, al final): la mañana va a la primera
   hora del día ya montado (o a `mh`) y la noche a `nh` (o a la última hora, si es
   posterior a la mañana; si `nh` es anterior a la mañana, pasa al día siguiente).
   Si coinciden con una propuesta que eligió la app (sin `ev`, `fija` ni `dm`), la
   sustituyen. El recuerdo de sí va entre las dos, a 10 minutos como poco de
   cualquier otra propuesta: cada `dCada` horas (se corre un cuarto de hora si
   choca) o `dN` al azar (hasta 99), a cualquier minuto y separados 45 minutos o lo
   que permita la franja. Sus entradas (`dm:'d'`) no se pintan ni salen en el
   calendario `.ics`: la Agenda solo cuenta hechas sobre el total
   (`recuerdosLinea`), y tocar su aviso la marca hecha (`tryOpenPending`). Con
   muchas, `nativeReschedule` programa como mucho `AVISOS_MAX` (400), las más
   cercanas, por el límite de alarmas de Android. Cada entrada
   lleva `dm` y el `pid` de la primera práctica de su bloque (`DIA_BLOQUES`), así
   que avisos, «hecha» y métricas (origen `dia`) funcionan como con cualquier otra.
   «Hecha» antes de hora no la sustituye por otra práctica; al tocar su aviso se
   abre el bloque en la Agenda.

**Lo que la app no propone sola** (`propuestaAuto`): las sesiones de Físico
(`fis`) y las categorías de `CATS_A_MANO` (`diario`, «Inicio y cierre del día», y
`temblor`, «Cuerpo y temblor»). No entran en los huecos del patrón, el azar ni las
sustituciones; sí como favoritas, categoría preferida (menos `diario`, que ya
tiene su modo) o momento propio.

**La pausa solo vale para lo que elige la app.** Una práctica en pausa no la
proponen ni el patrón estándar (huecos, favoritas, categorías, constelaciones de
principio, mediodía o final) ni el azar. Lo que la persona escoge a mano se hace
igualmente: sus momentos propios (y Profundizar), la constelación concreta de una
fila de «x por semana» y la visualización del día. Esas entradas llevan `fija` en
el plan y `togglePause` no las sustituye.

«Profundizar en una constelación» no es un paso aparte: son momentos propios con
`prof: true`, que Ajustes lista también junto a las demás opciones de
constelaciones (casilla marcada = alguno en marcha; al desmarcarla se pausan).

`franjasConstelacion(n)` es la única definición de qué franjas se reservan a
constelaciones; la usan tanto la visualización como las categorías preferidas.

---

## 6. Notificaciones

Dos caminos según el entorno:

**Nativo (APK).** Se programan en Android con `@capacitor/local-notifications`.
`DAYS_AHEAD = 4` días por adelantado; `RECARGA_DIAS = 4` dispara una recarga
silenciosa si la app no se abre. Dos canales:

- `momento` — avisos normales.
- `momento_despertador` — modo alarma: suena aunque el móvil esté en silencio.
  Lo crea `MainActivity` al arrancar y `renombrarCanal` lo ajusta al idioma
  elegido **dentro de la app** (no el del sistema).

Cada aviso lleva tres acciones: **Hecha**, **Posponer** y **Abrir**. La primera
marca la práctica sin necesidad de navegar por la app.

**Web (PWA).** El service worker las lanza. `armPrecise()` pone un temporizador
exacto para el próximo momento y un pulso de 60 s recoge lo que se quede atrás.

> **Regla de oro del consumo:** toda reprogramación pasa por
> `pedirReprogramacion()`, que agrupa las peticiones cercanas en una sola.
> Cancelar y volver a programar decenas de avisos es la operación más cara que
> hace la app. **Nunca llamar a `nativeReschedule()` directamente.**

---

## 7. Consumo de batería

Decisiones tomadas expresamente y que **no conviene revertir sin medir**:

- **Sin temporizadores periódicos en nativo.** `armMedianoche()` despierta una
  sola vez al día para rehacer el plan. Antes había un intervalo de 60 s: 1440
  despertares diarios para detectar un cambio que ocurre una vez al día.
- **Reprogramación agrupada** (§6).
- **Nada se comprueba en el arranque** que pueda esperar. La verificación del APK
  incrustado usa `HEAD` (antes descargaba 10 MB enteros en cada apertura).
- **Los temporizadores se detienen** al pasar a segundo plano (`stopWatch()` en
  `visibilitychange` y `appStateChange`).
- **La exención de batería se presenta como último recurso**, no como paso
  recomendado: es lo que más consumo añade, porque saca la app del modo de reposo.

Verificación: `node tools/auditoria/analisis-bateria.js` (devuelve código 1 si
encuentra algo grave, se puede enganchar a la compilación).

---

## 8. Capa nativa

`tools/prepare-android.js` se ejecuta **después** de `npx cap add android` e
inyecta el código Java. Se ejecuta en cada compilación, así que el proyecto
Android es desechable y reproducible.

Qué hace, por secciones:

1. Permisos en el manifiesto: `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`,
   `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`.
2. Iconos en todas las densidades.
3. `MainActivity` — crea el canal de alarma con sonido de tipo alarma.
4. `AjustesPlugin` — plugin propio con estos métodos:
   `renombrarCanal`, `abrirPantalla` (4.12: también `luz_nocturna` y `atenuacion`, con respaldo a Pantalla / Accesibilidad), `abrirBateria`, `abrirAutoarranque`,
   `estadoBateria`, `compartirArchivo`, `guardarDescarga`, `infoDispositivo`.
5. Pantalla de inicio: fondo del color de la portada (`#2B241C`) y **sin icono**,
   para que se perciba una sola pantalla de arranque.

> La plantilla de Capacitor usa `Theme.SplashScreen`, que **ignora**
> `android:background` y usa sus propios atributos sin prefijo
> (`windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon`). Este detalle
> costó varias iteraciones: si el splash vuelve a salir blanco, es aquí.

---

## 9. Interfaz

Cinco pestañas: **Agenda** (`home`), **Biblioteca** (`lib`),
**El Noveno Camino** (`fav`), **Materia** (`body`: cuerpo físico, despertar con
música, noche sin pantallas y hábitos digitales) y **Ajustes** (`set`).

Piezas transversales:

- `secAjustes(id, título, cuerpo)` — armazón de las secciones plegables de Ajustes.
- `boxHead(...)` — cabecera común de las cajas plegables del resto de pestañas.
- `verCaja(selector)` — al plegar o desplegar, sube la caja a la parte alta de la
  pantalla. **Descuenta la altura de la cabecera pegajosa** y desactiva el anclaje
  de scroll del navegador (`overflow-anchor:none`); sin eso, el navegador deshacía
  el desplazamiento.
- `caraReloj(fase, valor, tamaño, callback)` — esfera táctil para elegir horas y
  minutos. Se usa en la bienvenida, en Ajustes y en los momentos propios.
  `_relojAtras()` permite volver de los minutos a la hora sin cerrar el reloj.
- `esc(texto)` — **obligatorio** para cualquier contenido creado por la persona
  antes de insertarlo en HTML (títulos, categorías, nombres de momentos).

### Dónde vive cada ajuste

- **Prácticas propuestas** (hasta la 3.88, «Tu patrón de práctica»): cómo se
  organiza el día, en tres apartados con título (`.modotit`):
  **Patrón estándar** (hora de inicio, frecuencia, horas al día, favoritas,
  categorías preferidas, constelaciones —principio, mediodía, final, x por semana
  y Profundizar— y visualización diaria), **Momentos propios** (la lista, crear y
  Especiales) y **Al azar**.
- **Datos y privacidad**: idioma principal (con banderas, `banderaIdioma()`),
  idioma de respaldo, «Traduce Moment a tu idioma» (descargar el archivo, copiar
  las instrucciones para la IA, subir el archivo traducido y los idiomas
  añadidos, con enviar y quitar), copia de seguridad, archivos encontrados en el
  móvil, incidencias técnicas, versión y restablecer.
- **Biblioteca**: además de crear una práctica, «Crear una constelación con IA»
  (`abrirConstelacionIA()`): copia un prompt (`promptConstelacion()`, con la
  lista de constelaciones del idioma activo, también las propias) y abre el
  formulario de práctica nueva con la categoría Constelaciones.

Hasta la v3.74 los ajustes de idioma estaban repartidos entre las dos secciones y
el selector de idioma aparecía duplicado. Si se añade un ajuste nuevo, decidir a
cuál de las dos pertenece: **el patrón trata del día; datos y privacidad, de la
información y el dispositivo.**

### Texto justificado y botones centrados

Desde la v3.77, los textos de la app y de la biblioteca van **justificados** con
partición de palabras (`hyphens:auto`); sin ella, el justificado deja huecos
enormes en pantallas estrechas. Títulos y etiquetas no se justifican.

El texto de cada práctica vive en **`.ptext`** y lleva su propia regla con
`!important`: es el bloque más largo de la app y no debe heredar el centrado de
la tarjeta que lo contiene.

Los botones van **centrados**. El contenedor se marca con la clase **`.cbtn`**, que
lleva `text-align:center !important` porque la regla de justificado tiene más
peso. **Al añadir un botón dentro de un párrafo o una fila, poner `.cbtn` en el
contenedor.** No se usa `:has()`: no todos los motores lo soportan.

### Internacionalización

Diccionario `I18N = {es, en}`, con las mismas claves en los dos idiomas. Los textos
van en tono de recomendación, sin imperativos (una prueba lo vigila). Regla estricta:

```js
t('clave')            // ✅ siempre
getLang()==='en'?…:…  // ❌ nunca en texto de interfaz
'Texto en español'    // ❌ nunca literal
```

Verificación: `node tools/auditoria/analisis-codigo.js` detecta claves huérfanas,
desajustes entre idiomas y textos fijos.

---

## 9 bis. Funcionalidades y piezas transversales

Además del motor del día y las notificaciones, conviene conocer estas piezas:

**Momentos propios.** `openEventForm(editId, presetPid)` crea o edita un momento.
Repetición dentro del día en dos modos: `int` (n veces cada x horas) y `list`
(horas concretas). `eventTimes()` devuelve minutos crudos que pueden pasar de 1439
—esas repeticiones caen al día siguiente— y `evChocaPatron()` detecta si pisa el
patrón; la decisión se guarda en `ev.excl`.

**Días concretos de la semana (`rep:'wdays'`, `ev.wd`).** Además de diaria, cada
X días, semanal y mensual, un momento puede repetirse en los días de la semana
que se elijan: `ev.wd` guarda los números (0 = domingo). `eventsFor()` cuenta las
repeticiones ya ocurridas para que el límite siga funcionando.

**Edición de prácticas propias desde su momento.** Si el momento usa una práctica
creada por la persona (`esUserPractice()`, ids que empiezan por `u`), el formulario
muestra sus campos rellenos y permite corregir título, texto y enlace. Las
prácticas de la biblioteca no se editan desde ahí.

**Límite de repeticiones (`ev.veces`).** Un momento puede apagarse solo tras un
número de repeticiones: probar una práctica 7, 13, 21 o 30 veces, o las que se
quiera. `eventsFor()` calcula en qué vuelta va según la frecuencia y descarta el
momento cuando `vuelta >= ev.veces`. **La unidad la marca la frecuencia**: en un
momento diario son días; en uno semanal, semanas; en uno mensual, meses. Con
`ev.veces` a 0 o ausente se repite indefinidamente, que es el comportamiento por
defecto y el de todos los momentos creados antes de la v3.75.

**Prácticas propias e importación.** La persona puede crear prácticas
(`mpt_userlib`) y también importarlas desde un documento Word o un archivo de
texto. `importarDatosTexto()` reconoce además el formato JSON de las copias de
seguridad, y `esEjemploPlantilla()` descarta los ejemplos de la plantilla.

**Los prefijos del lector se derivan de los idiomas cargados.** `prefijosCampos()`
los construye a partir de las claves `fmt_title`, `fmt_cat`, `fmt_text` y
`fmt_link` de **todos** los idiomas presentes, incluidos los importados; `esCampo()`
compara sin acentos ni mayúsculas. Así, una plantilla rellenada en francés
(`Titre:`, `Catégorie:`) se lee sin tocar el código.

> **Invariante:** la plantilla se **genera** con esas mismas claves y el lector las
> **consume**. Mientras sea así no pueden desincronizarse. Si algún día se cambia
> el texto de un prefijo, hay que cambiarlo en la clave de idioma, nunca en el
> lector. `olvidarPrefijos()` recalcula la lista al importar un idioma nuevo.
>
> Antes los prefijos estaban escritos a mano y solo cubrían español e inglés: una
> plantilla en otro idioma daba «no se encontraron prácticas».


**Lector de ZIP (`archivos.js`).** `zipEntradas(blob)` lee el índice del ZIP y
`zipLeer(blob, entrada, max)` los bytes de un archivo, con `Blob.slice`: un ZIP
grande no se carga entero en memoria. Métodos 0 y 8 (deflate, con
`DecompressionStream`); la descompresión se corta si pasa del tamaño declarado o
del máximo (ZIP «bomba»). Sin ZIP cifrados ni ZIP64; máximo `ZIP_MAX_ENTRADAS`.
`zipNombre()` lee el nombre: campo Unicode 0x7075, marca UTF-8, UTF-8 sin marcar
y, si no, página de códigos 850 (lo que hace Windows en español). `docxToText()`
usa el mismo lector.

**Subir prácticas y archivos (`subirPracticas`).** El formulario de crear tiene
un solo botón de archivos (`formArchivos`): un archivo que no sea un documento de
prácticas ni un ZIP (`esDocumentoDePracticas`) se adjunta a esa práctica; lo
demás pasa a `subirPracticas`, que recibe varios
archivos. Cada documento (Word, JSON, texto) se lee con `leerPracticasDe()` y solo
cuenta como documento si trae prácticas; si no, es un archivo más. Los ZIP se abren
con `zipEntradas()`. Primero se añaden las prácticas (`addImportedPracticas(arr,
true)`), luego `emparejarArchivos()` relaciona cada archivo con su práctica por
**título** (`normTitulo()`: sin tildes, mayúsculas ni signos, cualquier alfabeto;
`indiceTitulos()` incluye español, inglés y propias), y `pintarZip()` lo enseña
antes de guardar. `aplicarZip()` guarda uno a uno en IndexedDB y deja la ficha en
`p.adj` (propias) o `adjLibreria` (biblioteca). Al final, `finSubida()` ofrece
enviar las prácticas nuevas al autor.

**Métricas (`registro.js`).** Por día, en `mpt_stats.days[fecha]`: `h`, `extra`,
`ps`/`pv`, `hor` (posposiciones por hora), `camb` (descartes) y, desde la 3.97,
`org` (hechas por origen, `STAT_ORIGENES`, que da `origenStat(franja)`), `hh`
(hechas por hora), `u` (uso de funciones, `STAT_USOS`, con `statUso()`) y `prop`
(propuestas del día, que guarda `ensureDayPlan()`). Las franjas de «x por semana»
llevan `cs:true` para distinguirlas. `sanearStats()` solo admite esas claves.
`cuerpoMetricas()` compone el correo; `datosUso()` los recuentos de configuración
y biblioteca. **Regla:** solo recuentos y ajustes. Los descartes solo listan
prácticas de la biblioteca oficial, y las categorías propias se agrupan como
«propias», porque esos textos los escribe la persona.

**Copias de seguridad.** `exportarDatos()` guarda el archivo directamente en la
carpeta Descargas (`guardarDescarga`), y luego ofrece enviarlo a otro sitio con
`compartirBytes()`. La bienvenida incluye un paso para cargar una copia antes de
configurar nada.

**Diagnóstico.** `datosDispositivo()` obtiene modelo, versión de Android, pantalla,
estado del canal de alarma, exención de batería y modo No molestar mediante el
método nativo `infoDispositivo`, con respaldo desde el navegador si no está
disponible. `bloqueDiagnostico()` construye un bloque **visible** que se añade al
correo de sugerencias, para que la persona pueda leerlo y borrarlo si quiere.

**Notificaciones accionables.** `nativeDoneFromNotif()` marca la práctica como
hecha desde el propio aviso, sin abrir la app. En la web, el service worker
manda `done-practice` y `doneByPid()` hace lo mismo.

**Idioma del canal.** `sincronizarCanal()` renombra el canal de alarma de Android
con el idioma elegido **dentro de la app**, con reintentos: al arrancar, el plugin
puede no estar listo o el canal aún no existir.

**Categorías preferidas y especiales.** `setCatPref()` marca una categoría
(crea `cfg.catsPref` si falta, cosa que ocurría en instalaciones nuevas y era un
fallo real). `especialesLista()` resuelve la constante `ESPECIALES` a prácticas.

**Botón atrás.** `atrasApp()` es la definición única: cierra el pop-up si lo hay,
si no retrocede en la pila de vistas. La usan la ruta nativa y `popstate`.

**Aceptación legal.** `aceptado()`, `renderAceptacion('ob'|'bloqueo')` y
`desactivarAceptacion()`. Sin aceptación, el arranque muestra solo el aviso.

## 10. Marco legal (leer antes de tocar textos)

La app se publica bajo el nombre artístico **Jordi Beold**
(jordibeold@jordibeold.com). El proyecto pretende constituirse como asociación y,
más adelante, como la Fundación del Noveno Camino.

**Pantalla de aceptación.** Aparece tras elegir idioma y bloquea la app entera
hasta que se acepta. Se puede desactivar desde Ajustes, y entonces **todo queda
bloqueado salvo el propio aviso**. Contiene: qué es y qué no es, consulta previa
si hay tratamiento, doce contraindicaciones, recomendaciones de uso, tratamiento
de datos y asunción de responsabilidad.

**Vocabulario prohibido en prácticas y en la interfaz:**

- Términos clínicos: sanar, sanación, terapia, tratamiento, curar, síntoma,
  diagnóstico, enfermedad, chakra (sustituido por «contenedor de energía» y
  «sistema de energía»).
- **Promesas de eficacia**: «reduce el estrés», «mejora la oxigenación»,
  «fortalece el sistema inmunitario». Esto es lo más delicado: el RD 1907/1996
  prohíbe atribuir propiedades preventivas o curativas a servicios sin
  autorización sanitaria.

**Ese vocabulario sí debe conservarse** dentro de la pantalla de aceptación y en
las contraindicaciones de prácticas concretas: ahí protege en lugar de exponer.

Verificación: `node tools/auditoria/escaner-legal.js`, que distingue las zonas
protectoras de las expuestas.

---

## 10 bis. Registro de incidencias

Las operaciones que pueden fallar sin ser críticas (plugins nativos, avisos,
almacenamiento) van envueltas en `try/catch`. Antes fallaban en silencio: el canal
de alarma estuvo roto veinte versiones sin que nadie lo supiera. Ahora:

- `anota(donde, error)` guarda la incidencia en `mpt_log` (las 40 últimas, sin
  repetir la misma una y otra vez: las cuenta).
- `intentar(donde, fn, porDefecto)` envuelve una operación y anota si falla.
- Los errores no capturados y las promesas rechazadas se anotan solos.
- Se ven en **Ajustes → Incidencias técnicas** y viajan en el correo de diagnóstico.

Al añadir un `try/catch` nuevo, **anotar en él** en vez de dejarlo vacío.

## 10 ter. Migraciones de la configuración

`cfg.v` guarda la versión del esquema. Para añadir un ajuste nuevo: subir
`CFG_VERSION` y añadir una entrada a `MIGRACIONES` con ese número. Se aplican en
orden y solo las que falten. **No añadir comprobaciones sueltas** del tipo
`if(cfg.x===undefined)`.

La última es la **v16** (4.13): `noche` ({on: false, h: 1290}, recordatorio de «Noche sin pantallas»). La **v15** (4.11): `despertar.arch` (audios propios) y `despertar.orden`. La **v14** (4.10): borra `constNo` (ya no existe «No proponer constelaciones») y añade `avisos` ({max: 0, prio: propio, dia, azar, patron}, `avisosPorDefecto`) y `despertar` ({on: false, h: 420, modo: 'lista', url: ''}, `despertarPorDefecto`). La **v13** (4.06): `momentos: true` y, en `libres`, `finde: false` y
`fest: []`. La **v12** (4.01): `dia` (apagado, `diaPorDefecto`) y `libres`
(ninguno, `libresPorDefecto`). La anterior, **v11** (3.89): `constSem` pasa de días
× horas a filas (`constSemFilasDe`, hasta 7) y el azar recibe `sep: 13`. Las migraciones se
ejecutan al cargar `configuracion.js`, antes que `azar.js`: por eso `AZ_SEP_DEF`
y `CONST_SEM_MAX` viven en `configuracion.js`, igual que `diaPorDefecto` y
`libresPorDefecto`.

## 11. Herramientas de auditoría

En `tools/auditoria/`. No forman parte de la app: no se compilan ni se envían.

```bash
node tools/auditoria/pruebas.js            # batería de pruebas (necesita jsdom)
node tools/auditoria/analisis-bateria.js   # consumo: temporizadores, red, avisos
node tools/auditoria/analisis-codigo.js    # código muerto, i18n, duplicación
node tools/auditoria/escaner-legal.js      # vocabulario con riesgo legal
node tools/exportar-idiomas.js            # regenera idiomas/ desde el código
node tools/validar-idioma.js idiomas/ar.json ar   # valida una traducción
```

**La batería de pruebas es la red de seguridad del proyecto.** Levanta la app
completa en jsdom con Capacitor simulado y comprueba el motor del día, los
momentos propios, las notificaciones, el escapado de contenido, la aceptación
legal y las traducciones. Ejecutarla antes y después de cualquier cambio.

---

## 12. Compilación y publicación

Todo ocurre en GitHub Actions; no hace falta entorno local.

**`build-apk.yml`** — se dispara al cambiar `main` (salvo si solo cambian documentos,
workflows o `tools/auditoria/`) o a mano. Pasa las pruebas y, si fallan, no publica. Genera el proyecto
Android, compila **en modo release y firmado** (`assembleRelease`) dos veces —la
segunda incluye el propio APK dentro de la app para poder compartirla— y
**publica el resultado como Release** con la etiqueta fija `apk-ultimo`.

> Se compila en release, no en depuración: un APK con `debuggable="true"` puede
> ser rechazado por algunos móviles y no es lo que debe distribuirse.

> El APK se publica como Release, no como artefacto, porque los artefactos
> consumen una cuota de 500 MB que se agota tras unas decenas de compilaciones.
> El paso previo de limpieza borra los antiguos automáticamente.

**`build-release.yml`** — manual. Genera el AAB firmado para Google Play y el APK
de release. La firma viene de los secretos `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD` y
`ANDROID_KEY_PASSWORD`.

**Web** — Cloudflare sirve `www` (`wrangler.jsonc`, `www/_headers`). La publica
`publicar-web.yml` cada noche, a través de la rama `web`: ver `AGENTS.md` §6.

**Al publicar una versión nueva:** subir `APP_VERSION` en `www/js/base.js`. La caché
del service worker se renueva sola, porque `index.html` lo registra con la versión
en la dirección (`sw.js?v=…`).

---

## 13. Reglas para quien continúe

1. **Pasar la batería de pruebas** antes y después de cada cambio.
2. **Nunca texto literal en la interfaz**: siempre `t('clave')`, en ambos idiomas.
3. **Nunca afirmaciones sanitarias ni promesas de eficacia** (§10).
4. **Nunca `nativeReschedule()` directo**: usar `pedirReprogramacion()`.
5. **Escapar siempre** el contenido creado por la persona con `esc()`; los enlaces,
   con `esc(enlaceSeguro(…))`; un valor dentro de `onclick`, con `jsAttr()`. Todo lo
   que llegue de fuera pasa antes por `saneado.js` (ver `AUDITORIA.md`).
6. **No introducir temporizadores periódicos** sin justificarlo y sin apagarlos
   en segundo plano.
7. **Subir `APP_VERSION`** (en `www/js/base.js`) en cada entrega; la caché va sola.
8. **Si se añade una clave de idioma, subir también `i18n.js`.** Si no, la app
   muestra el nombre de la clave en pantalla (`ef_times` en vez del texto). Los
   textos ya no viven en `index.html`: van en archivo aparte y es fácil olvidarlo.
9. **Los ids de práctica son posicionales**: al borrar, renumerar todo y revisar
   `VIS_ID` y `ESPECIALES`.
10. **Botones de verdad, no texto pulsable.** Para acciones secundarias, usar
   `<button class="tbtn">`; nunca un `<span onclick>`. Si un `<div>` debe ser
   pulsable, darle `role="button"`, `tabindex="0"` y `onkeydown`.
11. **No cambiar el identificador** (`com.novecami.moment`) una vez publicada la app.
12. **Nada de servidores ni cuentas.** Si algún día se añade contenido remoto,
   habrá que actualizar antes la pantalla de aceptación.

---

## 14. Idiomas y aportaciones de la comunidad

La app lleva dentro **español e inglés**. Otros idiomas se descargan desde la web
y se **importan a mano**; siempre con revisión previa de Jordi Beold.

> **Decidido: la app NO descarga idiomas por su cuenta ni desde la web.** Se
> importan desde un archivo, a mano o mediante la búsqueda en Descargas. Así la
> promesa de «sin cuentas, sin servidores y sin rastreo» se mantiene intacta y no
> hay que matizar el aviso legal.

### 14.1 Textos que la comunidad NUNCA traduce

Se muestran siempre en español o en inglés (el idioma de respaldo elegido).
Viajan en el bloque `fijos` de cada archivo de idioma, separados del resto para
que se vea claro, y **la app los ignora al importar**: `normalizarIdioma()`
descarta `fijos` y las claves de `NO_TRADUCIBLE` que vengan en `interfaz`, fija
`licencia` (AGPL-3.0), `esquema`, `revisado: false` y `traducidoDe`, deja
«Moment» (`MARCA_FIJA`) y cambia por la oficial cada frase que pierde o gana un
marcador (`{n}`, `{d}`…). Lo mismo se hace al arrancar con los idiomas ya
guardados. Hasta la 3.88 un archivo sí podía cambiar los textos legales que se
veían. `t()` busca lo que falte en el idioma de respaldo y, al final, en español.

| Bloque | Por qué |
|---|---|
| Pantalla de aceptación (`ACEPT_*`) | Es la defensa legal |
| Contraindicaciones dentro de prácticas | Un matiz mal traducido puede causar daño |
| Privacidad y titularidad | Responsable, contacto, forma jurídica |
| Pantalla de elección de idioma | Debe entenderse sin haber elegido idioma |
| Nombres propios | «Moment», «El Novè Camí», «Momento para ti» (la función) |

### 14.2 Estructura de datos

`practices.js` separa estructura de textos (ver §4). Los archivos de idioma en
`idiomas/` los genera `tools/exportar-idiomas.js`; **no se editan a mano**:

```
idiomas/indice.json   qué idiomas hay, completitud, sentido de lectura
idiomas/es.json       fijos + categorias + interfaz + practicas
idiomas/en.json
```

Dos reglas que no se negocian:

1. **Las categorías son códigos** (`armonizacion`), no texto traducido.
2. **Todo lo que venga de fuera es JSON, nunca JavaScript.** JSON se lee como
   datos; un archivo de terceros jamás debe ejecutarse.

### 14.3 Cómo funciona en la app

| Pieza | Qué hace |
|---|---|
| `idiomasPropios` (`mpt_idiomas`) | Idiomas importados, guardados en el móvil |
| `revisarIdioma(d)` | Valida antes de aceptar: código, sin HTML, no pisa es/en; el esquema solo se rechaza si es de una versión más nueva |
| `normalizarIdioma(d)` | Deja lo que no se traduce como lo oficial (ver 14.1) y cuenta las frases cambiadas |
| `activarIdioma(d)` | Lo incorpora a `I18N`, `TEXTOS`, `CATEGORIAS` y `CREDITOS` |
| `tipoDeArchivo(texto, nombre)` | Reconoce si es copia, idioma o prácticas |
| `importarArchivo(file)` | **Punto único**: mira el contenido y encamina solo |
| `buscarArchivosMoment()` | Busca en Descargas archivos de Moment y los ofrece |
| `langRespaldo()` / `avisarRespaldo()` | Idioma con el que se rellena lo no traducido |
| `creditoIdioma()` | Nombre de quien tradujo, visible en Ajustes |

**Al importar no hace falta acertar con el botón**: cualquier archivo de Moment
entra por `importarArchivo()` y se encamina según su contenido.

`buscarArchivosMoment()` usa el método nativo `listarArchivosMoment`, que **solo
lee la carpeta Descargas**, solo archivos cuyo nombre encaja, hasta 3 MB y un
máximo de veinte. No rastrea el teléfono ni necesita permiso de almacenamiento.

### 14.4 Validación de una aportación: tres capas

1. **Automática.** `tools/validar-idioma.js`, ejecutada sola por
   `.github/workflows/validar-idioma.yml` cuando una propuesta toca `idiomas/`.
   Comprueba cabecera y cesión AGPL, claves completas, marcadores intactos
   (`{n}`, `{d}`, `[tu nombre]`), HTML peligroso, prácticas inexistentes y
   **vocabulario con riesgo legal** por idioma. Devuelve código 1 si falla.
2. **Revisión humana obligatoria** de Jordi Beold. Es la que decide.

> **Decidido: no habrá retrotraducción automática.** Las traducciones se revisan
> manualmente. Si algún día llega un idioma que no se pueda leer, se resolverá
> con una persona de confianza que lo hable, no con una herramienta automática.

### 14.5 Condiciones de aceptación

- **Cesión bajo AGPL v3**, con casilla obligatoria en la plantilla de propuesta
  (`.github/pull_request_template.md`). Sin ella no se incorpora.
- **Reconocimiento**: el nombre se añade a `CREDITOS` en `i18n.js` y aparece en
  Ajustes.
- **Revisión manual en el móvil** de cómo quedan botones y cajas antes de
  publicar. El alemán y el árabe ocupan hasta un 30% más que el español. Esta
  revisión es obligatoria y no la sustituye ninguna herramienta.
- La guía para quien traduce está en **`TRADUCIR.md`**.

### 14.6 Preparado para alfabetos no latinos

- **Tipografías**: la fuente del sistema va primero. Forzar una fuente latina
  hacía que en chino o árabe salieran cuadrados vacíos.
- **Derecha a izquierda**: `aplicarIdiomaDocumento()` fija `lang` y `dir`; el CSS
  tiene las reglas `[dir="rtl"]`. **Usar `margin-inline`, no `margin-left`**, o la
  inversión no funcionará.
- **Interlineado** ajustado para árabe, hebreo, chino, japonés y coreano.

### 14.7 Estado

| Paso | Estado |
|---|---|
| Categorías como códigos y textos por identificador | Hecho (3.65) |
| Archivos de idioma, índice y relleno con respaldo | Hecho (3.66) |
| Bloque legal separado como no traducible | Hecho |
| Validador y ejecución automática en GitHub | Hecho |
| Reconocimiento de traductores | Hecho (3.67) |
| Importación manual y reconocimiento del tipo de archivo | Hecho (3.68) |
| Detección de archivos en el móvil | Hecho (3.69) |
| Retrotraducción asistida | **Descartada:** la revisión es manual |
| Descarga automática desde la web | **Descartado a propósito** |

## 14 bis. Al cambiar el identificador: desinstalar antes

**Si se cambia `appId`, hay que DESINSTALAR la versión anterior antes de instalar
la nueva.** Si no, Android puede rechazar la instalación con «el paquete parece no
válido», aunque el APK sea perfectamente correcto.

Esto costó varias horas de diagnóstico. Se comprobó, sobre el APK descargado, que
todo estaba bien: firma v1 con sus digests coherentes, firma v2 verificada
matemáticamente, `resources.arsc` sin comprimir y alineado, dex íntegros, sin
`testOnly`, manifiesto correcto. El archivo no tenía ningún defecto: el bloqueo
venía del dispositivo, por el rastro de la instalación anterior.

**Antes de desinstalar, exportar la copia de seguridad** desde Ajustes: al cambiar
el identificador la app nueva empieza vacía.

Comprobaciones útiles si algún día vuelve a fallar una instalación:

```bash
unzip -l app.apk | grep -E 'CERT|resources.arsc'   # firma v1 y recursos
python3 -c "d=open('app.apk','rb').read(); print(b'APK Sig Block 42' in d)"
```

Y en el manifiesto: `minSdkVersion` (Android 14 exige 23 o más), `testOnly`
(impide instalar) y `debuggable`.

## 15. Pendientes conocidos

Los pendientes vivos están en `AGENTS.md` §9. Aquí, solo limitaciones técnicas:

- `build-release.yml` publica como artefacto, no como Release: si da error de
  cuota, aplicarle el mismo cambio que a `build-apk.yml`.
- Los títulos de seis constelaciones y de «Miedos» difieren de los vídeos
  enlazados, por la desmedicalización del vocabulario.
- Sin pruebas en dispositivo real: la batería es jsdom, no Android.
- `listarArchivosMoment` (nativo) no se ha podido probar aquí: **verificar en el
  móvil** que encuentra los archivos de Descargas.
- El APK se compila en modo **release** y firmado: no lleva marca de depuración.
