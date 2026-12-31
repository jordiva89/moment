# Moment · guía para continuar el proyecto

**Empezar por aquí**, seas una IA o una persona que desarrolla. En diez minutos deja
claro qué es Moment, qué no se puede romper, cómo se cambia y se publica, y qué queda
pendiente. El detalle está en los documentos del apartado 2.

## 1. Qué es, en un minuto

- **Moment** («Momento para ti») propone a lo largo del día prácticas breves de bienestar
  y exploración personal. Es de **Jordi Beold** y forma parte de **El Noveno Camino**.
- Un solo código (`www/`, HTML + CSS + JavaScript **sin compilar ni framework**) con dos salidas:
  - **App Android**: Capacitor 6 la envuelve; GitHub Actions construye el APK.
  - **Web**: Cloudflare publica la carpeta `www` en <https://moment.jordiva89.workers.dev>.
    Aún no hay dominio propio.
- **No hay servidor, cuentas ni rastreo.** Los datos viven en el dispositivo (`localStorage`;
  los archivos, en IndexedDB).
- Idiomas incluidos: español (el de referencia) e inglés.
- Licencia: **AGPL v3** para el código; los textos y prácticas son de su autor.
- La versión actual está en `APP_VERSION`, en `www/js/base.js`.

## 2. Qué documento leer

| Documento | Para qué |
|---|---|
| `AGENTS.md` (este) | Reglas, forma de trabajar, publicar, decisiones y pendientes |
| `FUNCIONES.md` | Todo lo que hace la app, visto por quien la usa |
| `DOCUMENTACION-TECNICA.md` | Cómo está hecha: módulos, datos, motor del día, avisos, Android, idiomas |
| `AUDITORIA.md` · `SECURITY.md` | Qué se ha revisado de seguridad y cómo avisar de un fallo |
| `TRADUCIR.md` | Guía para quien traduce |
| `tools/auditoria/LEEME.md` | Las pruebas y los analizadores |

`CLAUDE.md` solo remite a este archivo, para que haya una única guía.

## 3. Trabajar con Jordi

- Hablarle **en catalán**. La app, el código y los documentos están en **español**.
- **No es programador**: explicar el resultado, no el mecanismo. Cuando algo le toque a él
  (GitHub, Cloudflare, instalar el APK), dar los pasos de uno en uno y con el nombre exacto
  de cada botón. Suele leer desde el móvil: respuestas cortas, con la conclusión delante.
- **Ceñirse a lo que pide.** Si se ve otra cosa que mejorar, decirlo, no hacerlo.
- Si pide **opinión u opciones**, quiere pensarlo antes: proponer y esperar.
- **Sus textos se transcriben con sus palabras, su orden y su sitio.** Solo se corrige la
  gramática y la ortografía, diciendo qué se ha corregido. Cualquier otro cambio se propone aparte.
- Las prácticas y ejercicios nuevos **se proponen antes** de añadirlos.
- Lo que se afirme con base científica o histórica lleva **referencia comprobada**.

## 4. Reglas que no se rompen

Privacidad y seguridad:

1. **La app no se conecta a internet.** La política de contenido mantiene `connect-src 'self'` y
   `frame-src 'none'`, en `www/index.html` y, en la web, en `www/_headers`. Solo enlaza hacia fuera.
2. **Nada de reproductor de YouTube dentro de la app**: se abre el enlace fuera.
3. **Ningún permiso nuevo de Android** sin que Jordi lo decida. Hoy son tres: avisos, alarmas exactas
   y exención de batería. `SYSTEM_ALERT_WINDOW` no debe aparecer nunca.
4. Lo que escribe la persona o entra en un archivo se sanea (`saneado.js`) y se escapa (`esc()`,
   `enlaceSeguro()`, `jsAttr()`).
5. **Este repositorio es público**: ni claves, ni contraseñas, ni datos personales.

Textos:

6. **Tono de recomendación, nunca imperativo**: «Puedes elegir…», «Se recomienda…», «Elegir…».
   Quedan fuera los textos legales, las prácticas de la biblioteca y las instrucciones para una IA.
7. **Ninguna afirmación sanitaria ni promesa de eficacia.** Hay un motivo legal: ver
   `DOCUMENTACION-TECNICA.md` §10.
8. **Los textos legales no se tocan** sin que Jordi lo pida expresamente.
9. Todo texto va en `www/i18n.js`, en **español e inglés**, y se pinta con `t('clave')`.
10. «Compartir es servir, servir es crecer y crear» se muestra a **quien comparte**, nunca en el
    mensaje que recibe la otra persona.

Experiencia:

11. **Sin sonidos ni distracciones** al usar la app. Solo suenan los avisos y la música que se pide.
12. No recomendar TrackerControl, NetGuard ni Aegis: se valoró y se descartó.

Código:

13. **Nunca `nativeReschedule()` directo**: siempre `pedirReprogramacion()` (batería).
14. **No cambiar el identificador** `com.novecami.moment`.
15. Un ajuste nuevo en `cfg` necesita su **migración** (`MIGRACIONES`, en `configuracion.js`) y su saneado.
16. Un módulo nuevo se añade en `www/index.html` y en `FILES` de `www/sw.js`.

El resto de reglas técnicas está en `DOCUMENTACION-TECNICA.md` §13. Muchas de estas las vigila `npm test`.

## 5. Hacer un cambio, paso a paso

```bash
npm ci                                 # una vez (Node 22)
npm test                               # antes de tocar nada: todo debe salir OK
git checkout main && git pull          # importante: al fusionar se aplasta en un solo
                                       # commit, así que el de aquí ya no sirve de base
git checkout -b v4.XX-descripcion      # siempre una rama; nunca directo a main
#   …cambiar en www/…
npm test                               # otra vez, con pruebas nuevas para lo nuevo
npm run auditoria                      # código muerto, batería y vocabulario legal
```

Para ver la app en el ordenador: `python3 -m http.server 8000 -d www` y abrir
<http://localhost:8000>. Eso muestra la versión **web**; las pruebas simulan también la de Android.

Antes de proponer el cambio:

- [ ] `APP_VERSION` subida en `www/js/base.js` y la misma versión en `FUNCIONES.md`.
- [ ] Textos en los dos idiomas y `node tools/exportar-idiomas.js` ejecutado (regenera `idiomas/`).
- [ ] `FUNCIONES.md` y `DOCUMENTACION-TECNICA.md` al día con lo que cambia.
- [ ] Pensado en **las dos salidas**: `IS_NATIVE` es verdadero en el APK y falso en la web.
- [ ] Mirado en pantalla a 390 px de ancho si cambia algo visual.
- [ ] `escaner-legal.js` no encuentra vocabulario de riesgo **nuevo** (los casos conocidos están justificados).

Si solo cambian documentos o `tools/auditoria/`, no hace falta subir la versión.

## 6. Publicar

1. Pull request a `main` y fusión con *squash*. Título: `v4.XX: qué cambia`.
2. **APK**: arranca solo al fusionar (acción «Construir APK», unos cinco minutos). Pasa las pruebas y
   lo deja en la *release* `apk-ultimo`. No arranca si solo cambian documentos, `tools/auditoria/` o workflows.
   Si falla al descargar dependencias con un error 429, no es del código: volver a lanzarla.
3. **Web**: se publica **una vez cada noche**, y solo si hay cambios en `www` (acción «Publicar la web cada
   noche», `.github/workflows/publicar-web.yml`). Es el mismo sistema que en las otras webs de Jordi:
   - a las 2:00, si el último cambio tiene más de una hora; si no, a las 4:00 y después cada hora hasta publicar;
   - pasa las pruebas y pone la rama `web` igual que `main`; Cloudflare (proyecto `moment`) despliega esa rama;
   - para publicar al momento, si Jordi lo pide: Actions › Publicar la web cada noche › Run workflow.

   **No trabajar nunca en la rama `web`** ni subirle nada a mano. El APK no espera a la noche.
4. **Comprobar** que la *release* lleva la versión nueva. La web la mostrará en Ajustes al día siguiente.
5. **Google Play**: acción manual «Release para Google Play y web». Todavía no se ha publicado allí.

La firma del APK vive en los secretos `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD` y
`ANDROID_KEY_PASSWORD`. **Si se pierde la clave, no se podrán publicar actualizaciones.**

## 7. App y web: en qué se diferencian

| | App Android | Web |
|---|---|---|
| Avisos | Del sistema, con botones | Un calendario `.ics` de 84 días que la persona añade al suyo |
| Límite por hora | Cuántos avisos se ven | Cuántas prácticas entran en el calendario |
| Despertar con música | Aviso con botón «Escuchar» | Aviso diario en el calendario, con el enlace |
| Recordatorio de «Noche sin pantallas» | Aviso | No llega: solo se deja preparado |
| Compartir | El APK y un mensaje | El enlace de la web |
| Estadísticas | Sí | No: solo «Tu opinión» |
| Ajustes de Android (luz nocturna…) | Botón directo | Solo la ruta escrita |
| Dónde se guardan los datos | Siempre en el móvil: sin ellos no habría avisos | Lo elige la persona: en este navegador, solo en una copia suya, o en ningún sitio |

La dirección de la web está en un único sitio: `WEB_APP_URL`, en `www/js/calendario.js`.
Si cambia, quien ya descargó el calendario conserva la antigua.

## 8. Decisiones tomadas (no reabrir sin motivo)

- **Sin framework ni compilador**: el código se ejecuta tal cual y cualquiera puede leerlo.
- **La app no descarga idiomas**: se importan desde un archivo, con revisión humana de Jordi.
- **iOS, descartado por ahora**: esas personas usan la web.
- **Web en Cloudflare** desde la 4.19 (antes, Netlify). Se publica de noche; el APK, al momento.
- **Música con YouTube**: solo se abre el enlace. La alternativa sin internet son los audios propios.
- **Cuerpo físico**: un solo horario y una sola propuesta por día, con MuscleWiki, DAREBEE o ambos, de
  1 a 7 días. Solo se enlaza: no se copia su contenido.
- **Luz azul y gafas**: se presentan como apoyo, con la evidencia mixta explicada, nunca como solución.
- **Lanzador minimalista**: se recomienda Olauncher con un enlace; no se integra.
- **Copia de seguridad en la web**: se conserva. No es lo mismo que el calendario, que Moment no puede
  volver a leer.
- **Dónde se guardan los datos (solo web)**: lo decide la persona, en la bienvenida y en Ajustes → Datos
  y privacidad. `navegador` escribe en `localStorage` como siempre; `copia` y `nada` guardan solo en
  memoria (viven mientras la pestaña esté abierta) y vacían el navegador al elegirlas. Hasta que se
  responde no se escribe nada: también el idioma y la aceptación esperan en memoria. Con `copia` y `nada`,
  la bienvenida y la aceptación vuelven a aparecer en cada visita; es el precio de no guardar nada y así
  se avisa en la propia pantalla. Todo pasa por `LS` (`www/js/base.js`): ningún módulo toca `localStorage`
  por su cuenta, y quien ya usaba la web sigue en `navegador` sin notar el cambio.

## 9. Pendientes

Esperan la decisión de Jordi:

- [ ] En la web, el texto de la copia de seguridad (`bk_txt`) habla de «cambiar de móvil o reinstalar la
      app», que ahí no encaja. Falta también recomendar añadir Moment a la pantalla de inicio: con la
      opción `navegador`, Safari puede borrar los datos de una web tras siete días de uso sin visitarla.
- [ ] Texto de la infografía de «Abrir y cerrar el día», que aporta Jordi.

Técnicos:

- [ ] **Cloudflare no recibe los cambios de la rama `web`** (comprobado el 31-12-2026). Lo más probable es que la app
      «Cloudflare Workers and Pages» de GitHub no tenga acceso a este repositorio. Lo activa Jordi en GitHub › Settings ›
      Applications › Cloudflare Workers and Pages › Configure › Repository access: añadir `moment` y guardar. Después,
      comprobar que un cambio en `web` crea un despliegue en Cloudflare. Mientras tanto, hay que lanzarlo a mano allí.
- [ ] Borrar las ramas antiguas ya fusionadas.
- [ ] Dominio propio para la web, cuando lo haya.

Por comprobar en un móvil real (las pruebas son simuladas; el de Jordi es realme/OPPO):

- [ ] Botón «Escuchar» y audios propios; recordatorio de «Noche sin pantallas».
- [ ] Botones de luz nocturna y atenuación extra.
- [ ] Compartir una práctica por correo; sesiones de «Cuerpo físico» en la Agenda.
- [ ] El calendario de la web, importado en Google Calendar y en iPhone.

Revisión de contenido:

- [ ] Las prácticas de «Cuerpo y temblor», por alguien formado en TRE.
- [ ] Los enlaces de MuscleWiki de gemelos y hombros.

Al resolver uno, quitarlo de aquí en el mismo cambio.

## 10. Maquetas de las pantallas

`tools/auditoria/maquetas.js` saca de la app real todas las pantallas (Android, bienvenida y web), cada
una en HTML editable y en imagen, para revisar el diseño sin instalar nada. Cómo usarlo:
`tools/auditoria/LEEME.md`.
