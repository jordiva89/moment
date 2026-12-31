/* Moment · Materia: despertar con música
   La pantalla «Materia» (antes «Físico») reúne las funciones del cuerpo y de lo que nos
   rodea: de momento, el cuerpo físico y el despertar con música. Este archivo tiene el
   despertar (cfg.despertar, ver configuracion.js), sus avisos y la pantalla de Materia.

   La música nunca se reproduce desde internet dentro de la app: con YouTube, el botón
   «Escuchar» del aviso abre el enlace en la app de YouTube del teléfono; con archivos
   propios, suenan desde el dispositivo (IndexedDB), sin conexión.

   Script clásico: comparte el ámbito global con los demás módulos de js/. */

// Lista de YouTube de Jordi Beold: «Canciones entre la quinta y décima dimensión»
const DESP_LISTA = 'PL0UyPY2z18p3nOmkatQTeC0huTOrwgZhh';
const DESP_LISTA_URL = 'https://www.youtube.com/playlist?list=' + DESP_LISTA;
// Las canciones de esa lista (2026-12-16: 94), «identificador|título» (títulos cortados a 45
// caracteres), para sortear una o para que la persona elija la primera. Si se añaden
// canciones a la lista, hay que añadirlas aquí; el resto lo decide YouTube.
const DESP_CANCIONES = `GTWnvIad1x4|Yo pasé por ahí
z6nfzFRcWYQ|Te soltaste de mis manos
RSRIMfSzLdo|Amor verdadero
xq6l9GGT7KY|SANA TU CUERPO CANTANDO ESTA CANCIÓN TODOS LO…
aatppKAHnKQ|Ser Mi Propio Amor
lZK4wY0SxpQ|Llora, llora, hasta cansar
bFaYHRmw_dE|Vuelve a tí
qH9mzn3SR44|Herencias de luz y sombras
dK9dMHBZ83Y|Sagrada en mi Sombra
dVSI-XZ3vK8|Somos de quien nos cuida / versión 2025 / mus…
kd6N-T5Y5uA|Gracias Dios por todas las bendiciones | mant…
5BfrXAuUy0k|Gracias
6QI_7m2PvpQ|BAJO TUS ALAS
gHDdhrkVzDY|Madre Tierra, Padre Sol / Canto al Amor Sagra…
7E5lJnX-8xM|Permiso para sentir
r8AOToQVb00|Renazco en Mi
Z8YuOLrwO0I|MI ALMA RESPIRA
pumXJi5Df-U|BENDIGO MI CUERPO 🌿 El Mantra que cambiará c…
ObpgOOrcqqY|Salto Cuántico
zYlvuTJSG0s|Los días pasan
glAKWXupqvM|Corazón De Hielo
vQYLx1QirFk|💛"Soy Leal a Mí" | Canción para Sanar la Her…
sfCjnYvnKyI|MI DIOSA INTERIOR
Hl1ts_0CeKI|Canción para Fortalecerte Para tus Aguas Inte…
p8q62OdPDjA|De Bien a Mal
T4Hjn3l4FJo|Aceptar y disfrutar
0y2aIo4hc2w|Dejemos Huellas Bonitas
mp_5b0CNdns|Haz de luz (feat. Blas Cantó)
J0ZDbPIi66E|A Mi Yo de Ayer
4_AqagJV5_Y|Nunca Sera Siempre
j_FgmdoHGPQ|El mejor de tus errores (feat. Alice Wonder)
7MAsveblRBQ|Lo primero, la bondad
_PDYoXHqpIQ|Un solo ser (con Andres Suarez)
gcYN67fqJBo|NO VINE A GUSTAR
z2HmtF2sO_0|Palabras mágicas
I9v5swFa2Bs|Hoy elijo cuidarme
ajL7i6inmZA|EN TRANSFORMACIÓN
3qZ6DeZgXQM|Papá: De Ti, La Fuerza
TfXvQ0iZccI|Mamá: De Ti La Vida
VqNvWWJeke0|Honro, Suelto, Florezco - Sanacion de Nuestra…
vGTdBKEbd60|Hijos, Puentes de Vida
1e4g89I5XCc|Lo Siento, Perdóname, Gracias, Te Amo (108 ve…
IzhnRa2AT5I|Yo Soy Llama Violeta - usa la Llama Violeta p…
SP9sF-D4hFE|El mar me enseñó a soltar
WR5MhPdFLDo|Estrellitas en el Cielo - Escúchala para sana…
N6Hxbh8vCfs|Semilla que Despierta - Nos ayuda a reconecta…
vyzMtGI44b4|Todos Pertenecen | Escucha esto si cargas cul…
PgnBtiafbiE|Mi Niño Interior | sanar la historia de los h…
KX6csfXd_EQ|Mi Niña de Luz | Reconecta con tu esencia 💗
k1wRN1ZaeDc|Corazón de Barro – Canto de Medicina | Fuego …
wIU-KbiO7Qc|Desastre bonito
zgZCc7BGDw4|PAZ EN MÍ | Canción para meditar, soltar mied…
lOexHVs1zMI|Hay Vida (Edición 15 Aniversario)
voxL7ymgJ2o|Rayden - Haz de luz (Videoclip Oficial)
E4O55yrENcU|Gema Castaño - Colores En El Viento (Audio Of…
gzpBINDaCMY|Un Nuevo Yo Despierta
P9drZbwai0M|La Vida Es Eso
IWglFe-PTiE|Soy y No Soy
BmLmbbvSms4|Dejad Que Hablen
x15hunizZzw|Camino Solo
Rf72c8mn3Dw|Mamá Me Dijo
PxCj_oPiOWU|Mi Mejor Amigo
RsD4jmZXtXk|Me Bajo
uoPbmmZNxb8|He Tenido un Sueño
tKhfpvep8ZY|Revolución
breA7dXPaV4|Sólo le Pido a Dios
YXnjy5YlDwk|Marc Anthony - Vivir Mi Vida (Official Video)
Zx8wsNVE9fc|Natalia Lafourcade - Hasta la Raíz (Letra/Lyr…
HAQLZILXx_Q|Phill Collins - No hay salida (BSO Hermano Os…
Er_chfQ1OXc|Beethoven - Piano Sonata No. 14 Moonlight son…
0kYc55bXJFI|Ólafur Arnalds - Near Light (Official Music V…
PxYOI_-cE-s|Marco Polo
GT3RiHYqSUk|Iasos - The Angels Of Comfort
Sd0rvL4lN1Y|Niños Santos
i62Z7_-xzpQ|Los 7 Chakras
o2CsZUHmHeM|SUBIR DE NIVEL
3HhNJ0QyGMM|Más Allá de los Ojos
bdsV3dh2hZU|Luciano Pereyra - Un Mundo Ideal
KUKMMK7g3aw|Hercules "No importa la distancia" (Español L…
5eq9DyMBGeo|Un mundo ideal
-WCuInfhgyE|Pocahontas - Colores En El Viento (By: Susana…
3e8WYJwknI4|Identidad
G1T9fDiqxbM|Eres Tú el Príncipe Azul
YJ0XErJ-f5c|Eres tú | con letra | La Bella Durmiente
z8f1t5I1QG0|Un Poco Loco
ZPK-dXcSFW8|Mi deseo (De "Wish: El Poder de los Deseos")
hWQtm3bvZnQ|Te quiero, mamá
QL2H_u4_wBw|Que Bonita Es La Vida
AFyBQI3q6kM|Madre Tierra (Oye)
6tsLNGHvZaM|💜"Soy Mi Lugar Seguro" I Canción para Sanar …
8g-TlIduQ3A|Yo No Sé Mañana
i5neBtAgc-c|Bonito, Bonito ☀️ – Thiago Navarro Music | Ca…
QtAwtc__bIk|Rayden - Multiverso (Videoclip Oficial)
Yqc3dXtYTz4|Awakening`;
const DESP_LISTAIDS = DESP_CANCIONES.split('\n').map(l=>{ const k=l.indexOf('|'); return {id:l.slice(0,k), t:l.slice(k+1)}; });

// Estudios citados en el apartado «Qué dice la ciencia». Todos con DOI, comprobados en
// PubMed o en Consensus. Si se añade uno, hay que haberlo leído.
const DESP_REFS = [
  {c:'Chanda ML, Levitin DJ (2013). The neurochemistry of music. Trends in Cognitive Sciences, 17(4), 179-193.', doi:'10.1016/j.tics.2013.02.007'},
  {c:'Salimpoor VN, Benovoy M, Larcher K, Dagher A, Zatorre RJ (2011). Anatomically distinct dopamine release during anticipation and experience of peak emotion to music. Nature Neuroscience, 14(2), 257-262.', doi:'10.1038/nn.2726'},
  {c:'de Witte M, Spruit A, van Hooren S, Moonen X, Stams GJ (2020). Effects of music interventions on stress-related outcomes: a systematic review and two meta-analyses. Health Psychology Review, 14(2), 294-324.', doi:'10.1080/17437199.2019.1627897'},
  {c:'Golder SA, Macy MW (2011). Diurnal and seasonal mood vary with work, sleep, and daylength across diverse cultures. Science.', doi:'10.1126/science.1202775'},
  {c:'Xiao Y, Yuwen Z, Yao X (2026). A new day begins: how morning emotions shape the daily journey of college freshmen. Journal of Adolescence.', doi:'10.1002/jad.70147'},
  {c:'McFarlane SJ, García JE, et al. (2020). Auditory countermeasures for sleep inertia: exploring the effect of melody and rhythm in an ecological context. Clocks & Sleep.', doi:'10.3390/clockssleep2020017'},
  {c:'McFarlane SJ, García JE, et al. (2020). Alarm tones, voice warnings, and musical treatments: a systematic review of auditory countermeasures for sleep inertia in abrupt and casual awakenings. Clocks & Sleep.', doi:'10.3390/clockssleep2040031'}
];

function despCfg(){ if(!cfg) return despertarPorDefecto(); if(!cfg.despertar) cfg.despertar = despertarPorDefecto(); return cfg.despertar; }

// Identificador de un vídeo de YouTube a partir de un enlace (youtu.be/…, watch?v=…,
// shorts/…, embed/…, music.youtube.com) o del propio identificador. null si no vale.
function despIdDe(txt){
  const s = String(txt || '').trim();
  if(/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let u;
  try{ u = new URL(/^[a-z]+:\/\//i.test(s) ? s : 'https://' + s); }catch(e){ return null; }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let id = null;
  if(host === 'youtu.be') id = u.pathname.split('/')[1];
  else if(host === 'youtube.com'){
    if(u.pathname === '/watch') id = u.searchParams.get('v');
    else { const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?]+)/); if(m) id = m[1]; }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}
// La dirección de una canción: si es de la lista, sigue con las demás de la lista
function despUrlDe(id){
  return 'https://www.youtube.com/watch?v=' + id + (DESP_LISTAIDS.some(x=>x.id===id) ? '&list=' + DESP_LISTA : '');
}
// Qué canción abre «Escuchar»: la elegida o, si no, una cualquiera de la lista
function despElegirId(c){
  c = c || despCfg();
  if(c.modo === 'fija' && c.url) return c.url;
  return DESP_LISTAIDS[Math.floor(Math.random() * DESP_LISTAIDS.length)].id;
}
function despUrl(c){ return despUrlDe(despElegirId(c)); }
// Abre el enlace fuera de Moment: Android lo entrega a la app de YouTube (en la web, una pestaña)
function despAbrirUrl(url){
  try{ if(IS_NATIVE) location.href = url; else window.open(url, '_blank', 'noopener'); }catch(e){}
}

/* Archivos propios: suenan desde el dispositivo, sin conexión. La cola se arma al pulsar
   «Escuchar»: al azar o en el orden de la lista, y suenan uno tras otro hasta el final. */
let _despCola = [], _despPos = 0, _despURL = null;
function despCola(c){
  const idx = c.arch.map((_, i)=>i);
  if(c.orden === 'azar') for(let i = idx.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
function despCerrarReproductor(){
  const o = document.getElementById('musov');
  if(o){ const a = o.querySelector('audio'); if(a){ try{ a.pause(); }catch(e){} a.removeAttribute('src'); } o.remove(); }
  if(_despURL){ try{ URL.revokeObjectURL(_despURL); }catch(e){} _despURL = null; }
}
async function despSonar(){
  const c = despCfg(), f = c.arch[_despCola[_despPos]], a = document.getElementById('musau');
  if(!f || !a) return;
  const tit = document.getElementById('mustit'); if(tit) tit.textContent = f.nombre;
  try{
    const blob = await ADJ.leer(f.id);
    if(!blob){ if(_despPos < _despCola.length - 1){ _despPos++; despSonar(); } return; }
    if(_despURL){ try{ URL.revokeObjectURL(_despURL); }catch(e){} }
    _despURL = URL.createObjectURL(blob); a.src = _despURL;
    await a.play();
  }catch(e){ /* si Android no deja sonar solo, la persona pulsa ▶ en el reproductor */ }
}
function despSiguiente(d){
  if(!_despCola.length) return;
  _despPos = (_despPos + d + _despCola.length) % _despCola.length; despSonar();
}
function despReproducirArchivos(){
  const c = despCfg();
  if(!c.arch.length){ toast(t('mus_arch_ninguno')); return; }
  despCerrarReproductor();
  _despCola = despCola(c); _despPos = 0;
  const ov = document.createElement('div');
  ov.id = 'musov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(43,36,28,.7);z-index:300;display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${esc(t('mus_title'))}" style="width:100%;max-width:520px;margin:0">
    <h2 style="margin:0 0 6px">🎵 ${t('mus_notif_t')}</h2>
    <p id="mustit" style="margin:0 0 8px;font-weight:700;word-break:break-word"></p>
    <audio id="musau" controls style="width:100%" preload="auto"></audio>
    <div class="row" style="margin-top:10px"><button type="button" class="btn ghost" style="flex:1" onclick="despSiguiente(-1)">⏮ ${t('mus_ant')}</button>
    <button type="button" class="btn ghost" style="flex:1" onclick="despSiguiente(1)">${t('mus_sig')} ⏭</button></div>
    <div class="row" style="margin-top:8px"><button type="button" class="btn primary" style="flex:1" onclick="despCerrarReproductor()">${t('mus_cerrar')}</button></div></div>`;
  ov.addEventListener('click', e=>{ if(e.target === ov) despCerrarReproductor(); });
  document.body.appendChild(ov);
  const a = document.getElementById('musau');
  a.addEventListener('ended', ()=>{ if(_despPos < _despCola.length - 1) despSiguiente(1); });
  despSonar();
}
// «Escuchar», desde el botón del aviso o desde Ajustes
function despEscuchar(){
  const c = despCfg();
  if(c.modo === 'archivos') despReproducirArchivos();
  else despAbrirUrl(despUrl(c));
}
// Al pulsar «Escuchar» en el aviso: espera a que la app esté lista
function despTocado(n){
  n = n || 0;
  if(!cfg || document.getElementById('splash')){ if(n < 30) setTimeout(()=>despTocado(n + 1), 400); return; }
  despEscuchar();
}

// El aviso de cada uno de los próximos días, a la hora elegida. Se suma a la lista que
// arma nativeReschedule (avisos.js); «day» es la fecha y «d» los días desde hoy.
function despertarAvisos(day, d, canal, now){
  const c = cfg && cfg.despertar;
  if(!c || !c.on) return [];
  const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(c.h/60), c.h%60, 0);
  if(at <= now) return [];
  return [{
    id: 80000 + d, title: '🎵 ' + t('mus_notif_t'), body: t('mus_notif_b'),
    schedule: {at, allowWhileIdle: true}, channelId: canal, actionTypeId: 'MUS',
    extra: {mus: 1}
  }];
}

/* ---- Ajustes del despertar (en Materia y al final de Notificaciones) ---- */
function despRefrescar(){
  LS.set('mpt_cfg', cfg);
  try{ scheduleNext(); }catch(e){}
  conservarPos(()=>{ if(tab === 'set') renderSet(); else renderMateria(); });
}
function despToggle(on){ despCfg().on = !!on; despRefrescar(); }
function despModo(m){ despCfg().modo = ['fija', 'archivos'].includes(m) ? m : 'lista'; despRefrescar(); }
function despHora(e){ const c = despCfg(); abrirReloj(c.h, m=>{ c.h = m; despRefrescar(); }, faseDe(e)); }
function despEnlace(v){
  if(!String(v || '').trim()){ return; }
  const id = despIdDe(v);
  if(!id){ toast(t('mus_bad')); return; }
  const c = despCfg(); c.url = id; c.modo = 'fija';
  despRefrescar();
}
function despCancion(id){
  if(!id) return;
  const c = despCfg(); c.url = id; c.modo = 'fija';
  despRefrescar();
}
function despOrden(o){ despCfg().orden = o === 'fijo' ? 'fijo' : 'azar'; despRefrescar(); }
const DESP_MAX_ARCH = 30;
async function despAnadir(input){
  const c = despCfg(), files = [...((input && input.files) || [])];
  if(input) input.value = '';
  let n = 0, grandes = 0, otros = 0;
  for(const f of files){
    if(c.arch.length >= DESP_MAX_ARCH){ toast(t('mus_arch_max').replace('{n}', DESP_MAX_ARCH)); break; }
    if(adjTipo(f.type, f.name) !== 'audio'){ otros++; continue; }
    if(f.size > ADJ_MAX_MB * 1024 * 1024){ grandes++; continue; }
    const id = 'd' + Date.now() + Math.floor(Math.random() * 1000) + 'x' + n;
    try{
      await ADJ.guardar(id, f);
      c.arch.push({id, nombre: texto(f.name, 120), mime: texto(f.type, 60), kb: entero(Math.round(f.size / 1024), 0, 1e7, 0)});
      n++;
    }catch(e){ anota('despertar', e); toast(t('adj_fail')); }
  }
  if(grandes) toast(t('adj_too_big').replace('{n}', ADJ_MAX_MB));
  else if(otros) toast(t('mus_arch_solo_audio'));
  if(n){
    c.modo = 'archivos';
    try{ if(!IS_NATIVE && navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}
  }
  despRefrescar();
}
function despQuitar(i){
  const c = despCfg(), f = c.arch[i]; if(!f) return;
  adjBorrar(f.id).catch(()=>{});
  c.arch.splice(i, 1);
  despRefrescar();
}
function despMover(i, d){
  const c = despCfg(), k = i + d; if(k < 0 || k >= c.arch.length) return;
  [c.arch[i], c.arch[k]] = [c.arch[k], c.arch[i]];
  despRefrescar();
}
function despCiencia(){
  return `<details class="subcaja" style="margin-top:12px">
    <summary style="cursor:pointer;font-weight:700">${t('mus_cien')}</summary>
    <p class="muted" style="margin:8px 0 0">${t('mus_c1')}</p>
    <p class="muted" style="margin:8px 0 0">${t('mus_c2')}</p>
    <p class="muted" style="margin:8px 0 0">${t('mus_c3')}</p>
    <p class="muted" style="margin:8px 0 0">${t('mus_c4')}</p>
    <div class="infobox" style="margin-top:10px">${t('mus_c_ojo')}</div>
    <p style="margin:12px 0 4px"><b>${t('mus_refs')}</b></p>
    <ol class="muted" style="margin:0;padding-left:20px;font-size:.85rem;line-height:1.5">${DESP_REFS.map(r=>`<li>${esc(r.c)} <a class="plink" href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener noreferrer">doi:${esc(r.doi)}&nbsp;↗</a></li>`).join('')}</ol>
  </details>`;
}
function despArchivosHTML(c){
  const filas = c.arch.map((f, i)=>`<div style="margin:0 0 10px;text-align:left">
      <div style="font-size:.88rem;word-break:break-word;margin:0 0 4px">🎧 <b>${esc(f.nombre)}</b> · ${tamanoTxt(f.kb || 0)}</div>
      <div class="row" style="margin:0">
        <button type="button" class="btn ghost small" aria-label="${esc(t('mus_subir'))}" onclick="despMover(${i},-1)" ${i===0?'disabled':''}>↑</button>
        <button type="button" class="btn ghost small" aria-label="${esc(t('mus_bajar'))}" onclick="despMover(${i},1)" ${i===c.arch.length-1?'disabled':''}>↓</button>
        <button type="button" class="btn ghost small" onclick="despQuitar(${i})">${t('ef_dr_del')}</button></div></div>`).join('');
  return `<p class="muted" style="margin:0 0 6px 26px;font-size:.85rem">${t('mus_arch_txt')}</p>
    <div style="margin:0 0 8px 26px;text-align:left">
      ${filas || `<p class="muted" style="margin:0 0 6px;font-size:.85rem">${t('mus_arch_ninguno')}</p>`}
      <input type="file" id="desp_arch" accept="audio/*" multiple style="display:none" onchange="despAnadir(this)">
      <button type="button" class="btn ghost small" onclick="document.getElementById('desp_arch').click()">${t('mus_arch_add')}</button>
      <p style="margin:10px 0 4px;font-weight:700;font-size:.88rem">${t('mus_arch_orden')}</p>
      <label class="chkrow" style="margin:0 0 4px"><input type="radio" name="desp_orden" ${c.orden==='azar'?'checked':''} onchange="despOrden('azar')"> <span>${t('mus_arch_azar')}</span></label>
      <label class="chkrow" style="margin:0"><input type="radio" name="desp_orden" ${c.orden==='fijo'?'checked':''} onchange="despOrden('fijo')"> <span>${t('mus_arch_fijo')}</span></label>
    </div>`;
}
function despertarHTML(){
  const c = despCfg();
  const aviso = IS_NATIVE ? (notifActive() ? '' : `<p class="muted" style="margin:8px 0 0;font-size:.85rem">⚠️ ${t('mus_sin_avisos')}</p>`)
                          : `<p class="muted" style="margin:8px 0 0;font-size:.85rem">ℹ️ ${t('mus_solo_app')}</p>`;
  const enLista = DESP_LISTAIDS.find(x=>x.id===c.url);
  return `<p class="muted" style="margin:0 0 8px">${t(IS_NATIVE?'mus_intro':'mus_web_intro')}</p>
    <label class="chkrow" style="margin:0 0 6px"><input type="checkbox" ${c.on?'checked':''} onchange="despToggle(this.checked)"> ${t('mus_on')}</label>
    ${c.on ? `
      <label class="fld">${t('mus_hora')}</label>
      <div style="margin:0 0 8px"><button type="button" class="btn ghost" style="margin:0;font-weight:700" onclick="despHora(event)">🕐 ${horaPartes(c.h)}</button></div>
      <label class="chkrow" style="margin:0 0 6px"><input type="radio" name="desp_modo" ${c.modo==='lista'?'checked':''} onchange="despModo('lista')"> <span>${t('mus_modo_lista')}</span></label>
      ${c.modo==='lista' ? `<p class="muted" style="margin:0 0 6px 26px;font-size:.85rem">${t('mus_lista_txt')}</p>` : ''}
      <label class="chkrow" style="margin:0 0 6px"><input type="radio" name="desp_modo" ${c.modo==='fija'?'checked':''} onchange="despModo('fija')"> <span>${t('mus_modo_fija')}</span></label>
      ${c.modo==='fija' ? `
        <p class="muted" style="margin:0 0 6px 26px;font-size:.85rem">${t('mus_fija_txt')}</p>
        <div style="margin:0 0 8px 26px">
          <select style="width:100%" onchange="despCancion(this.value)" aria-label="${esc(t('mus_elige'))}">
            <option value="">${t('mus_elige')}</option>
            ${DESP_LISTAIDS.map(x=>`<option value="${esc(x.id)}" ${x.id===c.url?'selected':''}>${esc(x.t)}</option>`).join('')}
          </select>
          <input type="text" inputmode="url" autocomplete="off" spellcheck="false" maxlength="200" placeholder="${esc(t('mus_fija_ph'))}"
            style="width:100%;margin-top:8px" onchange="despEnlace(this.value)">
          <p class="muted" style="margin:6px 0 0;font-size:.85rem">${c.url && !enLista ? `${t('mus_fija_actual')} <a class="plink" style="display:inline;margin:0" href="https://www.youtube.com/watch?v=${esc(c.url)}" target="_blank" rel="noopener noreferrer">youtube.com/watch?v=${esc(c.url)}&nbsp;↗</a>` : (c.url ? '' : t('mus_fija_ninguna'))}</p>
        </div>` : ''}
      <label class="chkrow" style="margin:0 0 6px"><input type="radio" name="desp_modo" ${c.modo==='archivos'?'checked':''} onchange="despModo('archivos')"> <span>${t('mus_modo_arch')}</span></label>
      ${c.modo==='archivos' ? despArchivosHTML(c) : ''}
      <p class="cbtn" style="margin:8px 0 0"><button type="button" class="tbtn" onclick="despEscuchar()">▶ ${t('mus_escuchar')}</button></p>
      ${aviso}` : ''}
    ${despCiencia()}`;
}

/* ---- Pantalla Materia ---- */
let matSub = null;     // null = las funciones; 'cuerpo' | 'despertar' | 'noche' | 'habitos' = una de ellas
function matAbrir(sub){ pushView({type:'tab', tab:'body', sub}); }
// «Volver» a la izquierda, igual que en matCabecera: la clase .matcab lo alinea
// (un <div> con un botón suelto se centraría).
function matVolver(){
  return `<div class="matcab"><button type="button" class="btn small ghost" onclick="atrasApp()">${t('mat_back')}</button></div>`;
}
// Cabecera de las pantallas de Materia con apartados plegables: «Volver» a un lado y
// «Plegar todo / Desplegar todo» al otro, en la misma fila.
function matCabecera(fnPlegar, todoPlegado){
  return `<div class="matcab"><button type="button" class="btn small ghost" onclick="atrasApp()">${t('mat_back')}</button>
    <button type="button" class="btn small ghost" onclick="${fnPlegar}">${todoPlegado?t('set_expand_all'):t('set_collapse_all')}</button></div>`;
}
function renderMateria(){
  const M = document.getElementById('main');
  if(matSub === 'cuerpo'){ renderCuerpo(); return; }
  if(matSub === 'despertar'){
    M.innerHTML = matVolver() + `<div class="card"><h2 style="margin:0 0 10px">🎵 ${t('mus_title')}</h2>${despertarHTML()}</div>
      <div class="card"><h2 style="margin:0 0 12px">${t('nc_social')}</h2>${ncSocialBlock()}</div>`;
    return;
  }
  if(matSub === 'habitos'){
    M.innerHTML = matVolver() + habitosHTML();
    return;
  }
  if(matSub === 'noche'){
    M.innerHTML = matCabecera('toggleAllNoc()', nocTodoPlegado()) + nocheHTML() + `<div class="card"><h2 style="margin:0 0 12px">${t('nc_social')}</h2>${ncSocialBlock()}</div>`;
    return;
  }
  const cuadro = (sub, ic, tit, desc) => `<button type="button" class="matcuadro" onclick="matAbrir('${sub}')">
    <span class="matic" aria-hidden="true">${ic}</span><b>${tit}</b><span class="muted">${desc}</span></button>`;
  M.innerHTML = `<div class="card"><h2 style="margin:0 0 6px">${t('mat_title')}</h2>
    <p class="muted" style="margin:0 0 12px">${t('mat_intro')}</p>
    <div class="matgrid">
      ${cuadro('cuerpo', '💪', t('mat_cuerpo'), t('mat_cuerpo_d'))}
      ${cuadro('despertar', '🎵', t('mat_musica'), t('mat_musica_d'))}
      ${cuadro('noche', '🌙', t('mat_noche'), t('mat_noche_d'))}
      ${cuadro('habitos', '📱', t('mat_habitos'), t('mat_habitos_d'))}
    </div></div>
    <div class="card"><h2 style="margin:0 0 12px">${t('nc_social')}</h2>${ncSocialBlock()}</div>`;
}
