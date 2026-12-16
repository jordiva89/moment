/* Moment · Tu patrón: configuración, migraciones y categorías
   Qué ha elegido la persona (hora, intervalo, duración, categorías) y cómo se actualiza la configuración guardada al cambiar de versión.

   Script clásico: comparte el ámbito global con los demás módulos de js/, que
   index.html carga en orden (ver la tabla en DOCUMENTACION-TECNICA.md). El orden
   solo importa para lo que se ejecuta al cargar; las funciones se llaman después. */

function esCatConst(c){ return c==='constelaciones'||c==='Constellations'; }
// La práctica de visualización diaria vive ahora en Introspección: se localiza por
// su id fijo (VIS_ID, definido en practices.js), no por categoría.
function practicaVis(){ try{ return byId(VIS_ID) || null; }catch(e){ return null; } }

function totalCats(){ try{ return new Set(PRACTICES.map(p=>p.cat)).size; }catch(e){ return 19; } }

/* ---- Tres modos que se combinan ----
   El día se forma con tres fuentes, independientes entre sí:
     · el patrón (cfg.patron): a horas fijas, desde la primera y cada X horas;
     · al azar (cfg.azar.on): a horas distintas cada día, dentro de una franja;
     · los «Momentos para ti» propios, que se activan o pausan uno a uno.
   En la bienvenida se elige solo uno; en Ajustes se combinan como se quiera.
   Lo que antes era «solo mis momentos» es ahora patrón y azar apagados. */
function patronActivo(){ return !!cfg && cfg.patron!==false; }
// Separación mínima, en minutos, entre una práctica al azar y cualquier otra propuesta.
// Se define aquí (y no en azar.js) porque la usan las migraciones, que se ejecutan al
// cargar este archivo, antes que azar.js.
const AZ_SEP_DEF = 13;
// Valores de partida del modo al azar: de 09:00 a 21:00, de 3 a 5 prácticas al día,
// con al menos 13 minutos entre una y otra, de todas las categorías (excl = las que
// NO se proponen).
function azarPorDefecto(){ return {on:false, ini:9*60, fin:21*60, min:3, max:5, sep:AZ_SEP_DEF, excl:[]}; }

/* ---- «Abrir y cerrar el día» (4.01) ----
   Un cuarto modo que se suma a los otros tres. Por la mañana, un bloque de quietud,
   intención y visualización; durante el día, si se quiere, el «recuerdo de sí»; por
   la noche, el repaso. Los campos van planos para sanearlos sin sorpresas:
     mModo 'primera' = a la hora de la primera práctica del día · 'hora' = a mh
     dOn  aviso durante el día · dModo 'cada' = cada dCada horas · 'azar' = dN al azar
     nModo 'hora' = a nh (por defecto, una hora antes de dormir) · 'ultima' = a la
           hora de la última práctica del día
   Se define aquí y no en dia.js porque la usan las migraciones, que se ejecutan al
   cargar este archivo. */
function diaPorDefecto(){
  return {on:false, mModo:'primera', mh:8*60, dOn:false, dModo:'cada', dCada:3, dN:2, nModo:'hora', nh:22*60};
}
/* ---- Días libres (4.01) ----
   Fechas (vacaciones, un retiro, un taller) en las que la app no propone nada del
   patrón ni del azar. Lo fijado a mano (momentos propios, Físico, «Abrir y cerrar
   el día») sigue saliendo. basicas = cuántas prácticas «básicas» proponer igualmente
   esos días (0 = ninguna); finde = sábados y domingos libres; fest = festivos
   nacionales elegidos (ids de FESTIVOS, en dia.js). */
// Momentos propios: se pueden apagar todos a la vez sin borrarlos (4.06)
function momentosActivos(){ return !(cfg && cfg.momentos===false); }
function libresPorDefecto(){ return {rangos:[], basicas:0, finde:false, fest:[]}; }
/* Categorías que solo salen cuando la persona las elige: las de «Inicio y cierre del
   día» tienen su momento (mañana o noche) y las de «Cuerpo y temblor» llevan un aviso
   previo. No entran en lo que la app elige sola (patrón, azar, sustituciones), pero
   sí como favoritas, categoría preferida o momento propio. */
const CATS_A_MANO = ['diario', 'temblor'];
/* Límite de avisos por hora: max 0 = sin límite. «prio» es el orden en que se conservan
   los tipos de momento cuando hay más avisos de los permitidos en una misma hora. */
const AV_TIPOS = ['propio','dia','azar','patron'];
function avisosPorDefecto(){ return {max:0, prio:AV_TIPOS.slice()}; }
/* Despertador con música. El aviso lleva un botón «Escuchar» que, según «modo»:
   'lista' abre en YouTube una canción cualquiera de la lista; 'fija' abre la canción
   elegida (de la lista o cualquier otra; «url» guarda solo el identificador de 11
   caracteres) y YouTube sigue con el resto; 'archivos' hace sonar los audios propios
   de «arch» ({id, nombre, mime, kb}, guardados en IndexedDB), al azar o en el orden de
   la lista según «orden» ('azar' | 'fijo'). */
// Recordatorio de «Noche sin pantallas» (4.13): apagado; a las 21:30 hasta que la persona elija otra hora
function nochePorDefecto(){ return {on:false, h:21*60+30}; }
function despertarPorDefecto(){ return {on:false, h:7*60, modo:'lista', url:'', orden:'azar', arch:[]}; }
function propuestaAuto(p){ return !!p && !p.fis && !CATS_A_MANO.includes(p.cat); }

/* ---- Constelaciones «x por semana» ----
   cfg.constSem = {on, filas:[{d, h, pid}]}: de 1 a 7 a la semana, cada una con su
   día (0 = domingo … 6 = sábado), su hora (minutos desde medianoche) y su
   constelación (pid) o null = al azar.
   Hasta la 3.88 eran días × horas ({dias:[…], horas:[…]}): no quedaba claro qué hora
   iba con qué día. Cada combinación antigua pasa a ser una fila, hasta 7. */
const CONST_SEM_MAX = 7;
function constSemFilasDe(s){
  const o = {on: !!(s && s.on), filas: []};
  if (s && Array.isArray(s.filas)) o.filas = s.filas.slice(0, CONST_SEM_MAX).map(f=>({d:f.d, h:f.h, pid:f.pid||null}));
  else if (s && Array.isArray(s.dias) && Array.isArray(s.horas)){
    const lunesPrimero = (a,b)=>((a+6)%7)-((b+6)%7);
    s.dias.slice().sort(lunesPrimero).forEach(d=>
      s.horas.slice().sort((a,b)=>a-b).forEach(h=>{ if(o.filas.length<CONST_SEM_MAX) o.filas.push({d, h, pid:null}); }));
  }
  if (o.on && !o.filas.length) o.on = false;
  return o;
}

/* migración desde versión anterior (wakeH/wakeM) */
if(cfg && cfg.wakeH!==undefined){ cfg={startH:cfg.wakeH, startM:cfg.wakeM, freq:cfg.freq, span:cfg.span}; LS.set('mpt_cfg',cfg); dayState=null; }
/* ---- Migraciones de la configuración ----
   Cada ajuste nuevo se añade aquí, con su número. La configuración guarda en qué
   versión está (cfg.v) y solo se aplican las migraciones que le faltan, en orden.
   Antes esto eran comprobaciones sueltas que se ejecutaban siempre y crecían sin
   control; así queda claro qué se añadió, cuándo y en qué orden. */
const MIGRACIONES = [
  { v:1, aplica(c){ if(c.favPerDay===undefined) c.favPerDay=1; } },
  { v:2, aplica(c){ if(c.constIni===undefined){ c.constIni=false; c.constMed=false; c.constFin=false; } } },
  { v:3, aplica(c){ if(c.constNo===undefined) c.constNo=false; } },
  { v:4, aplica(c){ if(c.soloEventos===undefined) c.soloEventos=false; } },
  { v:5, aplica(c){ if(c.visDia===undefined) c.visDia=false; } },
  { v:6, aplica(c){ if(!c.catsPref) c.catsPref={}; } },
  // v7: las categorías preferidas se guardaban con el nombre en español
  // («Armonización»); ahora se guardan con el código («armonizacion»).
  { v:8, aplica(c){ if(!c.langBiblio) c.langBiblio='es'; } },
  { v:7, aplica(c){
      if(!c.catsPref) { c.catsPref={}; return; }
      const nuevo={};
      Object.keys(c.catsPref).forEach(k=>{
        if(!c.catsPref[k]) return;
        const cat = (typeof CATEGORIAS!=='undefined') && CATEGORIAS.find(x=>x.es===k || x.en===k || x.id===k);
        nuevo[cat ? cat.id : k] = true;   // las categorías propias se quedan igual
      });
      c.catsPref=nuevo;
  } },
  // v9: constelaciones «x por semana» (días y horas elegidos)
  { v:9, aplica(c){ if(!c.constSem) c.constSem={on:false, dias:[], horas:[]}; } },
  // v10: tres modos que se combinan. «Solo mis momentos» pasa a ser «patrón apagado»
  // y aparece el modo al azar, apagado.
  { v:10, aplica(c){
      if(c.patron===undefined) c.patron = !c.soloEventos;
      delete c.soloEventos;
      if(!c.azar) c.azar = azarPorDefecto();
  } },
  // v11: constelaciones «x por semana» por filas (día, hora y cuál) y separación
  // mínima elegible en el modo al azar, 13 minutos de partida.
  { v:11, aplica(c){
      c.constSem = constSemFilasDe(c.constSem);
      if(c.azar && c.azar.sep===undefined) c.azar.sep = AZ_SEP_DEF;
  } },
  // v12: «Abrir y cerrar el día» (apagado) y días libres (ninguno)
  { v:12, aplica(c){
      if(!c.dia) c.dia = diaPorDefecto();
      if(!c.libres) c.libres = libresPorDefecto();
  } },
  // v13: los momentos propios se pueden apagar (encendidos) y los días libres
  // admiten fines de semana y festivos nacionales (ninguno)
  { v:13, aplica(c){
      if(c.momentos===undefined) c.momentos = true;
      if(c.libres){ if(c.libres.finde===undefined) c.libres.finde = false; if(!Array.isArray(c.libres.fest)) c.libres.fest = []; }
  } },
  // v14: desaparece «no proponer constelaciones»; límite de avisos por hora (sin límite)
  // con sus prioridades, y el despertador con música (apagado)
  { v:14, aplica(c){
      delete c.constNo;
      if(!c.avisos) c.avisos = avisosPorDefecto();
      if(!c.despertar) c.despertar = despertarPorDefecto();
  } },
  // v15 (4.11): el despertador admite archivos de audio propios (modo 'archivos')
  { v:15, aplica(c){
      if(!c.despertar) c.despertar = despertarPorDefecto();
      if(!Array.isArray(c.despertar.arch)) c.despertar.arch = [];
      if(c.despertar.orden !== 'fijo') c.despertar.orden = 'azar';
  } },
  // v16 (4.13): recordatorio opcional de «Noche sin pantallas» (apagado)
  { v:16, aplica(c){
      if(!c.noche) c.noche = nochePorDefecto();
  } },
];
// La versión es siempre la de la última migración: antes era un número fijo y,
// al añadir la v8 sin subirlo, esa migración se repetía en cada arranque.
const CFG_VERSION = Math.max(...MIGRACIONES.map(m=>m.v));
function migrarCfg(){
  if(!cfg) return;
  const desde = cfg.v || 0;
  let cambia = false;
  MIGRACIONES.forEach(m=>{ if(m.v>desde){ m.aplica(cfg); cambia=true; } });
  // instalaciones anteriores al control de versiones: se repasan todas por si acaso
  if(!cfg.v) MIGRACIONES.forEach(m=>m.aplica(cfg));
  if(cambia || cfg.v!==CFG_VERSION){ cfg.v=CFG_VERSION; LS.set('mpt_cfg', cfg); }
}
migrarCfg();

function slotTimes(){ return slotTimesDe(cfg); }
// Horas de las propuestas de un patrón cualquiera (el guardado o el que se está
// configurando en la bienvenida).
// Los tiempos pueden superar las 24 h (25:30 = 01:30 de la madrugada): así los
// momentos de después de medianoche ordenan y clasifican correctamente.
// Nunca se llega a las 24 h justas desde la primera: esa propuesta sería la
// primera del día siguiente, y sonarían dos a la vez.
function slotTimesDe(c){
  if(!c) return [];
  const t0=(c.startH||0)*60+(c.startM||0), out=[];
  const f=Math.max(1, c.freq||1)*60, fin=t0+Math.max(0, c.span||0)*60;
  for(let t=t0; t<=fin && t<t0+1440; t+=f) out.push(t);
  return out;
}
// Resumen del patrón: cuántas propuestas salen al día y a qué hora cae la última.
function resumenPatron(c){
  const ts=slotTimesDe(c); if(!ts.length) return '';
  const ult=ts[ts.length-1], sig=ult>=1440 ? ' '+t('pt_sum_next') : '';
  return ts.length===1
    ? t('pt_sum_one').replace('{h}', fmtT(ult))
    : t('pt_sum_many').replace('{n}', ts.length).replace('{h}', fmtT(ult)+sig);
}
function resumenPatronHTML(c, id){
  return `<p class="muted" ${id?`id="${id}"`:''} style="margin:8px 0 0;text-align:center"><b>${resumenPatron(c)}</b></p>`;
}

// Pares de categorías (nombre canónico ES ↔ etiqueta EN), en orden de aparición
// Duraciones ofrecidas en "Horas de propuestas al día": múltiplos del intervalo
// elegido en "Propuesta cada", para que la última propuesta caiga siempre en hora.
// Siempre desde 0 h (una sola propuesta al día) hasta 24 h, en saltos del
// intervalo elegido: así la última propuesta cae siempre en punto.
function spanOpciones(freq){
  const f=Math.max(1, freq || (cfg && cfg.freq) || 1), out=[0];
  for(let h=f; h<=24; h+=f) out.push(h);
  return out;
}
// Ajusta el periodo activo al intervalo (se llama al cambiar "Propuesta cada")
function ajustarSpan(){ ajustarSpanDe(cfg); }
// Si al cambiar el intervalo la duración elegida deja de existir, se toma la
// opción válida más cercana. Vale para Ajustes y para la bienvenida.
function ajustarSpanDe(c){
  if(!c) return;
  const ops=spanOpciones(c.freq); if(!ops.length) return;
  if(!ops.includes(c.span)){
    c.span=ops.reduce((a,b)=>Math.abs(b-c.span)<Math.abs(a-c.span)?b:a, ops[0]);
  }
}
// Etiqueta visible de una categoría. La práctica guarda un CÓDIGO
// ('armonizacion'); aquí se traduce al idioma activo. Las categorías que crea la
// persona usuaria no están en CATEGORIAS: se muestran tal cual las escribió.
function catLabel(cod){
  const c = (typeof CATEGORIAS!=='undefined') && CATEGORIAS.find(x=>x.id===cod);
  if(!c) return cod || '';
  return getLang()==='en' ? c.en : c.es;
}
// Lista de categorías para los ajustes: las oficiales y luego las propias.
function catPairs(){
  const out = (typeof CATEGORIAS!=='undefined' ? CATEGORIAS : []).map(c=>({id:c.id, es:c.es, en:c.en}));
  const oficiales = new Set(out.map(o=>o.id));
  userLib.forEach(p=>{
    if(!p.cat || oficiales.has(p.cat)) return;
    oficiales.add(p.cat);
    out.push({id:p.cat, es:p.cat, en:p.cat, propia:true});
  });
  return out;
}
// Marca o desmarca una categoría preferida. Crea catsPref si faltara (instalaciones
// que se configuraron antes de que existiera este ajuste).
function setCatPref(cat, on){
  if(!cfg) return;
  if(!cfg.catsPref) cfg.catsPref={};
  if(on) cfg.catsPref[cat]=true; else delete cfg.catsPref[cat];
  applyCfg();
}
function catCanonOf(pid){
  const i=PRACTICES_ES.findIndex(p=>p.id===pid);
  if(i>=0) return PRACTICES_ES[i].cat;
  const u=userLib.find(p=>p.id===pid);       // práctica propia: su categoría tal cual
  return u ? u.cat : null;
}

function setTime(dh,dm){
  cfg.startH=(cfg.startH+dh+24)%24; cfg.startM=(cfg.startM+dm+60)%60;
  document.getElementById('vh').textContent=pad(cfg.startH);
  document.getElementById('vm').textContent=pad(cfg.startM);
  document.getElementById('clk').innerHTML=clockSVG(cfg.startH,cfg.startM,190);
  applyCfg(false);
}
function applyCfg(rerender=true){
  cfg.favPerDay=Math.min(cfg.favPerDay===undefined?1:cfg.favPerDay, slotTimes().length);
  LS.set('mpt_cfg',cfg);
  LS.set('mpt_plans', {});   // los días futuros se regeneran con el nuevo patrón
  dayState=null; ensureDayPlan(); scheduleNext();
  if(rerender) renderSet();
  toast(t('ts_pattern_upd'));
}
