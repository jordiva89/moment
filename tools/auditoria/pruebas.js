const entorno = require('./entorno');
const { JSDOM } = require(entorno.rutaJsdom());
const fs = require('fs');
// index.html con todos sus scripts dentro (los datos y los módulos de js/), para
// ejecutar la app entera en jsdom
let html = entorno.htmlConScripts();
const canal=[], acciones=[], programadas=[], canceladas=[];
let temporizadores=0;

function mk(cb){
  const dom = new JSDOM(html, { runScripts:'dangerously', url:'https://app.local/',
    beforeParse(w){
      const R=w.Date; let _t=0;
      class FD extends R{ constructor(...a){ a.length?super(...a):super(2026,7,29,10,0,0);} static now(){return new R(2026,7,29,10,0,0).getTime()+(_t++);} }
      w.Date=FD;
      let seed=11; w.Math.random=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
      // contar temporizadores periódicos que quedan vivos
      const si=w.setInterval;
      w.setInterval=(f,ms)=>{ temporizadores++; return si(f,ms); };
      w.localStorage.setItem('mpt_cfg', JSON.stringify({startH:8,startM:0,freq:2,span:14,favPerDay:0,catsPref:{},visDia:false}));
      w.localStorage.setItem('mpt_lang', JSON.stringify('es'));
      w.localStorage.setItem('mpt_accept', JSON.stringify({v:1,ts:1}));
      w.localStorage.setItem('mpt_stats', JSON.stringify({lastOpen:0,lastDone:0,lastSend:FD.now(),days:{}}));
      w.scrollTo=()=>{}; w.requestAnimationFrame=f=>{try{f()}catch(e){}};
      // jsdom no trae DecompressionStream ni Blob.stream (el WebView de Android sí): se toman de Node
      w.DecompressionStream=DecompressionStream;
      if(!w.Blob.prototype.stream) w.Blob.prototype.stream=function(){ const b=this;
        return new ReadableStream({async start(c){ c.enqueue(new Uint8Array(await b.arrayBuffer())); c.close(); }}); };
      w.confirm=()=>true; w.fetch=()=>Promise.reject();
      w.Notification=function(){}; w.Notification.permission='granted';
      w.Capacitor={ isNativePlatform:()=>true, Plugins:{
        Ajustes:{ renombrarCanal:o=>{canal.push(o);return Promise.resolve();}, abrirPantalla:()=>Promise.resolve(),
                  compartirArchivo:()=>Promise.resolve(), guardarDescarga:()=>Promise.resolve(),
                  listarArchivosMoment:()=>Promise.resolve({archivos:[
                    {nombre:'copia-moment-2026-09-04.json', tamano:900, fecha:1,
                     base64:Buffer.from(JSON.stringify({app:'moment',data:{}})).toString('base64')},
                    {nombre:'moment-ar.json', tamano:800, fecha:2,
                     base64:Buffer.from(JSON.stringify({codigo:'ar',esquema:1,interfaz:{},practicas:{}})).toString('base64')},
                    {nombre:'foto-vacaciones.json', tamano:50, fecha:3,
                     base64:Buffer.from('no soy de moment').toString('base64')}]}),
                  infoDispositivo:()=>Promise.resolve({fabricante:'realme',modelo:'RMX3521',dispositivo:'RE54C4',
                    android:'14',sdk:34,pantalla:'1080x2400',densidad:2.75,canalAlarma:'importancia 4',
                    bateriaExenta:false,nomolestar:1}) },
        LocalNotifications:{ checkPermissions:()=>Promise.resolve({display:'granted'}), requestPermissions:()=>Promise.resolve({display:'granted'}),
          schedule:o=>{ programadas.push(o); return Promise.resolve(); },
          cancel:o=>{ canceladas.push(o); return Promise.resolve(); },
          getPending:()=>Promise.resolve({notifications:[]}), addListener:()=>Promise.resolve(),
          removeAllListeners:()=>Promise.resolve(), createChannel:()=>Promise.resolve(),
          listChannels:()=>Promise.resolve({channels:[]}), deleteChannel:()=>Promise.resolve(),
          registerActionTypes:o=>{acciones.push(o);return Promise.resolve();} },
        App:{ addListener:()=>Promise.resolve({remove(){}}), removeAllListeners:()=>Promise.resolve() } } };
      w.navigator.serviceWorker={register:()=>Promise.resolve({update(){}}),addEventListener:()=>{},getRegistration:()=>Promise.resolve(null)};
    }});
  setTimeout(()=>cb(dom.window, dom.window.document), 3000);
}
const res=[]; const ok=(n,c)=>res.push((c?'OK ':'MAL ')+n);

mk(async (w,d)=>{
 try{
  // ---------- consumo de batería ----------
  ok('sin intervalo periódico en nativo', temporizadores===0);
  ok('vigilancia por medianoche, no por sondeo', typeof w.armMedianoche==='function' && /armMedianoche\(\);\s*\n\s*return;/.test(html));
  ok('mpt_lastActive eliminado', !/mpt_lastActive/.test(html));
  ok('stopWatch limpia los tres temporizadores', /clearTimeout\(diaTimer\)/.test(html) && /clearTimeout\(notifTimer\)/.test(html));
  ok('reprogramación agrupada', /reschedTimer=setTimeout/.test(html));
  // varias acciones seguidas → una sola reprogramación
  w.eval('ensureDayPlan(); notifOn=true; nativePerm="granted";');
  programadas.length=0;
  w.scheduleNext(); w.scheduleNext(); w.scheduleNext();
  await new Promise(r=>setTimeout(r,150));
  ok('3 llamadas seguidas no reprograman 3 veces', programadas.length===0);
  await new Promise(r=>setTimeout(r,1200));
  ok('tras la pausa, reprograma una sola vez', programadas.length===1, programadas.length);
  // ---------- redes sociales ----------
  w.gotoTab('fav');
  const fav=d.getElementById('main').innerHTML;
  ok('TikTok presente', fav.includes('https://www.tiktok.com/@elnovenocamino'));
  ok('TikTok justo después de YouTube', fav.indexOf('youtube.com/@elnovenocamino') < fav.indexOf('tiktok.com/@elnovenocamino') &&
     fav.indexOf('tiktok.com/@elnovenocamino') < fav.indexOf('whatsapp.com/channel'));
  ok('los 5 canales', ['youtube.com/@elnovenocamino','tiktok.com/@elnovenocamino','whatsapp.com/channel','t.me/elnovenocamino','jordibeold.com'].every(u=>fav.includes(u)));
  w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
  const st=d.getElementById('main').innerHTML;
  ok('TikTok también en Ajustes', st.includes('tiktok.com/@elnovenocamino'));
  ok('mismo orden en Ajustes', st.indexOf('youtube.com/@elnovenocamino') < st.indexOf('tiktok.com/@elnovenocamino'));
  // ---------- regresiones ----------
  ok('226 prácticas', w.eval('PRACTICES_ES.length===226 && PRACTICES_EN.length===226'));
  ok('ids alineados ES/EN', w.eval('PRACTICES_ES.every((p,i)=>p.id===PRACTICES_EN[i].id)'));
  ok('sin vocabulario sanitario', w.eval('PRACTICES_ES.filter(p=>/chakra|sanaci|terapia|síntoma/i.test(p.title+p.text)).length')===0);
  ok('secAjustes: 5 secciones', ['notif','patron','share','stats','cuenta'].every(x=>st.includes('data-card="'+x+'"')));
  ok('plan del día se construye', w.eval('dayState.plan.length')>0);
  ok('mañana también', w.eval('getPlanFor(nextDateStr()).length')>0);
  ok('reloj táctil', typeof w.caraReloj==='function' && w.caraReloj('h',9,250,'x').includes('>13<'));
  ok('canal sincronizado con el idioma', canal.length>0);
  w.setLang('en'); ok('canal en inglés', canal[canal.length-1].nombre==='Moment (alarm)'); w.setLang('es');
  ok('acción Hecha en la notificación', JSON.stringify(acciones).includes('"id":"done"'));
  ok('categorías preferidas', typeof w.setCatPref==='function' && w.eval('catPairs().length')>=8);
  ok('el patrón se puede apagar (antes «solo mis momentos»)', /if\(patronActivo\(\) && !libre\)\{/.test(html) && typeof w.patronActivo==='function');
  ok('momentos propios repetibles', JSON.stringify(w.eval('eventTimes({time:1320, dmode:"int", dcount:3, dgap:4})'))==='[1320,1560,1800]');
  ok('franjasConstelacion única', typeof w.franjasConstelacion==='function');
  ok('aceptación de responsabilidad', typeof w.aceptado==='function' && d.body.innerHTML.length>0);
  w.gotoTab('home'); ok('Agenda renderiza', d.getElementById('main').innerHTML.length>500);
  w.gotoTab('lib'); ok('Biblioteca renderiza', d.getElementById('main').innerHTML.length>500);
  // ---------- escapado de contenido de usuario ----------
  w.eval('userLib=[{id:"uX", cat:"<b>Cat</b>", title:"<img src=x onerror=1>Título \\"raro\\"", text:"texto"}]; LS.set("mpt_userlib",userLib); _allCache=null; _byIdCache=null;');
  w.gotoTab('lib');
  const hl=d.getElementById('main').innerHTML;
  // lo que importa no es el texto serializado, sino que NO se cree ningún elemento
  ok('el título del usuario no inyecta HTML', d.querySelectorAll('#main img').length===0 && hl.includes('&lt;img'));
  ok('la categoría del usuario no inyecta HTML', d.querySelectorAll('#main .catpill b, #main h4 b').length===0);
  ok('el texto se muestra escapado', hl.includes('&lt;b&gt;Cat&lt;/b&gt;'));
  ok('esc() neutraliza comillas y >', w.esc('a"b<c>d')==='a&quot;b&lt;c&gt;d');
  w.eval('userLib=[]; LS.set("mpt_userlib",[]); _allCache=null; _byIdCache=null;');
  // ---------- textos traducidos ----------
  ok('correo de compartir traducido', w.eval("I18N.en.sh_mail_hi")==='Hi Jordi,' && w.eval("I18N.es.sh_mail_hi")==='Hola Jordi,');
  ok('buscador y ayuda con clave i18n', w.eval("I18N.en.lib_clear")==='Clear search' && !/getLang\(\)==='en'\?'Clear search'/.test(html));
  ok('sin claves i18n huérfanas', (function(){
    const kES=[...html.matchAll(/\n    (\w+):/g)].map(m=>m[1]);
    return kES.filter(k=>k==='lib_box_paused').length===0;
  })());
  // ---------- canal de alarma en el idioma de la app ----------
  canal.length=0;
  w.setLang('en'); await new Promise(r=>setTimeout(r,50));
  ok('canal en inglés al cambiar idioma', canal.length>0 && canal[canal.length-1].nombre==='Moment (alarm)'
     && /silent/.test(canal[canal.length-1].descripcion));
  w.setLang('es'); await new Promise(r=>setTimeout(r,50));
  ok('canal en español al volver', canal[canal.length-1].nombre==='Moment (alarma)');
  ok('sincronizarCanal reintenta si el plugin no está', /setTimeout\(\(\)=>sincronizarCanal\(n\+1\)/.test(html));
  ok('se renombra al confirmar que el canal existe', /if\(alarmChannelOk\) sincronizarCanal\(\)/.test(html));
  ok('el canal estándar también se traduce', /createChannel\(\{id:'momento', name:t\('canal_std_nombre'\)/.test(html));
  // ---------- etiquetas del formato en correos ----------
  ok('etiquetas de formato traducidas', w.eval("I18N.en.fmt_title")==='Title: ' && w.eval("I18N.en.fmt_cat")==='Category: ');
  ok('sin etiquetas fijas en los correos', !/'Título: '\+p\.title|'Título: '\+titulo/.test(html));
  ok('plantilla bilingüe', /PLANTILLA_LINEAS_EN/.test(html) && /function PLANTILLA_LINEAS\(\)/.test(html));
  ok('los ejemplos se detectan en ambos idiomas', /PLANTILLA_LINEAS_ES\.join[\s\S]{0,120}PLANTILLA_LINEAS_EN\.join/.test(html));
  ok('el lector acepta claves en inglés', (function(){
    const r=w.parseFriendlyPracticas('Title: My practice\nCategory: Calm\nText: Breathe slowly.\nLink: https://x.test');
    return r.length===1 && r[0].title==='My practice' && r[0].cat==='Calm' && r[0].link==='https://x.test';
  })());
  ok('y en español', (function(){
    const r=w.parseFriendlyPracticas('Título: Mi práctica\nCategoría: Calma\nTexto: Respira despacio.');
    return r.length===1 && r[0].cat==='Calma';
  })());
  // ---------- datos técnicos en el correo de sugerencias ----------
  const blq=await w.bloqueDiagnostico();
  ok('bloque con encabezado visible', blq.includes(w.eval("t('dv_title')")));
  ok('modelo real por la vía nativa', blq.includes('realme RMX3521') && blq.includes('RE54C4'));
  ok('versión de Android y API', blq.includes('Android 14') && blq.includes('API 34'));
  ok('pantalla, app y patrón', blq.includes('1080x2400') && blq.includes('v'+w.eval('APP_VERSION')) && blq.includes('08:00'));
  ok('estado del canal y la batería', blq.includes('importancia 4') && blq.includes(w.eval("t('dv_batt_saving')")));
  ok('aviso de que puede borrarlo', blq.includes(w.eval("t('dv_note')")));
  ok('sin datos personales', !/mpt_|localStorage|jordibeold|[\w.]+@[\w.]+|IMEI|serial/i.test(blq));
  w.setLang('en');
  const blqEN=await w.bloqueDiagnostico();
  ok('bloque traducido al inglés', blqEN.includes('Technical details') && blqEN.includes('Phone:') && blqEN.includes('System:'));
  ok('sin etiquetas en español en el bloque inglés', !/Móvil|Sistema:|Pantalla|Batería|Patrón/.test(blqEN));
  w.setLang('es');
  ok('enviarFeedback existe y es la que usa el botón', typeof w.enviarFeedback==='function' && /onclick="enviarFeedback\(\)"/.test(html));
  ok('respaldo si no hay vía nativa', /navigator.userAgent/.test(html) && /Android\[\^;\]\*;/.test(html.replace(/\\/g,'')) || /userAgent/.test(html));
  // ---------- v3.56: consumo y texto legal ----------
  ok('el APK no se descarga entero para comprobarlo', /method:'HEAD'/.test(html) && !/const b=await r\.blob\(\); apkAssetOk/.test(html));
  ok('la comprobación del APK no va en el arranque', !/^\s*if\(IS_NATIVE\) checkApkAsset\(\);/m.test(html));
  ok('respaldo con Range si no hay HEAD', /Range:'bytes=0-0'/.test(html));
  ok('pulso web a 60 s', /setInterval\(tick, 60000\)/.test(html));
  ok('aviso legal: datos técnicos en el correo', w.eval("ACEPT_ES.s5").includes('datos técnicos de tu móvil') &&
     w.eval("ACEPT_ES.s5").includes('puedes borrarlos antes de enviarlo'));
  ok('aviso legal en inglés', w.eval("ACEPT_EN.s5").includes('technical details of your phone') &&
     w.eval("ACEPT_EN.s5").includes('delete them before sending'));
  ok('el aviso legal se ve en pantalla', (function(){ w.renderAceptacion('ob');
     return d.getElementById('main').innerHTML.includes('datos técnicos de tu móvil'); })());
  // ============ auditoría: puntos 1-5 y separación de archivos ============
  ok('sin eval()', !/\beval\(/.test(html));
  ok('migraciones con versión de esquema', w.eval('typeof CFG_VERSION')==='number' && w.eval('MIGRACIONES.length')>=6);
  ok('cfg queda migrada', w.eval('cfg.v')===w.eval('CFG_VERSION'));
  ok('registro de incidencias disponible', typeof w.anota==='function' && typeof w.logTexto==='function');
  ok('el registro anota y se limita', (function(){
    for(let i=0;i<60;i++) w.anota('prueba'+i, new Error('fallo '+i));
    const n=JSON.parse(w.localStorage.getItem('mpt_log')||'[]').length;
    return n>0 && n<=40;
  })());
  ok('no repite la misma incidencia', (function(){
    w.localStorage.removeItem('mpt_log'); w.eval('_log=[]');
    for(let i=0;i<5;i++) w.anota('igual', new Error('mismo'));
    const l=JSON.parse(w.localStorage.getItem('mpt_log'));
    return l.length===1 && l[0].n===5;
  })());
  ok('el registro viaja en el diagnóstico', (await w.bloqueDiagnostico()).includes(w.eval("t('lg_label')")));
  ok('se ve en Ajustes', (function(){ w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
     return d.getElementById('main').innerHTML.includes(w.eval("t('lg_label')")); })());
  w.eval('_log=[]'); w.localStorage.removeItem('mpt_log');
  // botones accesibles
  ok('botones de texto en vez de spans', (html.match(/class="tbtn/g)||[]).length>=15);
  ok('sin spans pulsables', !/<span[^>]*onclick/.test(html));
  ok('cabeceras con rol de botón y teclado', /role="button" tabindex="0"[^>]*onkeydown/.test(html));
  ok('estilo .tbtn con foco visible', /\.tbtn:focus-visible/.test(html));
  // rendimiento de la biblioteca
  ok('una sola asignación de html', !/el\.innerHTML = renderPropiasBox\(\) \+ el\.innerHTML/.test(html));
  ok('plegar una tarjeta no rehace la lista', typeof w.toggleFicha==='function' && /ITEM_RENDER/.test(html));
  ok('toggleFicha cambia solo su tarjeta', (function(){
    w.gotoTab('lib'); w.eval('expandedLib=new Set()'); w.eval('renderLibList()');
    const id=w.eval('libVisibles().filter(p=>!p.id.startsWith("u"))[0].id');
    const antes=d.querySelectorAll('.ditem').length;
    w.eval(`toggleFicha(expandedLib,'${id}',renderLibList,'expandedLib')`);
    return w.eval(`expandedLib.has('${id}')`)===true && d.querySelectorAll('.ditem').length===antes;
  })());
  // las favoritas, cuando las hay, son la primera caja de la biblioteca
  ok('biblioteca: favoritas primero; sin favoritas no hay caja', (function(){
    const antesFavs=w.eval('JSON.stringify(favs)');
    w.gotoTab('lib');
    w.eval('favs=[]'); w.eval('renderLibList()');
    const sin=d.getElementById('liblist').innerHTML;
    const sinCaja=!sin.includes(w.t('lib_box_fav')) && sin.includes(w.t('lib_box_practices'));
    w.eval("favs=['p002']"); w.eval('renderLibList()');
    const con=d.getElementById('liblist').innerHTML;
    const iFav=con.indexOf(w.t('lib_box_fav')), iBib=con.indexOf(w.t('lib_box_practices'));
    w.eval('favs='+antesFavs); w.eval('renderLibList()');
    return sinCaja && iFav>=0 && iBib>=0 && iFav<iBib;
  })());
  // Pestaña Cuerpo (3.99): zonas, enlaces, plan y saneado
  ok('físico: el saneado solo deja zonas conocidas, sistemas y un horario válido (de 1 a 7 días)', (function(){
    const o=w.sanearCuerpo({sel:['pecho','inventada','pecho','<img>'], usa:{mw:false,db:false}, prog:'nada', hor:{dias:[9,9,1,3,5,6,0],h:-3,misma:'x'}, agenda:'sí'});
    const u=w.sanearCuerpo({hor:{dias:[2]}});
    return JSON.stringify(o.sel)==='["pecho"]' && o.usa.mw===true && o.usa.db===false && o.prog==='primer-program'
      && o.hor.dias.join()==='1,3,5,6,0' && o.hor.h===1080 && o.hor.misma===true && o.agenda===false
      && u.hor.dias.join()==='2' && w.sanearCuerpo({hor:{dias:[]}}).hor.dias.join()==='1,3,5';
  })());
  ok('físico: los guardados de la 4.14 y de la 4.15 se convierten al horario único', (function(){
    const z=w.sanearCuerpo({sel:['pecho'],modo:'zonas',dias:2,ses:[{wd:1,h:1080},{wd:4,h:1110}],prog:'total-body',pwd:[2,4],ph:600});
    const p=w.sanearCuerpo({modo:'prog',prog:'total-body',pwd:[2,4],ph:600});
    const v15=w.sanearCuerpo({usa:{mw:true,db:true},mw:{dias:[1,4],misma:false,h:1080,horas:{1:1080,4:1110}},db:{prog:'foundation-program',dias:[2,3,5],misma:true,h:420}});
    return z.usa.mw && !z.usa.db && z.hor.dias.join()==='1,4' && z.hor.misma===false && z.hor.horas[4]===1110 && z.hor.horas[1]===1080
      && !p.usa.mw && p.usa.db && p.prog==='total-body' && p.hor.dias.join()==='2,4' && p.hor.h===600 && p.hor.misma===true
      && v15.usa.mw && v15.usa.db && v15.prog==='foundation-program' && v15.hor.dias.join()==='1,4' && v15.hor.horas[4]===1110;
  })());
  ok('físico: el plan pone cada zona dos días distintos', [2,3,4].every(d=>{
    const ids=w.eval('CUERPO_IDS'), plan=w.planCuerpo(ids, d);
    return plan.length===d && ids.every(id=>plan.filter(dia=>dia.includes(id)).length===2);
  }) && w.planCuerpo(['pecho'],3).flat().length===3);
  ok('físico: con cualquier número de días (1 a 7) ningún día queda sin zonas y cada zona sale al menos una vez', [1,2,3,4,5,6,7].every(n=>
    [['pecho'],['pecho','gluteos'],['pecho','gluteos','abdominales']].every(z=>{ const pl=w.planCuerpo(z,n); return pl.length===n && pl.every(d=>d.length>0) && z.every(id=>pl.some(d=>d.includes(id))); })));
  ok('físico: la pestaña enlaza ejercicios, movilidad y DAREBEE, con el aviso y sin la OMS', (function(){
    const antes=w.eval('JSON.stringify(cuerpo)');
    w.eval("cuerpo=sanearCuerpo({sel:['pecho','gemelos']})"); w.gotoTab('body'); w.matAbrir('cuerpo');
    const h=d.getElementById('main').innerHTML;
    const r=h.includes('musclewiki.com/es-es/exercises/chest/bodyweight"') && h.includes('/exercises/chest/stretches')
      && h.includes('darebee.com/collections/calves-workouts.html') && h.includes(w.t('legal_cuerpo')) && h.includes(w.t('cz_pecho_w'))
      && !/OMS|WHO/.test(h) && !h.includes('model=') && d.querySelectorAll('.czona').length>=18 && !!d.querySelector('nav [data-tab="body"]')
      && d.querySelectorAll('.czdia').length===3;
    w.czToggle('pecho');
    const r2=!w.eval('cuerpo.sel').includes('pecho') && JSON.parse(w.localStorage.getItem('mpt_cuerpo')).sel.join()==='gemelos';
    w.eval('cuerpo=sanearCuerpo('+antes+')'); w.gotoTab('home'); return r && r2;
  })());
  ok('físico: el plan se añade a la agenda y no entra en el patrón ni en el azar', (function(){
    const antes=w.eval('JSON.stringify(cuerpo)');
    w.eval("cuerpo=sanearCuerpo({sel:['pecho','gluteos','abdominales'],usa:{mw:true,db:false},hor:{dias:[1,4],misma:false,h:1080,horas:{1:1080,4:1110}}})");
    w.czAgenda(true);
    const ps=w.eval('userLib.filter(p=>p.fis)'), evs=w.eval('userEvents.filter(e=>e.fis)');
    const r1=ps.length===2 && evs.length===2 && evs.some(e=>e.wd.join()==='4' && e.time===1110 && e.rep==='wdays')
      && JSON.parse(w.localStorage.getItem('mpt_userlib')).filter(p=>p.fis).length===2;
    const pool=w.eval("(function(){ const ids=[]; for(let i=0;i<40;i++){ const x=pickRandom([]); if(x) ids.push(x); } return ids; })()");
    const r2=!pool.some(id=>ps.some(p=>p.id===id));
    w.czUsa('db'); w.czUsa('mw'); w.czProg('total-body');
    const ps2=w.eval('userLib.filter(p=>p.fis)'), ev2=w.eval('userEvents.filter(e=>e.fis)');
    const r3=ps2.length===2 && ps2.every(p=>p.link.includes('programs/total-body.html') && /Total Body/.test(p.text) && !/Zonas de hoy/.test(p.text)) && ev2.length===2;
    w.czAgenda(false);
    const r4=!w.eval('userLib.some(p=>p.fis)') && !w.eval('userEvents.some(e=>e.fis)');
    w.eval('cuerpo=sanearCuerpo('+antes+'); guardarCuerpo()'); w.gotoTab('home');
    return r1 && r2 && r3 && r4;
  })());
  ok('físico: la copia de seguridad conserva las zonas, saneadas', (function(){
    const c=w.sanearCopia({mpt_cuerpo:JSON.stringify({sel:['lumbares','x'],dias:4,modelo:'f'})});
    return c && c.mpt_cuerpo.sel.join()==='lumbares' && c.mpt_cuerpo.hor.dias.join()==='1,2,4,5';
  })());
  // Citas del Noveno Camino: atribuciones revisadas (3.98) y mismas entradas en ES y EN
  ok('citas: ES y EN con las mismas entradas y frases', (function(){
    const es=w.eval('NOVENO_QS_ES'), en=w.eval('NOVENO_QS_EN');
    return es.length===en.length && es.every((e,i)=>e.qs.length===en[i].qs.length);
  })());
  ok('citas: atribuciones corregidas', (function(){
    const es=w.eval('NOVENO_QS_ES'), de=n=>(es.find(e=>e.a===n)||{qs:[]}).qs.join(' ');
    return !es.some(e=>e.a==='Viktor Frankl' || e.a==='Henry David Thoreau')
      && de('A. J. Muste').includes('la paz es el camino') && !de('Buda').includes('la paz es el camino')
      && de('Friedrich Nietzsche').includes('porqué') && de('P. J. O’Rourke').includes('único derecho')
      && de('Corán').includes('pueblos y tribus') && !de('Mahoma').includes('pueblos y tribus')
      && de('Carl Jung').includes('le llamarás destino') && de('Rumi').includes('gota')
      && de('Ibn Arabi').includes('conoce a su Señor') && de('David Hume').includes('belleza');
  })());
  // 4.02: como en la infografía «El Noveno Camino» (hojas 22-24): 42 entradas, 52 frases,
  // y la reserva de cada atribución dudosa en su descriptor
  ok('citas: 42 entradas y 52 frases, con las reservas de la infografía', (function(){
    const es=w.eval('NOVENO_QS_ES'), c=n=>(es.find(e=>e.a===n)||{}).c||'';
    return es.length===42 && es.reduce((x,e)=>x+e.qs.length,0)===52
      && !es.some(e=>e.a==='Tradición sufí' || /^Hadiz/.test(e.a))
      && c('Carl Jung').includes('paráfrasis en circulación') && c('Rumi').includes('Las dos frases no se han localizado')
      && c('Ibn Arabi').includes('hadiz de cadena discutida') && c('Albert Einstein').includes('Eric Gutkind')
      && c('Werner Heisenberg').includes('Wernher von Braun') && !es.some(e=>(e.c||'').includes('hoja 14'));
  })());
  // separación de archivos
  ok('i18n.js y contenido.js existen', (function(){
    const p=require('path').join(__dirname,'..','..','www');
    return fs.existsSync(p+'/i18n.js') && fs.existsSync(p+'/contenido.js') && fs.existsSync(p+'/estilos.css');
  })());
  ok('el service worker los cachea', (function(){
    const sw=fs.readFileSync(require('path').join(__dirname,'..','..','www','sw.js'),'utf8');
    return ['i18n.js','contenido.js','estilos.css','practices.js'].every(f=>sw.includes(f));
  })());
  ok('index.html los carga antes del código', (function(){
    const h=fs.readFileSync(require('path').join(__dirname,'..','..','www','index.html'),'utf8');
    return h.indexOf('i18n.js') < h.indexOf('practices.js') && h.includes('estilos.css');
  })());
  // Tono de recomendación: la interfaz propone, no ordena. Fuera quedan los textos legales
  // y las instrucciones escritas para una IA, que no se dirigen a quien usa la app.
  { const fuera=/^(legal_|tr_prompt|cp_prompt)/, orden=/(^|[.:;!?>] |\n|[.:] ?<b>|· |→ )(Abre|Pulsa|Toca|Elige|Descarga|Escribe|Activa|Prueba|Revisa|Selecciona|Añade|Pega|Vuelve|Entra|Marca|Pon|Ponle|Sube|Súbelo|Súbelas|Copia (estas?|el|la|los) |Usa|Comprueba|Mantén|Recuerda|Ten en cuenta|Sigue el|Permite la|Borra|Busca|Contesta|Describe|Actualiza)\b/;
    const malos=Object.entries(w.eval('I18N.es')).filter(([k,v])=>typeof v==='string' && !fuera.test(k) && orden.test(v)).map(([k])=>k);
    ok('textos de la interfaz sin imperativos'+(malos.length?': '+malos.join(', '):''), malos.length===0); }
  ok('invitación: ofrece la web y su calendario, sin imperativos', w.shareMsg().includes(w.eval('WEB_APP_URL')) && w.shareMsg().includes('añadirlo al calendario') && !/\b(Abre|ábrelo|permite la|configura|acepta|sube|pídele)\b/.test(w.shareMsg()));
  ok('Ajustes › Compartir app: la frase de compartir la lee quien comparte', w.t('sr_intro').includes('Compartir es servir'));
  ok('el mensaje de invitación usa el nombre nuevo', w.shareMsg().includes('moment.apk') && !w.shareMsg().includes('momento-para-ti.apk'));
  // ---- preparación multiidioma ----
  ok('la fuente del sistema va primero', (function(){
    const css=fs.readFileSync(require('path').join(__dirname,'..','..','www','estilos.css'),'utf8');
    return /font-family:system-ui/.test(css) && !/font-family:'Segoe UI'/.test(css);
  })());
  ok('reglas para alfabetos no latinos', (function(){
    const css=fs.readFileSync(require('path').join(__dirname,'..','..','www','estilos.css'),'utf8');
    return css.includes(':lang(ar)') && css.includes('[dir="rtl"]');
  })());
  ok('el documento declara idioma y sentido', (function(){
    w.setLang('en');
    const a = d.documentElement.lang==='en' && d.documentElement.dir==='ltr';
    w.setLang('es');
    return a && d.documentElement.lang==='es';
  })());
  ok('el sentido se invierte en idiomas RTL', (function(){
    w.eval("LANG='ar'"); w.aplicarIdiomaDocumento();
    const r = d.documentElement.dir==='rtl';
    w.eval("LANG='es'"); w.aplicarIdiomaDocumento();
    return r && d.documentElement.dir==='ltr';
  })());
  // ---- categorías como códigos ----
  ok('las prácticas guardan un código', w.eval('PRACTICES_ES.every(p=>/^[a-z]+$/.test(p.cat))'));
  ok('mismo código en ambos idiomas', w.eval('PRACTICES_ES.every((p,i)=>p.cat===PRACTICES_EN[i].cat)'));
  ok('CATEGORIAS con 10 entradas traducidas', w.eval('CATEGORIAS.length')===10 && w.eval("CATEGORIAS.every(c=>c.id&&c.es&&c.en)"));
  ok('catLabel traduce', w.eval("catLabel('armonizacion')")==='Armonización' && (function(){
     w.setLang('en'); const r=w.eval("catLabel('armonizacion')")==='Harmonization'; w.setLang('es'); return r; })());
  ok('la etiqueta se ve traducida en pantalla', (function(){
     w.gotoTab('lib'); return d.getElementById('main').innerHTML.includes('Constelaciones'); })());
  ok('migración v7 traduce las preferencias guardadas', (function(){
     w.eval("cfg.catsPref={'Armonización':true,'Values':true}; cfg.v=6; migrarCfg();");
     const r = w.eval("cfg.catsPref['armonizacion']===true && cfg.catsPref['valores']===true");
     w.eval("cfg.catsPref={}; LS.set('mpt_cfg',cfg);"); return r; })());
  // ---- biblioteca reestructurada: textos por identificador ----
  ok('estructura separada de los textos', w.eval('typeof PRACTICAS')==='object' && w.eval('typeof TEXTOS')==='object');
  ok('la correspondencia es por id, no por posición', w.eval('Object.keys(TEXTOS.es).length')===w.eval('PRACTICAS.length'));
  ok('las categorías son códigos', w.eval('PRACTICAS.every(p=>CATEGORIAS.some(c=>c.id===p.cat))'));
  ok('cada categoría tiene etiqueta en los dos idiomas', w.eval('CATEGORIAS.every(c=>c.es&&c.en)'));
  ok('las listas derivadas conservan la forma', w.eval('PRACTICES_ES.every(p=>p.id&&p.cat&&p.title&&p.text)'));
  ok('etiqueta traducida disponible', w.eval("PRACTICES_ES[0].catLabel!==PRACTICES_EN[0].catLabel || PRACTICAS.length===0"));
  ok('añadir un idioma no exige reordenar', w.eval('IDIOMAS_BIBLIOTECA.join(",")')==='es,en');
  ok('traducción incompleta se rellena con el respaldo', (function(){
    const r = w.eval("(function(){ const falso={p001:{t:'Solo una', x:'texto'}}; TEXTOS.xx=falso; const l=construirPracticas('xx','es'); delete TEXTOS.xx; return [l.length, l[0].title, l[1].title]; })()");
    return r[0]===w.eval('PRACTICAS.length') && r[1]==='Solo una' && r[2]===w.eval('TEXTOS.es[PRACTICAS[1].id].t');
  })());
  // ---- idioma de respaldo de la biblioteca ----
  ok('ajuste de idioma de respaldo', typeof w.langRespaldo==='function' && ['es','en'].includes(w.langRespaldo()));
  ok('migración lo deja en español', w.eval('cfg.langBiblio')==='es' && w.eval('CFG_VERSION')>=7);
  ok('se puede cambiar a inglés', (function(){ w.elegirRespaldo('en'); const r=w.langRespaldo()==='en'; w.elegirRespaldo('es'); return r; })());
  ok('Ajustes: al elegir el idioma de la biblioteca, el botón cambia de estado', (function(){ w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
     const b=l=>d.querySelector('[onclick="elegirRespaldo(\''+l+'\')"]'), sel=l=>b(l).classList.contains('sel');
     b('en').click(); const a=sel('en')&&!sel('es'); b('es').click(); return a && sel('es') && !sel('en'); })());
  ok('el ajuste aparece en Ajustes', (function(){ w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
     return d.getElementById('main').innerHTML.includes(w.eval("t('lb_label')")); })());
  ok('detecta traducción incompleta', w.eval("(function(){ TEXTOS.xx={}; TEXTOS.xx[PRACTICAS[0].id]={t:'a',x:'b'}; const r=traduccionCompleta('xx'); delete TEXTOS.xx; return r; })()")===false && w.traduccionCompleta('es')===true);
  ok('un idioma incompleto se rellena al vuelo', w.eval("(function(){ TEXTOS.xx={}; TEXTOS.xx[PRACTICAS[0].id]={t:'Uno',x:'y'}; LANG='xx'; refreshPracticesLang(); const a=PRACTICES.length, b=PRACTICES[1].title; LANG='es'; refreshPracticesLang(); delete TEXTOS.xx; return a===PRACTICAS.length && b===TEXTOS.es[PRACTICAS[1].id].t; })()")===true);
  ok('la pregunta solo sale una vez', /langBiblioPreg/.test(html));
  ok('créditos de traducción', typeof w.creditoIdioma==='function' && w.creditoIdioma('es')==='Jordi Beold');
  ok('se ven en Ajustes', (function(){ w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
     return d.getElementById('main').innerHTML.includes('Jordi Beold'); })());
  // ---- importación manual de idiomas y reconocimiento de archivos ----
  ok('reconoce una copia de seguridad', w.tipoDeArchivo(JSON.stringify({app:'moment',data:{}}),'x.json')==='copia');
  ok('reconoce un idioma', w.tipoDeArchivo(JSON.stringify({codigo:'ar',interfaz:{},practicas:{}}),'ar.json')==='idioma');
  ok('reconoce prácticas en texto', w.tipoDeArchivo('Título: X\nTexto: Y','p.txt')==='practicas');
  ok('rechaza lo desconocido', w.tipoDeArchivo('hola qué tal','x.txt')==='desconocido');
  ok('valida el esquema del idioma', w.revisarIdioma({codigo:'ar',esquema:9,interfaz:{},practicas:{}}).length>0);
  ok('rechaza HTML en un idioma', w.revisarIdioma({codigo:'ar',esquema:1,interfaz:{a:'<img src=x>'},practicas:{}}).length>0);
  ok('no deja sobrescribir es/en', w.revisarIdioma({codigo:'es',esquema:1,interfaz:{},practicas:{}}).length>0);
  ok('acepta un idioma correcto', w.revisarIdioma({codigo:'ar',esquema:1,interfaz:{tab_program:'x'},practicas:{}}).length===0);
  ok('un idioma importado se activa', (function(){
    const d={codigo:'ar',nombre:'العربية',esquema:1,autor:'Prueba',licencia:'AGPL-3.0',
             interfaz:{tab_program:'جدول'},categorias:{},practicas:{}};
    d.practicas[w.eval('PRACTICAS[0].id')]={t:'ممارسة',x:'نص'};
    w.activarIdioma(d);
    w.eval("LANG='ar'"); w.refreshPracticesLang();
    const a = w.eval("t('tab_program')")==='جدول';
    const b = w.eval('PRACTICES[0].title')==='ممارسة';
    const c = w.eval('PRACTICES.length')===w.eval('PRACTICAS.length');
    const relleno = w.eval('PRACTICES[1].title')===w.eval('TEXTOS.es[PRACTICAS[1].id].t');
    w.eval("LANG='es'"); w.refreshPracticesLang();
    return a && b && c && relleno;
  })());
  ok('al guardarlo aparece en la lista', (function(){
    w.eval("idiomasPropios['ar']={codigo:'ar',nombre:'العربية'}");
    const r = w.idiomasDisponibles().includes('ar') && w.nombreIdioma('ar')==='العربية';
    w.eval("delete idiomasPropios['ar']");
    return r;
  })());
  // ---- detección de archivos en el móvil ----
  ok('busca archivos de Moment', typeof w.buscarArchivosMoment==='function');
  const det = await w.buscarArchivosMoment();
  ok('encuentra copia e idioma, descarta el resto', det.length===2 &&
     det.some(a=>a.tipo==='copia') && det.some(a=>a.tipo==='idioma') &&
     !det.some(a=>/vacaciones/.test(a.nombre)));
  ok('los clasifica por tipo', det.every(a=>['copia','idioma','practicas'].includes(a.tipo)));
  // ---- todo lo exportable sigue el idioma activo ----
  ok('plantilla Word bilingüe', (function(){
    w.setLang('es'); const a=w.eval('PLANTILLA_LINEAS()[0]');
    w.setLang('en'); const b=w.eval('PLANTILLA_LINEAS()[0]');
    w.setLang('es');
    return a!==b && a.includes('Moment') && b.includes('Moment');
  })());
  ok('nombre del archivo de plantilla traducido', w.eval("I18N.es.tpl_filename")!==w.eval("I18N.en.tpl_filename"));
  ok('nombre de la copia traducido', w.eval("I18N.es.bk_fileprefix")!==w.eval("I18N.en.bk_fileprefix"));
  ok('sin el nombre antiguo en la plantilla', !/Moment for you|Momento para ti/.test(w.eval('PLANTILLA_LINEAS_EN.join(" ")')));
  ok('correo de métricas y sugerencias traducidos', w.eval("I18N.es.mx_subject")!==w.eval("I18N.en.mx_subject") && w.eval("I18N.es.st_feedback_subj")!==w.eval("I18N.en.st_feedback_subj"));
  ok('etiquetas del formato traducidas', w.eval("I18N.en.fmt_title")==='Title: ');
  // ---- prefijos de plantilla en cualquier idioma ----
  ok('sigue leyendo español', w.parseFriendlyPracticas('Título: A\nCategoría: B\nTexto: C').length===1);
  ok('sigue leyendo inglés', (function(){ const r=w.parseFriendlyPracticas('Title: A\nCategory: B\nText: C'); return r.length===1 && r[0].cat==='B'; })());
  ok('aprende de un idioma importado', (function(){
    w.eval("I18N.fr={fmt_title:'Titre: ', fmt_cat:'Catégorie: ', fmt_text:'Texte: ', fmt_link:'Lien: '}");
    w.olvidarPrefijos();
    const r=w.parseFriendlyPracticas('Titre: Respirer\nCatégorie: Calme\nTexte: Doucement');
    w.eval('delete I18N.fr'); w.olvidarPrefijos();
    return r.length===1 && r[0].title==='Respirer' && r[0].cat==='Calme' && r[0].text==='Doucement';
  })());
  ok('los prefijos se recalculan al importar', /olvidarPrefijos\(\)/.test(html));
  // ---- límite de repeticiones de un momento propio ----
  ok('el momento se apaga al llegar al límite', (function(){
    w.eval("userEvents=[{id:'eL',title:'P',time:540,pid:'p001',rep:'daily',n:2,veces:7,startY:2026,startM:1,startD:1}]");
    const a=w.eval("eventsFor('2026-01-07').length>0"), b=w.eval("eventsFor('2026-01-08').length>0");
    return a && !b;
  })());
  ok('sin límite se repite siempre', (function(){
    w.eval('userEvents[0].veces=0');
    return w.eval("eventsFor('2026-06-01').length>0");
  })());
  ok('vale para semanas y meses', (function(){
    w.eval("userEvents=[{id:'eS',title:'S',time:540,pid:'p001',rep:'weekly',n:2,veces:3,startY:2026,startM:1,startD:1}]");
    const a=w.eval("eventsFor('2026-01-15').length>0"), b=w.eval("eventsFor('2026-01-22').length>0");
    return a && !b;
  })());
  ok('el límite se ve en el texto', (function(){
    w.eval("userEvents=[{id:'eT',title:'T',time:540,pid:'p001',rep:'daily',n:2,veces:21,startY:2026,startM:1,startD:1}]");
    return w.repFullText(w.eval('userEvents[0]')).includes('21');
  })());
  w.eval('userEvents=[]; LS.set("mpt_events",[]);');
  ok('días concretos de la semana', (function(){
    w.eval("userEvents=[{id:'wD',title:'W',time:540,pid:'p001',rep:'wdays',wd:[1,4],startY:2026,startM:1,startD:1}]");
    const a=w.eval("eventsFor('2026-01-05').length>0"), b=w.eval("eventsFor('2026-01-06').length>0");
    w.eval('userEvents=[]');
    return a && !b;
  })());
  ok('el reloj permite corregir la hora', typeof w._relojAtras==='function');
  ok('se pueden crear momentos', (function(){
    w.eval('userEvents=[]; LS.set("mpt_events",[]);'); w.openEventForm();
    d.getElementById('ev_h').value='09:30';
    d.getElementById('ev_p').value=w.eval('PRACTICAS[0].id');
    d.getElementById('ev_r').value='daily';
    w.saveEvent();
    return w.eval('userEvents.length')===1;
  })());
  ok('se edita la descripción de una práctica propia', (function(){
    w.eval("userLib=[{id:'u9',cat:'meditacion',title:'M',text:'viejo'}]; LS.set('mpt_userlib',userLib); libCacheDirty();");
    w.eval("userEvents=[{id:'eZ',title:'M',time:600,pid:'u9',rep:'daily',n:2,startY:2026,startM:1,startD:1}]");
    w.openEventForm('eZ');
    d.getElementById('ev_x').value='nuevo';
    w.saveEvent();
    const r = w.eval("userLib[0].text")==='nuevo';
    w.eval('userLib=[]; userEvents=[]; LS.set("mpt_userlib",[]); LS.set("mpt_events",[]); libCacheDirty();');
    return r;
  })());
  // ================= 3.86 =================
  const byIdW=id=>w.eval('byId('+JSON.stringify(id)+')');
  // ---------- aviso inicial ----------
  ok('la nota de la aceptación va con el mismo formato que el aviso', (function(){
    w.renderAceptacion('ob');
    const h=d.getElementById('main').innerHTML, nota=w.eval('ACEPT().nota');
    return h.includes('<p style="margin:0 0 14px;line-height:1.55">'+nota+'</p>');
  })());
  // ---------- reloj ----------
  ok('reloj: «Seleccionar la hora / los minutos»', w.t('clk_pick_h')==='Seleccionar la hora' && w.t('clk_pick_m')==='Seleccionar los minutos');
  ok('reloj: tocar los minutos de la hora mostrada pasa a minutos', (function(){
    w.abrirReloj(9*60+30, ()=>{});
    const bs=[...d.querySelectorAll('#relojov button.hpart')];
    if(bs.length!==2) return false;
    bs[1].click(); const a=w.eval('_rp.fase')==='m';
    d.querySelector('#relojov button.hpart').click(); const b=w.eval('_rp.fase')==='h';
    d.getElementById('relojov').remove();
    return a && b;
  })());
  ok('reloj: un botón de hora abre directamente los minutos si se tocan', (function(){
    const box=d.createElement('div'); box.innerHTML=w.botonHora('pr_h', 600); d.body.appendChild(box);
    box.querySelector('[data-f="m"]').click();
    const enMin=w.eval('_rp.fase')==='m';
    w._relojTap(45);
    const r=enMin && d.getElementById('pr_h').value==='10:45' && box.querySelector('button').textContent.trim()==='🕐 10:45'
      && !!box.querySelector('[data-f="h"]');
    box.remove(); return r;
  })());
  ok('reloj: la bienvenida también se toca por partes', (function(){
    w.eval("ob._fase='h'"); w.renderOnboarding(0);
    const bs=d.querySelectorAll('#main button.hpart'); if(bs.length!==2) return false;
    bs[1].click(); const r=w.eval('ob._fase')==='m'; w.eval("ob._fase='h'"); return r;
  })());
  // ---------- horas de propuestas ----------
  ok('horas: de 0 a 24 en saltos del intervalo', JSON.stringify(w.spanOpciones(3))==='[0,3,6,9,12,15,18,21,24]'
     && w.spanOpciones(1).length===25 && w.spanOpciones(2)[0]===0 && w.spanOpciones(2).slice(-1)[0]===24);
  ok('horas: 0 h es una sola propuesta', JSON.stringify(w.slotTimesDe({startH:7,startM:0,freq:2,span:0}))==='[420]');
  ok('horas: 24 h no repite la primera del día siguiente', (function(){
    const a=w.slotTimesDe({startH:7,startM:0,freq:1,span:24}), b=w.slotTimesDe({startH:7,startM:0,freq:3,span:24});
    return a.length===24 && a[23]<420+1440 && b.length===8;
  })());
  ok('resumen: total y última hora', w.resumenPatron({startH:7,startM:0,freq:3,span:12})==='Total: 5 propuestas al día · Última: 19:00'
     && w.resumenPatron({startH:7,startM:0,freq:1,span:0})==='Total: 1 propuesta al día · Hora: 07:00'
     && w.resumenPatron({startH:7,startM:0,freq:2,span:18}).includes('01:00 (del día siguiente)'));
  ok('bienvenida: las horas siguen al intervalo y llevan resumen', (function(){
    w.eval('ob.freq=2; ob.span=12;'); w.renderOnboarding(2);
    const n=d.querySelectorAll('#main .optgrid .optbtn').length, sum=!!d.getElementById('ob_sum');
    w.eval('ob.freq=3; ob.span=14; ajustarSpanDe(ob);');
    const aj=w.eval('ob.span')===15 || w.eval('ob.span')===12;
    w.eval('ob.freq=3; ob.span=12;');
    return n===13 && sum && aj;
  })());
  // ---------- Ajustes ----------
  w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
  let aj=d.getElementById('main').innerHTML;
  ok('Ajustes: resumen bajo las horas', aj.includes('id="pt_sum"'));
  ok('Ajustes: la primera hora se toca por partes', /onclick="abrirReloj\(cfg\.startH\*60\+cfg\.startM[^"]*faseDe\(event\)\)">🕐 <span class="hpart" data-f="h">/.test(aj));
  ok('Ajustes: las horas empiezan en 0 h', /onclick="cfg\.span=0;applyCfg\(\)">0 h</.test(aj));
  ok('Ajustes: constelaciones como un apartado más del patrón, sin marco, sin Especiales ni «No proponer»', (function(){
    const iCat=aj.indexOf(w.t('pt_vis_label')), iCaja=aj.indexOf('class="constsec"'), iConst=aj.indexOf(w.t('pt_const_label'));
    const iMom=aj.indexOf(w.t('pt_moments_label')), iHint=aj.indexOf(w.t('ob_hint_title'));
    // 4.10: ya no hay «Especiales» ni «No proponer constelaciones»
    return iCat>0 && iCaja>iCat && iConst>iCaja && aj.indexOf(w.t('pt_const_label'))===aj.lastIndexOf(w.t('pt_const_label'))
      && iMom>iConst && iHint>iMom && !aj.includes('pt_esp_label') && !aj.includes(w.t('pt_esp_label')) && !aj.includes('cfg.constNo');
  })());
  ok('Ajustes: «x por semana» y «Profundizar», los dos en la lista', aj.includes(w.t('pt_const_sem')) && aj.includes('profundizarToggle(this.checked)')
     && aj.includes(w.t('pt_const_deep_txt')) && !aj.includes('class="btn ghost block" style="margin-top:10px" onclick="openEventForm(null,null,{soloConst:true})"'));
  ok('configuración: migraciones al día', w.eval('CFG_VERSION')===16 && w.eval('cfg.v')===16 && w.eval('cfg.constNo')===undefined && w.eval('cfg.avisos.max')===0 && w.eval('cfg.despertar.on')===false && Array.isArray(w.eval('cfg.constSem.filas')) && w.eval('cfg.azar.sep')===13);
  // ---------- constelaciones x por semana ----------
  ok('x por semana: entra solo los días elegidos', (function(){
    w.eval("cfg.constNo=false; cfg.constIni=false; cfg.constMed=false; cfg.constFin=false; cfg.constSem={on:true,filas:[{d:1,h:1260,pid:null}]};");
    const lun=w.buildDayEntries('2026-01-05'), mar=w.buildDayEntries('2026-01-06');
    const c=lun.find(e=>e.time===1260);
    return !!c && w.esCatConst(byIdW(c.pid).cat) && !mar.some(e=>e.time===1260);
  })());
  ok('x por semana: si coincide con una propuesta, la sustituye', (function(){
    w.eval("cfg.constSem={on:true,filas:[{d:1,h:600,pid:null}]};");
    const lun=w.buildDayEntries('2026-01-05').filter(e=>e.time===600);
    return lun.length===1 && w.esCatConst(byIdW(lun[0].pid).cat);
  })());
  ok('x por semana: las constelaciones no salen por azar en otros huecos', (function(){
    const mar=w.buildDayEntries('2026-01-06');
    return mar.every(e=>!w.esCatConst((byIdW(e.pid)||{}).cat));
  })());
  ok('x por semana: cada una con su día y su hora', (function(){
    w.eval("cfg.constSem={on:true,filas:[{d:1,h:600,pid:null},{d:3,h:1260,pid:null}]};");
    const lun=w.buildDayEntries('2026-01-05'), mie=w.buildDayEntries('2026-01-07');
    const esC=e=>w.esCatConst((byIdW(e.pid)||{}).cat);
    return lun.some(e=>e.time===600 && esC(e)) && !lun.some(e=>e.time===1260)
      && mie.some(e=>e.time===1260 && esC(e)) && !mie.some(e=>e.time===600 && esC(e));
  })());
  ok('x por semana: una concreta sale siempre ese día, a esa hora', (function(){
    w.eval("cfg.constSem={on:true,filas:[{d:1,h:1265,pid:'p039'}]};");
    return ['2026-01-05','2026-01-12','2026-01-19'].every(f=>w.buildDayEntries(f).some(e=>e.time===1265 && e.pid==='p039'));
  })());
  ok('x por semana: la elegida se propone aunque esté en pausa', (function(){
    w.eval("paused.push('p039');");
    const r=w.buildDayEntries('2026-01-05').some(e=>e.time===1265 && e.pid==='p039');
    w.eval("paused=paused.filter(x=>x!=='p039');"); return r;
  })());
  ok('pausa: lo escogido a mano se hace; lo que elige la app, no', (function(){
    // momento propio con una práctica en pausa: sale; visualización del día en pausa: sale
    w.eval("cfg.constSem={on:true,filas:[{d:1,h:1265,pid:'p039'}]}; paused.push('p039','p001',VIS_ID); cfg.visDia=true;"
      +"userEvents=[{id:'eP',title:'x',time:615,pid:'p001',rep:'daily',n:2,startY:2026,startM:1,startD:1}];");
    const e=w.buildDayEntries('2026-01-05');
    const aMano=e.some(x=>x.time===615 && x.pid==='p001') && e.some(x=>x.pid===w.eval('VIS_ID')) && e.some(x=>x.time===1265 && x.pid==='p039' && x.fija);
    const app=e.filter(x=>!x.ev && !x.fija && x.pid!==w.eval('VIS_ID')).every(x=>!w.eval('paused').includes(x.pid));
    w.eval("paused=paused.filter(x=>!['p039','p001',VIS_ID].includes(x)); userEvents=[]; cfg.visDia=false; cfg.constSem={on:true,filas:[{d:1,h:1265,pid:'p039'}]};");
    return aMano && app;
  })());
  ok('x por semana: si la elegida ya no existe, vuelve a ser al azar', (function(){
    w.eval("cfg.constSem={on:true,filas:[{d:1,h:1265,pid:'uBorrada'}]};");
    const c=w.buildDayEntries('2026-01-05').find(e=>e.time===1265);
    return !!c && w.esCatConst(byIdW(c.pid).cat);
  })());
  ok('x por semana: de 1 a 7, cada una con día, hora y cuál', (function(){
    w.eval("cfg.constSem={on:true,filas:[{d:1,h:600,pid:null}]};");
    const uno=w.constSemBloque();
    w.constSemCuantas(1); w.constSemCuantas(1);
    const f=w.eval('cfg.constSem.filas');
    const tres=f.length===3 && f[1].d===2 && f[2].d===3 && f[2].h===600;
    for(let k=0;k<9;k++) w.constSemCuantas(1);
    const siete=w.eval('cfg.constSem.filas.length')===7 && w.constSemBloque().includes('Total: 7 constelaciones por semana');
    for(let k=0;k<9;k++) w.constSemCuantas(-1);
    const minimo=w.eval('cfg.constSem.filas.length')===1;
    w.constSemCual(0,'p039'); w.constSemDia(0,'5');
    const b=w.constSemBloque();
    const fila=w.eval('cfg.constSem.filas[0]');
    return uno.includes('Total: 1 constelación por semana') && uno.includes('🎲 '+w.t('pt_const_sem_rand'))
      && (uno.match(/<option value="p0\d\d"/g)||[]).length>=58 && uno.includes('>'+w.nombreDia(1)+'<')
      && tres && siete && minimo && fila.pid==='p039' && fila.d===5 && b.includes('value="p039" selected');
  })());
  ok('x por semana: lo de antes (días × horas) pasa a filas', (function(){
    const c=w.constSemFilasDe({on:true,dias:[0,1,3],horas:[1260,600]});
    const muchas=w.constSemFilasDe({on:true,dias:[0,1,2,3,4,5,6],horas:[600,1260]});
    return c.on && JSON.stringify(c.filas)==='[{"d":1,"h":600,"pid":null},{"d":1,"h":1260,"pid":null},{"d":3,"h":600,"pid":null},{"d":3,"h":1260,"pid":null},{"d":0,"h":600,"pid":null},{"d":0,"h":1260,"pid":null}]'
      && muchas.filas.length===7 && w.constSemFilasDe({on:true,dias:[],horas:[600]}).on===false;
  })());
  ok('constelaciones: ya no existe «No proponer»', !aj.includes('constNo') && !aj.includes(w.t('pt_const_no')));
  w.eval("cfg.constSem={on:false,filas:[]}; LS.set('mpt_cfg',cfg); LS.set('mpt_plans',{});");
  ok('Profundizar: solo constelaciones, sin «ejercicio nuevo»', (function(){
    w.openEventForm(null,null,{soloConst:true});
    const ops=[...d.getElementById('ev_p').options].filter(o=>!o.disabled);
    const r=ops.length>10 && ops.every(o=>w.esCatConst(byIdW(o.value).cat)) && !ops.some(o=>o.value==='__new__')
      && d.getElementById('modalContent').innerHTML.includes(w.t('pt_const_deep'));
    w.closeModal(); return r;
  })());
  ok('Profundizar: casilla que crea, pausa y retoma', (function(){
    w.eval('userEvents=[]; evPaused=[]; LS.set("mpt_events",[]); LS.set("mpt_evpaused",[]); setCollapsed={};'); w.renderSet();
    const cas=()=>d.querySelector('#main input[onchange="profundizarToggle(this.checked)"]');
    const sinMarcar=!!cas() && !cas().checked;
    w.profundizarToggle(true);                       // sin ninguna: abre el formulario de constelaciones
    const form=d.getElementById('modalContent').innerHTML.includes(w.t('ef_deep_txt'));
    d.getElementById('ev_h').value='21:00'; d.getElementById('ev_p').value='p039'; d.getElementById('ev_r').value='daily'; d.getElementById('ev_veces').value='21';
    w.saveEvent();
    const ev=w.eval('userEvents[0]');
    const creado=!!ev && ev.prof===true && ev.pid==='p039' && ev.veces===21;
    w.closeModal(); w.renderSet();
    const h=d.getElementById('main').innerHTML;
    const marcada=cas().checked && h.includes('🔍 <b>') && h.includes(w.t('pt_const_deep_add'));
    w.profundizarToggle(false);
    const pausa=w.eval('evPaused.includes(userEvents[0].id)') && !cas().checked;
    w.profundizarToggle(true);
    const retoma=w.eval('evPaused.length')===0 && cas().checked;
    w.eval('userEvents=[]; evPaused=[]; LS.set("mpt_events",[]); LS.set("mpt_evpaused",[]); rebuildToday();'); w.renderSet();
    return sinMarcar && form && creado && marcada && pausa && retoma;
  })());
  ok('Profundizar: un momento normal no lleva la marca', (function(){
    w.openEventForm();
    d.getElementById('ev_h').value='10:30'; d.getElementById('ev_p').value='p001'; d.getElementById('ev_r').value='daily';
    w.saveEvent(); w.closeModal();
    const r=w.eval('userEvents.length')===1 && w.eval('userEvents[0].prof')===undefined;
    w.eval('userEvents=[]; LS.set("mpt_events",[]); rebuildToday();'); return r;
  })());
  // ---------- idiomas ----------
  const pl=w.plantillaTraduccion('es');
  const esJson=JSON.parse(require('fs').readFileSync(require('path').join(entorno.RAIZ,'idiomas','es.json'),'utf8'));
  ok('plantilla: mismo reparto que tools/exportar-idiomas.js', JSON.stringify(Object.keys(pl.fijos).sort())===JSON.stringify(Object.keys(esJson.fijos).sort())
     && Object.keys(pl.interfaz).length===Object.keys(esJson.interfaz).length);
  ok('plantilla: 226 prácticas, 10 categorías e instrucciones', Object.keys(pl.practicas).length===226 && Object.keys(pl.categorias).length===10 && pl._leeme.length===5);
  ok('plantilla sin código: la app la rechaza explicando por qué', w.revisarIdioma(pl).includes(w.t('iv_codigo')));
  ok('idioma traducido: se importa y se ofrece enviarlo', (function(){
    const fr=Object.assign({}, pl, {codigo:'fr', nombre:'Français', autor:'Prueba'});
    w.confirm=()=>true;
    w.aplicarIdiomaTexto(JSON.stringify(fr));
    const r=!!w.eval("idiomasPropios.fr") && d.getElementById('modalContent').innerHTML.includes(w.t('tr_send_title'));
    w.closeModal(); return r;
  })());
  let enviado=null;
  w.Capacitor.Plugins.Ajustes.compartirArchivo=o=>{ enviado=o; return Promise.resolve(); };
  await w.enviarIdiomaEmail('fr');
  ok('idioma: se envía adjunto, a Jordi, con asunto', !!enviado && enviado.nombre==='moment-fr.json' && enviado.email===w.eval('METRICS_EMAIL')
     && enviado.asunto.includes('Français') && JSON.parse(Buffer.from(enviado.base64,'base64').toString('utf8')).codigo==='fr');
  w.setLang('es'); w.eval("delete idiomasPropios.fr; LS.set('mpt_idiomas', idiomasPropios);");
  w.eval('setCollapsed={}'); w.renderSet(); aj=d.getElementById('main').innerHTML;
  ok('Ajustes: descargar plantilla y copiar instrucciones para la IA', aj.includes('descargarPlantillaTraduccion()') && aj.includes("copyText(t('tr_prompt'))"));
  ok('Ajustes: todo lo de traducir junto, en tres pasos, con el botón de subir', (function(){
    // (el título también se cita en el texto de «Idioma»: se busca la etiqueta)
    const i0=aj.indexOf('>'+w.t('tr_title')+'</label>'), i1=aj.indexOf(w.t('tr_s1')), i2=aj.indexOf(w.t('tr_s2')), i3=aj.indexOf(w.t('tr_s3'));
    const iSubir=aj.indexOf('id="id_file"'), iResp=aj.indexOf(w.t('lb_label')), iIdiomas=aj.indexOf("setLang('en')");
    return i0>0 && iIdiomas<iResp && iResp<i0 && i1>i0 && i2>i1 && i3>i2 && iSubir>i3
      && aj.split('id="id_file"').length===2 && aj.includes(w.t('id_import'));
  })());
  // ---------- idiomas: lo que no se traduce es siempre lo oficial (3.89) ----------
  const legal=Object.keys(pl.fijos)[0];
  let alertado='';
  w.alert=m=>{ alertado=String(m); };
  ok('idioma: licencia, esquema, revisado, legales y «Moment» vuelven a ser los oficiales', (function(){
    const it=JSON.parse(JSON.stringify(pl));
    Object.assign(it, {codigo:'it', nombre:'Italiano', autor:'Prova', licencia:'MIT', esquema:'uno', revisado:true, traducidoDe:'xx'});
    it.fijos[legal]='TESTO LEGALE CAMBIATO';
    it.interfaz[legal]='ANCHE QUI CAMBIATO';
    it.interfaz.app_title='Momento';
    it.interfaz.az_cap='Ci stanno al massimo tante';           // ha perdido {n} y {s}
    it.interfaz.set_pattern='Pratiche proposte';
    it.interfaz.clave_inventada='x';
    let msg='';
    w.confirm=m=>{ msg=String(m); return true; };
    w.aplicarIdiomaTexto(JSON.stringify(it));
    w.closeModal(); w.confirm=()=>true;
    const g=w.eval('idiomasPropios.it');
    return !!g && g.licencia==='AGPL-3.0' && g.esquema===1 && g.revisado===false && g.traducidoDe==='es' && !g.fijos
      && !(legal in g.interfaz) && !('app_title' in g.interfaz) && !('az_cap' in g.interfaz) && !('clave_inventada' in g.interfaz)
      && w.getLang()==='it' && w.t(legal)===w.eval('I18N.es['+JSON.stringify(legal)+']') && w.t('app_title')==='Moment'
      && w.t('set_pattern')==='Pratiche proposte' && w.t('az_cap').includes('{s}')
      && msg.includes(w.eval('I18N.es.id_fixed').replace('{n}',1));
  })());
  ok('idioma: lo que falta se ve en el idioma de respaldo elegido', (function(){
    w.eval("cfg.langBiblio='en';");
    const r=w.t(legal)===w.eval('I18N.en['+JSON.stringify(legal)+']') && w.t('app_title')==='Moment';
    w.eval("cfg.langBiblio='es';"); return r;
  })());
  ok('idioma: en Ajustes aparece entre «Tus idiomas añadidos»', (function(){
    w.eval('setCollapsed={}'); w.renderSet(); const h=d.getElementById('main').innerHTML;
    return h.includes(w.t('tr_mine')) && h.includes("enviarIdiomaEmail('it')") && h.includes("quitarIdioma('it')") && h.indexOf("quitarIdioma('it')")>h.indexOf('id="id_file"');
  })());
  ok('idioma: los guardados antes de la 3.89 se limpian al arrancar', (function(){
    w.eval("idiomasPropios.it.fijos={"+JSON.stringify(legal)+":'VIEJO'}; idiomasPropios.it.interfaz["+JSON.stringify(legal)+"]='VIEJO'; idiomasPropios.it.licencia='MIT'; LS.set('mpt_idiomas', idiomasPropios);");
    w.eval('cargarIdiomasPropios()');
    const g=JSON.parse(w.localStorage.getItem('mpt_idiomas')).it;
    return !g.fijos && !(legal in g.interfaz) && g.licencia==='AGPL-3.0' && w.t(legal)!=='VIEJO';
  })());
  ok('idioma: un archivo de una versión más nueva se rechaza', (function(){
    alertado='';
    const nuevo=Object.assign(JSON.parse(JSON.stringify(pl)), {codigo:'pt', nombre:'Português', esquema:99});
    w.aplicarIdiomaTexto(JSON.stringify(nuevo));
    return alertado.includes(w.t('iv_esquema')) && !w.eval('idiomasPropios.pt');
  })());
  w.setLang('es'); w.eval("delete idiomasPropios.it; LS.set('mpt_idiomas', idiomasPropios); delete I18N.it;");
  w.eval('setCollapsed={}'); w.renderSet(); aj=d.getElementById('main').innerHTML;
  ok('plugin nativo: el correo llega con destinatario', /EXTRA_EMAIL/.test(require('fs').readFileSync(require('path').join(entorno.RAIZ,'tools','prepare-android.js'),'utf8')));
  // ---------- El Noveno Camino ----------
  w.gotoTab('fav');
  ok('El Noveno Camino: título centrado', d.getElementById('main').innerHTML.includes('font-size:1.7rem;text-align:center'));
  // ---------- crear una constelación con IA (3.89) ----------
  w.gotoTab('lib');
  ok('Ajustes: también al final de las constelaciones del día', (function(){
    w.eval('setCollapsed={}'); w.renderSet(); const caja=d.querySelector('#main .constsec');
    const bs=[...caja.querySelectorAll('button')]; return bs.length && bs[bs.length-1].getAttribute('onclick')==='abrirConstelacionIA()';
  })());
  w.gotoTab('lib');
  ok('Biblioteca: ya no lleva el botón de la constelación con IA', !d.getElementById('main').innerHTML.includes('abrirConstelacionIA()')
     && w.t('lib_ai_const')==='✨ Elegir o crear una constelación con la ayuda de la IA');
  ok('Agenda: cada propuesta dice de dónde viene', w.origenTxt({ev:'e1'})===w.t('hm_own') && w.origenTxt({az:true})==='🎲 Al azar'
     && w.origenTxt({})==='🕐 Patrón estándar' && w.t('h_today')==='Siguientes del día' && w.t('fold_all')==='Plegar');
  ok('prompt de constelaciones: preguntas, contexto y la lista entera', (function(){
    const p=w.promptConstelacion(), n=w.eval("ALL().filter(p=>esCatConst(p.cat)).length");
    return n>=58 && p.includes('Bert Hellinger') && p.includes('Brigitte Champetier de Ribes') && p.includes('o crea una nueva')
      && p.includes('ejercicios.php**\n\n1. '+w.eval("ALL().filter(p=>esCatConst(p.cat))[0].title")) && p.includes('**Cómo elegir:**') && p.includes('\n---\n') && !p.includes('{lista}')
      && p.includes('estructura de una constelación sistémica clásica')
      && p.includes('emergencias') && p.includes('¿Qué tema o situación quieres trabajar?') && !/<[a-z]/i.test(p);
  })());
  ok('prompt de constelaciones: también en inglés', (function(){
    w.setLang('en'); const p=w.promptConstelacion(); w.setLang('es');
    return p.startsWith('I would like you to help me') && p.includes('ejercicios.php**\n\n1. '+w.eval("PRACTICES_EN.find(p=>p.cat==='constelaciones').title")) && !p.includes('{lista}');
  })());
  ok('crear constelación con IA: copiar y añadirla a la Biblioteca, en Constelaciones', (function(){
    w.abrirConstelacionIA();
    const h=d.getElementById('modalContent').innerHTML;
    const r=h.includes('copyText(promptConstelacion())') && h.includes("openAddForm('constelaciones')")
      && h.includes('href="https://chat.qwen.ai/"') && h.includes('Te recomendamos Qwen');
    w.openAddForm('constelaciones');
    const sel=d.getElementById('np_c').value==='constelaciones';
    w.closeModal(); return r && sel;
  })());
  ok('una constelación propia se puede elegir en «x por semana», en Profundizar y entra en el prompt', (function(){
    w.eval("userLib.push({id:'uC1',cat:'constelaciones',title:'Mi constelación',text:'pasos'}); libCacheDirty(); cfg.constSem={on:true,filas:[{d:1,h:600,pid:null}]};");
    const enSem=w.constSemBloque().includes('value="uC1"');
    w.openEventForm(null,null,{soloConst:true});
    const enProf=[...d.getElementById('ev_p').options].some(o=>o.value==='uC1'); w.closeModal();
    const enPrompt=w.promptConstelacion().includes('Mi constelación');
    w.eval("userLib=userLib.filter(p=>p.id!=='uC1'); libCacheDirty(); cfg.constSem={on:false,filas:[]};");
    return enSem && enProf && enPrompt;
  })());
  // ---------- archivos en la biblioteca estándar (3.89) ----------
  ok('biblioteca: las prácticas pueden llevar archivos de dentro de la app, por idioma', (function(){
    const p={id:'p001', cat:'armonizacion', adj:[
      {tipo:'audio', src:'medios/p001-es.mp3', idioma:'es'}, {tipo:'audio', src:'medios/p001-en.mp3', idioma:'en'},
      {tipo:'image', src:'medios/p001.jpg'}, {tipo:'video', src:'https://malo.example/v.mp4'},
      {tipo:'audio', src:'medios/../../secreto'}, {tipo:'script', src:'medios/x.js'}]};
    const src=l=>JSON.stringify(l.map(a=>a.src));
    const es=w.adjuntosDe(p,'es','es'), en=w.adjuntosDe(p,'en','es'), de=w.adjuntosDe(p,'de','en');
    const h=w.adjuntoHTML({id:'p001', adjs:es});
    return src(es)==='["medios/p001.jpg","medios/p001-es.mp3"]' && src(en)==='["medios/p001.jpg","medios/p001-en.mp3"]'
      && src(de)==='["medios/p001.jpg","medios/p001-en.mp3"]'
      && h.includes('<img src="medios/p001.jpg"') && h.includes('<audio controls preload="none" src="medios/p001-es.mp3">')
      && w.adjuntoHTML({id:'p002'})==='';
  })());
  ok('biblioteca: con un archivo declarado, la práctica lo muestra', (function(){
    w.eval("PRACTICAS.find(p=>p.id==='p002').adj=[{tipo:'audio',src:'medios/p002.mp3'}]; PRACTICES=construirPracticas('es','es'); libCacheDirty();");
    w.renderFullPractice('p002','lib');
    const r=d.getElementById('main').innerHTML.includes('src="medios/p002.mp3"');
    w.eval("delete PRACTICAS.find(p=>p.id==='p002').adj; refreshPracticesLang();");
    return r && !w.eval("byId('p002').adjs");
  })());
  ok('service worker: los archivos de medios/ van directos, sin caché',
     fs.readFileSync(require('path').join(entorno.RAIZ,'www','sw.js'),'utf8').includes("if (url.pathname.includes('/medios/')) return;"));
  // ---------- adjuntos ----------
  w.eval("window._adjMem=new Map(); ADJ.guardar=(id,b)=>{ _adjMem.set(id,b); return Promise.resolve(); }; ADJ.leer=id=>Promise.resolve(_adjMem.get(id)); ADJ.borrar=id=>{ _adjMem.delete(id); return Promise.resolve(); };");
  w.URL.createObjectURL=()=>'blob:prueba'; w.URL.revokeObjectURL=()=>{};
  ok('adjunto: el formulario lo ofrece', (function(){ w.openEventForm(); const r=!!d.getElementById('ev_adj'); return r; })());
  ok('adjunto: acepta cualquier archivo (un PDF también)', (function(){
    w.evAdjElegir(new w.File(['x'], 'a.pdf', {type:'application/pdf'}));
    const r=w.eval('_evAdj.nuevo && _evAdj.nuevo.name')==='a.pdf' && w.adjTipo('application/pdf','a.pdf')==='file'
      && w.adjTipo('text/plain','n.txt')==='text' && w.adjTipo('','notas.md')==='text' && w.adjTipo('image/png')==='image';
    w.eval('_evAdj={actual:null, nuevo:null, quitar:false}'); return r;
  })());
  ok('adjunto: rechaza archivos demasiado grandes', (function(){
    w.evAdjElegir({name:'v.mp4', type:'video/mp4', size:300*1024*1024}); return w.eval('_evAdj.nuevo')===null;
  })());
  let pidAdj=null;
  ok('adjunto: un momento solo con audio se guarda', (function(){
    w.eval('userEvents=[]; LS.set("mpt_events",[]);');
    w.openEventForm();
    d.getElementById('ev_h').value='11:00'; d.getElementById('ev_p').value='__new__'; d.getElementById('ev_r').value='daily';
    d.getElementById('ev_xt').value='Audio guiado';
    w.evAdjElegir(new w.File(['abc'], 'guia.mp3', {type:'audio/mpeg'}));
    w.saveEvent();
    const p=w.eval('userLib[userLib.length-1]'); pidAdj=p.id;
    return w.eval('userEvents.length')===1 && p.adj && p.adj.tipo==='audio' && p.adj.nombre==='guia.mp3' && p.text===w.t('default_adj_text');
  })());
  await new Promise(r=>setTimeout(r,50));
  ok('adjunto: el archivo queda en el dispositivo', w.eval('_adjMem.size')===1);
  ok('adjunto: se ve al abrir la práctica', await (async function(){
    w.closeModal(); w.renderFullPractice(pidAdj,'lib');
    await new Promise(r=>setTimeout(r,50));
    return !!d.querySelector('#main .adjunto audio[controls]');
  })());
  ok('adjunto: al borrar la práctica se borra el archivo', (function(){
    w.delUser(pidAdj); return w.eval('_adjMem.size')===0;
  })());
  w.eval('userEvents=[]; LS.set("mpt_events",[]);');
  ok('Crear nueva práctica: permite adjuntar un archivo y basta con él', (function(){
    w.openAddForm();
    const hay=!!d.getElementById('np_file') && !d.getElementById('np_file').getAttribute('accept');
    d.getElementById('np_t').value='Con PDF';
    w.evAdjElegir(new w.File(['%PDF'], 'guia.pdf', {type:'application/pdf'}));
    w.eval('location.href="#"'); w.saveUserPractice();
    const p=w.eval('userLib[userLib.length-1]');
    const r=hay && p.title==='Con PDF' && p.adj && p.adj.tipo==='file' && p.adj.nombre==='guia.pdf';
    w.eval("userLib=userLib.filter(x=>x.id!=="+JSON.stringify(p.id)+"); LS.set('mpt_userlib',userLib); libCacheDirty();");
    return r;
  })());
  ok('cualquier práctica de la biblioteca admite un archivo, también las de la app', (function(){
    w.abrirAdjuntoPractica('p002');
    const form=!!d.getElementById('ev_adj') && d.getElementById('modalContent').innerHTML.includes(w.t('lib_adj_title'));
    w.evAdjElegir(new w.File(['hola'], 'nota.txt', {type:'text/plain'}));
    w.guardarAdjuntoPractica();
    const a=w.eval("adjLibreria.p002");
    const guardado=!!a && a.tipo==='text' && JSON.parse(w.localStorage.getItem('mpt_adjlib')).p002.nombre==='nota.txt';
    const h=w.adjuntoHTML(w.eval("byId('p002')"));
    const pinta=h.includes('data-adj="'+a.id+'"') && h.includes('data-tipo="text"');
    w.gotoTab('lib'); w.eval("expandedLib.add('p002')"); w.renderLibList();
    const boton=d.getElementById('main').innerHTML.includes("abrirAdjuntoPractica('p002')") && d.getElementById('main').innerHTML.includes(w.t('lib_adj_change'));
    w.abrirAdjuntoPractica('p002'); w.evAdjQuitar(); w.guardarAdjuntoPractica();
    const quitado=!w.eval("adjLibreria.p002") && !JSON.parse(w.localStorage.getItem('mpt_adjlib')).p002;
    w.eval("expandedLib.delete('p002')");
    return form && guardado && pinta && boton && quitado;
  })());
  ok('saneado: los adjuntos de texto y otros archivos se conservan', w.sanearPractica({id:'u9',title:'x',text:'y',cat:'c',adj:{id:'a1',tipo:'file',nombre:'a.pdf',mime:'application/pdf',kb:3}}).adj.tipo==='file');
  // ---------- arreglo: editar un momento guarda días y límite ----------
  ok('editar un momento guarda los días de la semana y el límite', (function(){
    w.eval("userEvents=[{id:'eW',title:'W',time:540,pid:'p001',rep:'wdays',wd:[1,4],veces:7,n:2,startY:2026,startM:1,startD:1}]; LS.set('mpt_events',userEvents);");
    w.openEventForm('eW');
    w.evToggleDia(4); w.evToggleDia(6);
    d.getElementById('ev_veces').value='21';
    w.saveEvent();
    const ev=w.eval("getEvent('eW')"); w.closeModal();
    const r=JSON.stringify(ev.wd)==='[1,6]' && ev.veces===21;
    w.eval('userEvents=[]; LS.set("mpt_events",[]);');
    return r;
  })());
  // ================= 3.88: tres modos =================
  const cfg0=w.eval('JSON.stringify(cfg)'), ev0=w.eval('JSON.stringify(userEvents)'), pa0=w.eval('JSON.stringify(paused)');
  const restaurar=()=>w.eval('cfg='+cfg0+'; userEvents='+ev0+'; paused='+pa0+'; LS.set("mpt_cfg",cfg); LS.set("mpt_events",userEvents); LS.set("mpt_paused",paused); LS.set("mpt_plans",{}); libCacheDirty();');
  const dias=n=>Array.from({length:n},(_,k)=>{ const d=new w.Date(2026,0,1+k); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); });
  const plan=d=>w.eval('buildDayEntries('+JSON.stringify(d)+')');
  // ---------- migración ----------
  ok('migración: «solo mis momentos» pasa a patrón apagado', (function(){
    w.eval("cfg={startH:8,startM:0,freq:2,span:14,soloEventos:true,v:9}; migrarCfg();");
    const r=w.eval('cfg.patron')===false && w.eval('cfg.soloEventos')===undefined && w.eval('cfg.azar.on')===false && w.eval('cfg.v')===w.eval('CFG_VERSION');
    w.eval("cfg={startH:8,startM:0,freq:2,span:14,soloEventos:false,v:9}; migrarCfg();");
    const r2=w.eval('cfg.patron')===true;
    restaurar(); return r && r2;
  })());
  // ---------- solo momentos propios ----------
  ok('patrón y azar apagados: el día son solo los momentos', (function(){
    w.eval("cfg.patron=false; cfg.azar.on=false; userEvents=[{id:'eM',title:'M',time:600,pid:'p001',rep:'daily',n:2,startY:2026,startM:1,startD:1}];");
    const e=plan('2026-01-05');
    const r=e.length===1 && e[0].ev==='eM' && w.eval('evChocaPatron(userEvents[0]).length')===0;
    restaurar(); return r;
  })());
  // ---------- al azar ----------
  const revisar=(cfgAz, n, fn)=>{
    w.eval('cfg.patron=false; userEvents=[]; cfg.azar='+JSON.stringify(Object.assign({on:true},cfgAz))+';');
    const r=dias(n).every(d=>fn(plan(d), d));
    restaurar(); return r;
  };
  ok('al azar: entre el mínimo y el máximo cada día', revisar({ini:540,fin:1260,min:3,max:5,excl:[]}, 60, e=>e.length>=3 && e.length<=5));
  ok('al azar: el número varía de un día a otro', (function(){
    const n=new Set(); revisar({ini:540,fin:1260,min:3,max:5,excl:[]}, 60, e=>{ n.add(e.length); return true; }); return n.size>=2;
  })());
  ok('al azar: las horas cambian de un día a otro, también en franjas justas', (function(){
    const h=new Set(), h2=new Set();
    revisar({ini:540,fin:1260,min:3,max:3,excl:[]}, 30, e=>{ h.add(e.map(x=>x.time).join()); return true; });
    revisar({ini:570,fin:660,min:4,max:4,excl:[]}, 30, e=>{ h2.add(e.map(x=>x.time).join()); return true; });
    return h.size>=25 && h2.size>=5;
  })());
  ok('al azar: mínimo = máximo da siempre las mismas', revisar({ini:540,fin:1260,min:4,max:4,excl:[]}, 40, e=>e.length===4));
  ok('al azar: dentro de la franja y a cualquier minuto (13:00 o 13:41)', (function(){
    let sueltos=0;
    const r=revisar({ini:540,fin:1260,min:2,max:8,excl:[]}, 60, e=>{ sueltos+=e.filter(x=>x.time%5!==0).length; return e.every(x=>x.time>=540 && x.time<=1260); });
    return r && sueltos>20;
  })());
  ok('al azar: al menos 13 minutos entre una y otra de partida', revisar({ini:600,fin:720,min:6,max:9,excl:[]}, 60, e=>e.every((x,i)=>!i || x.time-e[i-1].time>=13)));
  ok('al azar: la separación la elige la persona', revisar({ini:600,fin:840,min:5,max:5,sep:45,excl:[]}, 60, e=>e.length===5 && e.every((x,i)=>!i || x.time-e[i-1].time>=45)));
  ok('al azar: caben como mucho las de 13 en 13 minutos', revisar({ini:600,fin:660,min:9,max:9,excl:[]}, 20, e=>e.length===5)
     && revisar({ini:600,fin:660,min:9,max:9,sep:30,excl:[]}, 10, e=>e.length===3));
  ok('al azar: la franja puede pasar la medianoche', revisar({ini:1320,fin:120,min:3,max:3,excl:[]}, 40, e=>e.length===3 && e.every(x=>x.time>=1320 && x.time<=1560)));
  ok('al azar: sin franja, una sola a su hora', revisar({ini:600,fin:600,min:3,max:5,excl:[]}, 10, e=>e.length===1 && e[0].time===600));
  ok('al azar: sin repetir práctica en el día', revisar({ini:0,fin:1435,min:24,max:24,excl:[]}, 30, e=>new Set(e.map(x=>x.pid)).size===e.length && e.length===24));
  ok('al azar: solo las categorías marcadas', revisar({ini:540,fin:1260,min:5,max:5,excl:['constelaciones','meditacion','respiracion']}, 60,
     e=>e.every(x=>!['constelaciones','meditacion','respiracion'].includes(byIdW(x.pid).cat))));
  ok('al azar: nunca las prácticas en pausa', (function(){
    const todas=w.eval("PRACTICES.filter(p=>p.cat==='valores').map(p=>p.id)");
    w.eval('paused='+JSON.stringify(todas.slice(0, todas.length-2))+';');
    const libres=todas.slice(-2);
    w.eval("cfg.patron=false; userEvents=[]; cfg.azar={on:true,ini:540,fin:1260,min:5,max:5,excl:"+JSON.stringify(w.eval('catPairs().map(c=>c.id)').filter(c=>c!=='valores'))+"};");
    const r=dias(20).every(d=>{ const e=plan(d); return e.length===2 && e.every(x=>libres.includes(x.pid)); });
    restaurar(); return r;
  })());
  ok('al azar: también las categorías propias, y se pueden quitar', (function(){
    w.eval("userLib=[{id:'uA',cat:'Mi cosa',title:'A',text:'a'},{id:'uB',cat:'Mi cosa',title:'B',text:'b'}]; libCacheDirty();");
    const enLista=w.eval("catPairs().some(c=>c.id==='Mi cosa')");
    w.eval("cfg.patron=false; userEvents=[]; cfg.azar={on:true,ini:540,fin:1260,min:2,max:2,excl:"+JSON.stringify(w.eval('catPairs().map(c=>c.id)').filter(c=>c!=='Mi cosa'))+"};");
    const solo=dias(5).every(d=>plan(d).every(x=>x.pid==='uA'||x.pid==='uB'));
    w.eval("cfg.azar.excl.push('Mi cosa');");
    const ninguna=plan('2026-01-09').length===0;
    w.eval("userLib=[]; libCacheDirty();"); restaurar();
    return enLista && solo && ninguna;
  })());
  ok('al azar + patrón: no pisa sus horas ni repite prácticas', (function(){
    w.eval("cfg.patron=true; cfg.freq=1; cfg.span=12; cfg.startH=9; cfg.startM=0; userEvents=[]; cfg.azar={on:true,ini:540,fin:1260,min:5,max:8,excl:[]};");
    const pat=w.eval('slotTimes()');
    const r=dias(40).every(d=>{
      const e=plan(d), az=e.filter(x=>!pat.includes(x.time));
      return az.length>=5 && az.every(x=>pat.every(p=>Math.abs(p-x.time)>=13)) && new Set(e.map(x=>x.pid)).size===e.length;
    });
    restaurar(); return r;
  })());
  ok('al azar: no pisa los momentos propios', (function(){
    w.eval("cfg.patron=false; userEvents=[{id:'eQ',title:'Q',time:600,pid:'p001',rep:'daily',n:2,startY:2026,startM:1,startD:1}]; cfg.azar={on:true,ini:570,fin:660,min:4,max:4,excl:[]};");
    const r=dias(30).every(d=>{ const e=plan(d); return e.length===5 && e.filter(x=>!x.ev).every(x=>Math.abs(x.time-600)>=13) && e.filter(x=>x.pid==='p001').length===1; });
    restaurar(); return r;
  })());
  ok('al azar: el plan de cada día no cambia al pedirlo otra vez', (function(){
    w.eval("cfg.patron=false; userEvents=[]; cfg.azar={on:true,ini:540,fin:1260,min:3,max:6,excl:[]}; LS.set('mpt_plans',{});");
    const a=JSON.stringify(w.eval("getPlanFor('2026-12-01')")), b=JSON.stringify(w.eval("getPlanFor('2026-12-01')"));
    restaurar(); return a===b && a.length>10;
  })());
  ok('al azar: resumen legible', (function(){
    const r1=w.azarResumen({ini:540,fin:1260,min:3,max:5})==='Cada día, de 3 a 5 prácticas al azar, entre las 09:00 y las 21:00. Al menos 13 minutos entre una propuesta y otra.';
    const r2=w.azarResumen({ini:540,fin:1260,min:4,max:4,sep:20})==='Cada día, 4 prácticas al azar, entre las 09:00 y las 21:00. Al menos 20 minutos entre una propuesta y otra.';
    const r3=w.azarResumen({ini:1320,fin:120,min:1,max:1}).includes('02:00 (del día siguiente)');
    const r4=w.azarFranjaTxt({ini:540,fin:1290})==='Franja de 12 h 30 min: de 09:00 a 21:30';
    return r1 && r2 && r3 && r4;
  })());
  // ---------- bienvenida ----------
  w.eval("ob.modo='patron'; ob.azar=null;");
  ok('bienvenida: tras la copia viene la elección de modo', (function(){
    w.renderOnboarding('import');
    return d.getElementById('main').innerHTML.includes("renderOnboarding('modo')");
  })());
  ok('bienvenida: tres modos y «Abrir y cerrar el día» para sumar, explicados, con «Con un patrón» de partida', (function(){
    w.renderOnboarding('modo');
    const bs=[...d.querySelectorAll('#main button.modo')];
    return bs.length===4 && bs[0].classList.contains('sel') && !bs[3].classList.contains('sel') && bs.every(b=>b.querySelector('span') && b.querySelector('span').textContent.length>40)
      && d.querySelectorAll('#main .progress span').length===5;
  })());
  ok('bienvenida: el patrón sigue con la hora, el intervalo y las horas', (function(){
    w.renderOnboarding('modo');
    d.querySelector('#main .btn.primary').click();
    const enHora=d.getElementById('main').innerHTML.includes(w.t('ob_hour_title'));
    const atras=d.querySelector('#main .btn.ghost.small').getAttribute('onclick').includes('modo');
    return enHora && atras && JSON.stringify(w.eval('FLUJO_OB.patron'))==='["modo",0,1,2,3]';
  })());
  ok('bienvenida: el modo al azar tiene franja, cantidad y categorías', (function(){
    d.querySelectorAll('#main button.modo')[1] || w.renderOnboarding('modo');
    w.renderOnboarding('modo'); d.querySelectorAll('#main button.modo')[1].click();
    const sel=w.eval('ob.modo')==='azar' && d.querySelectorAll('#main button.modo')[1].classList.contains('sel');
    d.querySelector('#main .btn.primary').click();
    const p1=d.getElementById('main').innerHTML.includes(w.t('ob_az_win_title')) && d.querySelectorAll('#main [onclick^="azHora(\'ob\'"]').length===2;
    d.querySelector('#main .btn.primary').click();
    const p2=d.getElementById('main').innerHTML.includes(w.t('ob_az_n_title')) && d.querySelectorAll('#main .contador').length===3
      && !!d.querySelector('#main input.numsep');
    d.querySelector('#main .btn.primary').click();
    const p3=d.getElementById('main').innerHTML.includes(w.t('ob_az_cat_title')) && d.querySelectorAll('#main .chkrow input[type=checkbox]').length>=8;
    d.querySelector('#main .btn.primary').click();
    const fin=w.eval('ob._paso')===3 && d.querySelector('#main .btn.ghost.small').getAttribute('onclick').includes('az3');
    return sel && p1 && p2 && p3 && fin;
  })());
  ok('bienvenida: mínimo y máximo se ajustan entre sí', (function(){
    w.eval("ob.azar={on:false,ini:540,fin:1260,min:3,max:5,excl:[]}; ob._paso='az2';");
    w.azPaso('ob','min',1); w.azPaso('ob','min',1); w.azPaso('ob','min',1);
    const a=w.eval('ob.azar.min')===6 && w.eval('ob.azar.max')===6;
    w.azPaso('ob','max',-1);
    const b=w.eval('ob.azar.min')===5 && w.eval('ob.azar.max')===5;
    w.eval("ob.azar.fin=600;"); w.azPaso('ob','max',1);   // 1 h: caben 5
    const c=w.eval('ob.azar.max')===5 && d.getElementById('main').innerHTML.includes(w.t('az_cap').replace('{n}',5).replace('{s}',13));
    return a && b && c;
  })());
  ok('bienvenida: la separación mínima se elige y ajusta lo que cabe', (function(){
    w.eval("ob.azar={on:false,ini:540,fin:600,min:4,max:5,sep:13,excl:[]}; ob._paso='az2';");
    w.azSepFijar('ob', '30');                       // 1 h con 30 min: caben 3
    const a=w.eval('ob.azar.sep')===30 && w.eval('ob.azar.max')===3 && w.eval('ob.azar.min')===3;
    w.azSep('ob', 1);
    const b=w.eval('ob.azar.sep')===31 && d.querySelector('#main input.numsep').value==='31';
    w.azSepFijar('ob', '999'); const c=w.eval('ob.azar.sep')===240;
    w.azSepFijar('ob', 'abc'); const e=w.eval('ob.azar.sep')===13;
    w.eval("ob.azar.fin=1260;");
    return a && b && c && e;
  })());
  ok('bienvenida: sin categorías no se puede seguir', (function(){
    w.eval("ob.azar.excl=catPairs().map(c=>c.id);"); w.renderOnboarding('az3');
    const r=d.querySelector('#main .btn.primary').disabled && d.getElementById('main').innerHTML.includes(w.t('az_cat_none'));
    w.eval("ob.azar.excl=[];"); return r;
  })());
  ok('bienvenida: personalizado explica y va directo a los avisos', (function(){
    w.eval("ob.modo='propio';"); w.renderOnboarding('pr');
    const h=d.getElementById('main').innerHTML;
    const r=h.includes(w.t('ob_pr_txt')) && d.querySelectorAll('#main .progress span').length===3;
    d.querySelector('#main .btn.primary').click();
    return r && w.eval('ob._paso')===3 && d.querySelector('#main .btn.ghost.small').getAttribute('onclick').includes('pr');
  })());
  ok('bienvenida: la pantalla de avisos sigue siendo la última', (function(){
    w.eval("ob.modo='azar'"); w.renderOnboarding(3);
    const h=d.getElementById('main').innerHTML;
    return h.includes(w.t('ob_rem_title')) && h.includes('toggleNotif') && h.includes('finishOnboarding()');
  })());
  ok('bienvenida: al terminar en modo azar, se guarda solo ese modo', (function(){
    w.eval("ob.modo='azar'; ob.azar={on:false,ini:600,fin:1200,min:2,max:4,excl:['psicomagia']};");
    w.finishOnboarding();
    const c=w.eval('cfg');
    const r=c.patron===false && c.azar.on===true && c.azar.ini===600 && c.azar.min===2 && c.azar.max===4
      && c.azar.excl.join()==='psicomagia' && c.v===w.eval('CFG_VERSION') && JSON.parse(w.localStorage.getItem('mpt_cfg')).azar.on===true;
    const n=w.eval('dayState.plan.filter(s=>!s.ev).length');
    // la configuración nueva tiene todos los valores por defecto, como una migrada
    const completa=c.langBiblio==='es' && c.constNo===undefined && c.soloEventos===undefined && !!c.constSem && c.visDia===false;
    restaurar(); return r && n>=2 && n<=4 && completa;
  })());
  ok('bienvenida: personalizado abre el primer momento en Ajustes', (function(){
    w.eval("ob.modo='propio';");
    w.finishOnboarding();
    const r=w.eval('cfg.patron')===false && w.eval('cfg.azar.on')===false && w.eval('tab')==='set' && !!d.getElementById('ev_h')
      && !d.getElementById('modal').classList.contains('hidden');
    w.closeModal(); w.eval("ob.modo='patron'"); restaurar(); return r;
  })());
  // ---------- Ajustes ----------
  w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
  let aj2=d.getElementById('main').innerHTML;
  ok('Ajustes: el patrón tiene su interruptor, encendido', aj2.includes('patronToggle(this.checked)') && aj2.includes(w.t('pt_first_hour')));
  ok('Ajustes: «Al azar» va al final, tras los momentos propios', (function(){
    const iMom=aj2.indexOf(w.t('pt_moments_label')), iCrear=aj2.indexOf("openEventForm()\">"), iAz=aj2.indexOf(w.t('pt_az_label'));
    const finSec=aj2.indexOf('data-card="share"');
    // el único contador con el azar apagado es el de los días libres
    return iMom>0 && iCrear>iMom && iAz>iCrear && (finSec<0 || iAz<finSec) && aj2.includes('azToggle(this.checked)') && d.querySelectorAll('#main .contador').length===2;
  })());
  ok('Ajustes: ya no existe «solo mis momentos»', !aj2.includes('soloEventos') && w.t('pt_only_own')==='pt_only_own');
  ok('Ajustes: «Prácticas propuestas», con sus títulos: Patrón estándar, Momentos propios, Al azar, Abrir y cerrar el día y Días libres', (function(){
    w.eval('setCollapsed={}'); w.renderSet();
    const h=d.getElementById('main').innerHTML;
    const tit=[...d.querySelectorAll('#main h3.modotit')].map(x=>x.textContent.trim());
    return w.t('set_pattern')==='Prácticas propuestas' && h.includes('>'+w.t('set_pattern')+' <')
      && JSON.stringify(tit)===JSON.stringify(['🎵 Despertar con música','🕐 Patrón estándar','✍️ Momentos propios','🎲 Al azar','🌅 Abrir y cerrar el día','🏖️ Días libres'])
      && h.includes('Prácticas de la biblioteca o creadas por ti');
  })());
  ok('Ajustes: con el azar activo aparecen franja, cantidad y categorías', (function(){
    w.azToggle(true); aj2=d.getElementById('main').innerHTML;
    const r=w.eval('cfg.azar.on')===true && aj2.includes("azHora('cfg','ini'") && d.querySelectorAll('#main .contador').length===5
      && aj2.includes("azSepFijar('cfg', this.value)")
      && aj2.includes('id="az_sum_cfg"') && aj2.includes(w.t('st_az'));
    restaurar(); return r;
  })());
  ok('Ajustes: con el patrón apagado se ocultan sus opciones', (function(){
    w.patronToggle(false); const h=d.getElementById('main').innerHTML;
    const r=!h.includes(w.t('pt_first_hour')) && h.includes(w.t('pt_pat_off')) && h.includes(w.t('st_pat_off'));
    restaurar(); return r;
  })());
  ok('Ajustes: avisa si no se va a proponer nada', (function(){
    w.eval("userEvents=[]; cfg.azar.on=false;"); w.patronToggle(false);
    const r=d.getElementById('main').innerHTML.includes(w.t('pt_nothing'));
    w.eval("cfg.azar={on:true,ini:540,fin:1260,min:2,max:3,excl:[]};"); w.applyCfg();
    const r2=!d.getElementById('main').innerHTML.includes(w.t('pt_nothing'));
    restaurar(); return r && r2;
  })());
  ok('diagnóstico: dice qué modos hay activos', (await w.bloqueDiagnostico()).includes(w.t('dv_modes')+': '+w.t('dv_m_pat')+' ✓'));
  ok('saneado: los modos se conservan y se corrigen', (function(){
    const c=w.sanearCfg({startH:8,startM:0,freq:2,span:12,patron:false,azar:{on:1,ini:9999,fin:'x',min:30,max:2,excl:['a',7,'<b>'.repeat(40)]}});
    return c.patron===false && c.azar.on===true && c.azar.ini===540 && c.azar.fin===1260 && c.azar.max===2 && c.azar.min===2 && c.azar.excl.join()==='a';
  })());
  ok('saneado: separación del azar, constelaciones por filas y la marca de Profundizar', (function(){
    const c=w.sanearCfg({startH:8,startM:0,freq:2,span:12,azar:{on:true,ini:540,fin:1260,min:2,max:3,sep:9999},
      constSem:{on:true,filas:[{d:9,h:-5,pid:'<img src=x onerror=alert(1)>'},{d:3,h:600,pid:'p039'},null,'x'].concat(Array(10).fill({d:1,h:60,pid:null}))}});
    const viejo=w.sanearCfg({startH:8,startM:0,freq:2,span:12,constSem:{on:true,dias:[1,9],horas:[600]}});
    const ev=w.sanearEvento({id:'e1',pid:'p039',title:'x',time:600,rep:'daily',prof:'sí'});
    return c.azar.sep===13 && c.constSem.filas.length===7 && c.constSem.filas[0].d===1 && c.constSem.filas[0].h===1260 && c.constSem.filas[0].pid===null
      && c.constSem.filas[1].pid==='p039' && JSON.stringify(viejo.constSem)==='{"on":true,"dias":[1],"horas":[600]}' && ev.prof===true
      && w.sanearEvento({id:'e2',pid:'p039',title:'x',time:600,rep:'daily'}).prof===undefined;
  })());
  ok('diagnóstico: el azar dice también su separación', (function(){
    w.eval("cfg.azar={on:true,ini:540,fin:1260,min:2,max:3,sep:21,excl:[]};");
    const r=w.modosTxt().includes('(2–3, 09:00–21:00, 21 min)');
    restaurar(); return r;
  })());
  ok('bienvenida: los modos se llaman como en Ajustes', (function(){
    w.renderOnboarding('modo');
    const nombres=[...d.querySelectorAll('#main button.modo b')].map(b=>b.textContent.trim());
    return JSON.stringify(nombres)===JSON.stringify(['🕐 Patrón estándar','🎲 Al azar','✍️ Momentos propios','🌅 Abrir y cerrar el día'])
      && w.t('ob_mode_sub').includes('Prácticas propuestas') && w.t('ob_pr_next').includes('Prácticas propuestas');
  })());
  // ---------- 3.97: archivos por ZIP ----------
  const zlib=require('zlib');
  // ZIP de prueba: [{nombre, datos, deflate, crudo (bytes del nombre sin marca UTF-8)}]
  const zipDe=arch=>{
    const partes=[], cd=[]; let ofs=0;
    arch.forEach(a=>{
      const nombre=a.crudo || Buffer.from(a.nombre,'utf8'), flags=a.crudo?0:0x800, met=a.deflate?8:0;
      const comp=a.deflate?zlib.deflateRawSync(a.datos):a.datos;
      const loc=Buffer.alloc(30); loc.writeUInt32LE(0x04034b50,0); loc.writeUInt16LE(20,4); loc.writeUInt16LE(flags,6); loc.writeUInt16LE(met,8);
      loc.writeUInt32LE(comp.length,18); loc.writeUInt32LE(a.datos.length,22); loc.writeUInt16LE(nombre.length,26);
      const c=Buffer.alloc(46); c.writeUInt32LE(0x02014b50,0); c.writeUInt16LE(20,4); c.writeUInt16LE(20,6); c.writeUInt16LE(flags,8); c.writeUInt16LE(met,10);
      c.writeUInt32LE(comp.length,20); c.writeUInt32LE(a.datos.length,24); c.writeUInt16LE(nombre.length,28); c.writeUInt32LE(ofs,42);
      cd.push(Buffer.concat([c,nombre]));
      const b=Buffer.concat([loc,nombre,comp]); partes.push(b); ofs+=b.length;
    });
    const cdb=Buffer.concat(cd), e=Buffer.alloc(22);
    e.writeUInt32LE(0x06054b50,0); e.writeUInt16LE(arch.length,8); e.writeUInt16LE(arch.length,10); e.writeUInt32LE(cdb.length,12); e.writeUInt32LE(ofs,16);
    return Buffer.concat([...partes, cdb, e]);
  };
  ok('zip: el .docx de la plantilla se sigue leyendo', await (async()=>{
    const txt=await w.docxToText(w.plantillaDocxBytes().buffer);
    return txt.includes(w.t('fmt_title').trim());
  })());
  ok('zip: lee un .docx comprimido (deflate)', await (async()=>{
    const z=zipDe([{nombre:'word/document.xml', datos:Buffer.from('<w:document><w:p><w:r><w:t>Hola &amp; adiós</w:t></w:r></w:p></w:document>'), deflate:true}]);
    return (await w.docxToText(z.buffer.slice(z.byteOffset, z.byteOffset+z.length))).trim()==='Hola & adiós';
  })());
  ok('zip: nombres de Windows sin UTF-8 (página 850) y campo Unicode', (function(){
    const cp=w.zipNombre(new Uint8Array([0x52,0x65,0x73,0x70,0x69,0x72,0x61,0x63,0x69,0xA2,0x6E]), 0, new Uint8Array(0));
    const u=Buffer.from('Meditación','utf8'), ex=Buffer.alloc(9+u.length);
    ex.writeUInt16LE(0x7075,0); ex.writeUInt16LE(5+u.length,2); ex[4]=1; u.copy(ex,9);
    const uni=w.zipNombre(new Uint8Array([0x4d,0x3f]), 0, new Uint8Array(ex));
    return cp==='Respiración' && uni==='Meditación';
  })());
  ok('zip: el título se compara sin tildes, mayúsculas ni signos', w.normTitulo('¿Quién SOY? · Respiración-consciente')==='quien soy respiracion consciente'
    && w.normTitulo('Привет, мир')==='привет мир');
  {
    const pidL=w.eval("PRACTICES.find(p=>/[áéíóú]/.test(p.title) && ALL().filter(q=>normTitulo(q.title)===normTitulo(p.title)).length===1).id");
    const titL=w.eval("byId('"+pidL+"').title");
    w.eval("userLib.push({id:'u97001', cat:'Mías', title:'Mi práctica: luz', text:'x'}); libCacheDirty();");
    const sinTildes=titL.normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[?¿:]/g,'');
    const audio=Buffer.alloc(5000, 7);
    const z=zipDe([
      {nombre:'carpeta/'+sinTildes+'.mp3', datos:audio, deflate:true},
      {nombre:'mi practica luz.txt', datos:Buffer.from('nota')},
      {nombre:titL+'.jpg', datos:Buffer.from('jpg')},
      {nombre:'Nada que ver.png', datos:Buffer.from('x')},
      {nombre:'__MACOSX/._basura.mp3', datos:Buffer.from('x')}]);
    w.eval("adjLibreria={}; LS.set('mpt_adjlib',{});");
    await w.subirPracticas([new w.File([z], 'archivos.zip', {type:'application/zip'})]);
    const modal=d.getElementById('modalContent').innerHTML;
    ok('zip: empareja por título y avisa de lo que no encaja', w.eval('_zip.va.length')===2
      && modal.includes('Nada que ver.png') && modal.includes(w.t('zip_nomatch').replace('{n}',1))
      && modal.includes(w.t('zip_dup').replace('{n}',1)) && !modal.includes('basura')
      && modal.includes(w.t('zip_apply').replace('{n}',2)));
    await w.aplicarZip();
    const fl=w.eval("adjLibreria['"+pidL+"']"), fp=w.eval("userLib.find(p=>p.id==='u97001').adj");
    const blobL=w.eval("_adjMem.get(adjLibreria['"+pidL+"'].id)");
    ok('zip: guarda cada archivo en su práctica (biblioteca y propia)', !!fl && fl.tipo==='audio' && fl.mime==='audio/mpeg'
      && fl.nombre===sinTildes+'.mp3' && !!blobL && blobL.size===audio.length
      && !!fp && fp.tipo==='text' && JSON.parse(w.localStorage.getItem('mpt_adjlib'))[pidL].id===fl.id
      && JSON.parse(w.localStorage.getItem('mpt_userlib')).find(p=>p.id==='u97001').adj.id===fp.id);
    ok('zip: cuenta en las métricas', w.eval("stats.days[todayStr()].u.zip")===2);
    ok('subir: un solo botón de archivos en el formulario y sin el enlace del ZIP', (function(){
      w.gotoTab('lib'); const enLib=d.getElementById('main').innerHTML.includes('abrirZipInfo');
      w.openAddForm(); const f=d.getElementById('np_file'), m=d.getElementById('modalContent').innerHTML;
      const botones=d.querySelectorAll('#modalContent input[type=file]').length;
      w.closeModal(); return !enLib && !!f && f.multiple && botones===1 && m.includes(w.t('na_files_many')) && !m.includes('abrirZipInfo');
    })());
    ok('subir: un archivo suelto va con la práctica; un documento de prácticas, a la subida', await (async()=>{
      w.openAddForm();
      await w.formArchivos([new w.File(['hola'], 'nota.txt', {type:'text/plain'})]);
      const adj=w.eval('_evAdj.nuevo && _evAdj.nuevo.name')==='nota.txt' && d.getElementById('ev_adj_info').innerHTML.includes('nota.txt');
      const doc=new w.File([w.t('fmt_title')+' Paseo 406\n'+w.t('fmt_cat')+' Mías\n'+w.t('fmt_text')+'\nCaminar.\n'], 'p.txt', {type:'text/plain'});
      const conf=w.confirm; w.confirm=()=>false;
      await w.formArchivos([doc]); w.confirm=conf;
      const creada=!!w.eval("userLib.find(p=>p.title==='Paseo 406')");
      w.eval("userLib=userLib.filter(p=>p.title!=='Paseo 406'); LS.set('mpt_userlib',userLib); libCacheDirty();"); w.closeModal();
      return adj && creada;
    })());
    ok('subir: documento y archivo juntos crean la práctica con su archivo', await (async()=>{
      const doc=new w.File([w.t('fmt_title')+' Paseo de prueba 97\n'+w.t('fmt_cat')+' Mías\n'+w.t('fmt_text')+'\nCaminar despacio.\n'], 'practicas.txt', {type:'text/plain'});
      const img=new w.File([new Uint8Array([1,2,3,4])], 'Paseo de prueba 97.jpg', {type:'image/jpeg'});
      const conf=w.confirm; w.confirm=()=>false;
      await w.subirPracticas([doc, img]);
      const p=w.eval("userLib.find(p=>p.title==='Paseo de prueba 97')");
      const ok1=!!p && w.eval('_zip.va.length')===1 && d.getElementById('modalContent').innerHTML.includes('Paseo de prueba 97.jpg');
      await w.aplicarZip(); w.confirm=conf;
      const p2=w.eval("userLib.find(p=>p.title==='Paseo de prueba 97')");
      w.eval("userLib=userLib.filter(p=>p.title!=='Paseo de prueba 97'); LS.set('mpt_userlib',userLib); libCacheDirty();");
      return ok1 && p2.adj && p2.adj.tipo==='image';
    })());
    ok('editar: una práctica propia se cambia en su sitio', (function(){
      w.eval("userLib.push({id:'u97002', cat:'Mías', title:'Antes', text:'texto viejo'}); libCacheDirty();");
      w.openAddForm(null,'u97002');
      const pre=d.getElementById('np_t').value==='Antes' && d.getElementById('np_x').value==='texto viejo' && !d.getElementById('np_file').multiple;
      d.getElementById('np_t').value='Después'; d.getElementById('np_x').value='texto nuevo';
      const n0=w.eval('userLib.length'); w.saveUserPractice();
      const p=w.eval("userLib.find(p=>p.id==='u97002')");
      const ok=pre && w.eval('userLib.length')===n0 && p.title==='Después' && p.text==='texto nuevo';
      w.eval("expandedLib=new Set(); userLib=userLib.filter(p=>p.id!=='u97002'); LS.set('mpt_userlib',userLib); libCacheDirty();");
      return ok;
    })());
    // ---------- 3.97: métricas ----------
    ok('métricas: origen de cada práctica hecha', (function(){
      w.eval("userEvents.push({id:'e97p', pid:'p002', prof:true, h:600}, {id:'e97o', pid:'p002', h:600})");
      const r=w.origenStat({ev:'e97p'})==='prof' && w.origenStat({ev:'e97o'})==='own' && w.origenStat({cs:true})==='csem'
        && w.origenStat({az:true})==='az' && w.origenStat({pid:'p002'})==='pat' && w.origenStat(null)==='fuera';
      w.eval("userEvents=userEvents.filter(e=>!e.id.startsWith('e97'))"); return r;
    })());
    ok('métricas: marcar y desmarcar cuentan por origen y por hora', (function(){
      const d0=w.eval("JSON.stringify(stats.days[todayStr()])");
      w.statDone(true,'p002',false,'az'); w.statDone(true,'p003',true,'csem');
      const dd=w.eval("stats.days[todayStr()]");
      const r1=dd.org.az>=1 && dd.org.csem>=1 && dd.hh[new w.Date().getHours()]>=2;
      w.statDone(false,'p003',true,'csem');
      const r2=w.eval("stats.days[todayStr()].org.csem||0")===(JSON.parse(d0).org.csem||0);
      return r1 && r2;
    })());
    ok('métricas: las constelaciones de la semana se marcan como tales', (function(){
      const c0=w.eval('JSON.stringify(cfg)');
      const dia=new w.Date().getDay();
      w.eval("cfg.patron=true; cfg.constNo=false; cfg.constSem={on:true, filas:[{d:"+dia+", h:777, pid:null}]};");
      const e=w.buildDayEntries(w.eval("todayStr()")).find(x=>x.time===777);
      w.eval('cfg='+c0); return !!e && e.cs===true;
    })());
    ok('métricas: se guardan las propuestas del día', (function(){
      w.rebuildToday();
      return w.eval("stats.days[todayStr()].prop")===w.eval("dayState.plan.filter(s=>s.pid).length");
    })());
    ok('métricas: el correo no lleva títulos propios ni nombres de archivo', (function(){
      w.statDiscard('u97001'); w.statDiscard('p002'); w.statDone(true,'u97001',true,'fuera');
      const c=w.cuerpoMetricas(), r=w.statsResumen();
      return !c.includes('Mi práctica') && !c.includes('Mías') && !c.includes('.mp3') && !c.includes('.txt')
        && !r.topCamb.some(x=>x.t.includes('Mi práctica')) && r.topCamb.some(x=>x.t===w.eval("byId('p002').title"))
        && c.includes(w.t('mx_own_bucket'));
    })());
    ok('métricas: el correo trae lo nuevo', (function(){
      w.statUso('qwen');
      const c=w.cuerpoMetricas();
      return c.includes(w.t('mx_version')+' '+w.eval('APP_VERSION')) && c.includes(w.t('mx_by_origin')) && c.includes(w.t('mx_rate'))
        && c.includes(w.t('mx_f_qwen')+' 1') && c.includes(w.t('mx_f_zip')+' 3') && c.includes(w.t('mx_adj')+' 2')
        && c.includes(w.t('mx_csem')) && c.includes(w.t('mx_streak')) && c.includes(w.t('mx_privacy'));
    })());
    ok('métricas: el saneado conserva lo nuevo y tira lo desconocido', (function(){
      const o=w.sanearStats({days:{'2026-08-29':{h:1, ps:[], pv:0, hor:{}, camb:{}, extra:0,
        org:{az:2, raro:5}, hh:{'9':1, '30':4, 'x':1}, u:{zip:3, mal:1}, prop:6}}});
      const d1=o.days['2026-08-29'];
      return d1.org.az===2 && !('raro' in d1.org) && d1.hh['9']===1 && !('30' in d1.hh) && !('x' in d1.hh)
        && d1.u.zip===3 && !('mal' in d1.u) && d1.prop===6;
    })());
    ok('métricas: Ajustes muestra cumplimiento y origen', (function(){
      w.eval("setCollapsed={stats:false}"); w.gotoTab('set'); w.renderSet();
      const h=d.getElementById('main').innerHTML; return h.includes(w.t('mx_rate')) && h.includes(w.t('mx_by_origin'));
    })());
    ok('privacidad: dice qué métricas se envían', w.eval("LEGAL_PRIV_ES").includes('uso de cada modo y función') && w.eval("LEGAL_PRIV_EN").includes('each mode and feature'));
    w.eval("userLib=userLib.filter(p=>p.id!=='u97001'); delete adjLibreria['"+pidL+"']; LS.set('mpt_userlib',userLib); LS.set('mpt_adjlib',adjLibreria); libCacheDirty();");
  }
  restaurar(); w.eval('setCollapsed={}'); w.renderSet();
  ok('el .gitignore no deja fuera los iconos (resources/android)', (function(){
    const lineas=fs.readFileSync(require('path').join(entorno.RAIZ,'.gitignore'),'utf8').split('\n').map(l=>l.trim());
    return lineas.includes('/android/') && !lineas.some(l=>/^android\/?$/.test(l));
  })());
  // ================= 4.01: Abrir y cerrar el día, días libres, Perdón Radical y temblor =================
  const conDia=extra=>w.eval("cfg=Object.assign("+cfg0+",{startH:8,startM:0,freq:2,span:12,patron:true,azar:{on:false,ini:540,fin:1260,min:2,max:3,sep:13,excl:[]},constIni:false,constMed:false,constFin:false,constSem:{on:false,filas:[]},visDia:false,catsPref:{},libres:{rangos:[],basicas:0},dia:Object.assign(diaPorDefecto(),{on:true},"+JSON.stringify(extra||{})+")}); userEvents=[]; LS.set('mpt_plans',{});");
  const D='2026-03-10';
  ok('día: el saneado corrige «Abrir y cerrar el día» y los días libres', (function(){
    const c=w.sanearCfg({startH:8,startM:0,freq:2,span:12,dia:{on:1,mModo:'x',mh:99999,dOn:true,dModo:'azar',dCada:40,dN:0,nModo:'ultima',nh:-3},
      libres:{rangos:[{a:'2026-12-24',b:'2026-12-26'},{a:'2026-12-30',b:'2026-12-01'},{a:'<b>',b:'x'},null],basicas:9}});
    return c.dia.on===true && c.dia.mModo==='primera' && c.dia.mh===480 && c.dia.dModo==='azar' && c.dia.dCada===3 && c.dia.dN===2
      && c.dia.nModo==='ultima' && c.dia.nh===1320 && c.libres.rangos.length===1 && c.libres.basicas===0;
  })());
  ok('día: la migración lo añade apagado', (function(){
    w.eval("cfg={startH:8,startM:0,freq:2,span:14,v:11}; migrarCfg();");
    const r=w.eval('cfg.dia.on===false && cfg.dia.mModo==="primera" && cfg.dia.nh===1320 && Array.isArray(cfg.libres.rangos) && cfg.libres.basicas===0 && cfg.v===16 && cfg.momentos===true && cfg.libres.finde===false && cfg.libres.fest.length===0');
    restaurar(); return r;
  })());
  ok('día: la mañana va a la primera práctica y la sustituye; la noche, a su hora', (function(){
    conDia(); const p=plan(D);
    const m=p.filter(e=>e.dm==='m'), n=p.filter(e=>e.dm==='n');
    const r=m.length===1 && m[0].time===480 && m[0].pid==='p209' && !p.some(e=>!e.dm && e.time===480)
      && n.length===1 && n[0].time===1320 && n[0].pid==='p213' && p.length===8;
    restaurar(); return r;
  })());
  ok('día: la noche puede ir a la hora de la última práctica', (function(){
    conDia({nModo:'ultima'}); const p=plan(D);
    const r=p.filter(e=>e.dm==='n')[0].time===1200 && !p.some(e=>!e.dm && e.time===1200) && p.length===7;
    restaurar(); return r;
  })());
  ok('día: el recuerdo de sí cada X horas no pisa otras propuestas', (function(){
    conDia({dOn:true, dModo:'cada', dCada:3}); const p=plan(D);
    const d=p.filter(e=>e.dm==='d'), otras=p.filter(e=>e.dm!=='d');
    const r=d.length>=3 && d.every(x=>x.pid==='p212' && x.time>480 && x.time<1320 && otras.every(o=>Math.abs(o.time-x.time)>=10));
    restaurar(); return r;
  })());
  ok('día: el recuerdo de sí al azar da los que se piden, separados', (function(){
    conDia({dOn:true, dModo:'azar', dN:4}); let r=true;
    for(let k=0;k<10;k++){
      const p=plan(D), d=p.filter(e=>e.dm==='d').map(e=>e.time);
      r = r && d.length===4 && d.every(h=>h>=510 && h<=1290) && d.every((h,i)=>i===0 || h-d[i-1]>=45)
        && d.every(h=>p.filter(e=>e.dm!=='d').every(o=>Math.abs(o.time-h)>=10));
    }
    restaurar(); return r;
  })());
  ok('día: no se pausa con la pausa de la biblioteca', (function(){
    conDia(); w.eval("paused=['p209','p213','p212']");
    const p=plan(D), r=p.some(e=>e.dm==='m' && e.pid==='p209') && p.some(e=>e.dm==='n');
    restaurar(); return r;
  })());
  ok('día: la app no propone sola «Inicio y cierre del día» ni «Cuerpo y temblor»', (function(){
    const ids=w.eval("(function(){ const o=[]; for(let i=0;i<400;i++){ const x=pickRandom([]); if(x) o.push(byId(x).cat); } for(let i=0;i<30;i++) pickPractices(7,[]).forEach(id=>o.push(byId(id).cat)); return o; })()");
    w.eval("cfg.azar={on:true,ini:540,fin:1260,min:5,max:5,sep:13,excl:[]}");
    const az=w.eval("(function(){ const o=[]; for(let i=0;i<30;i++) azarEntradas([]).forEach(e=>o.push(byId(e.pid).cat)); return o; })()");
    const cats=w.eval("azCatsHTML('cfg')");
    restaurar();
    return !ids.concat(az).some(c=>c==='diario' || c==='temblor') && !cats.includes("'diario'") && !cats.includes("'temblor'");
  })());
  ok('día: preguntas que rotan por fecha, dos distintas cada noche', (function(){
    const a=w.preguntasNoche('2026-03-10'), b=w.preguntasNoche('2026-03-10');
    const vistas=new Set(); for(let k=1;k<=24;k++){ const q=w.preguntasNoche('2026-04-'+String(k).padStart(2,'0')); if(q[0]===q[1]) return false; q.forEach(x=>vistas.add(x)); }
    return a.join()===b.join() && vistas.size===12 && w.eval("DIA_ES.noche.length===12 && DIA_EN.noche.length===12 && DIA_ES.mananaRota.length===5")
      && w.preguntaRota('2026-03-10')!==w.preguntaRota('2026-03-11') && w.eval("DIA_ES.mananaRota[2].includes('y/o')");
  })());
  ok('día: la Agenda muestra el bloque; lo escrito por la mañana sale por la noche', (function(){
    conDia({mModo:'hora', mh:5, nModo:'hora', nh:1435}); w.eval('dayState=null'); w.gotoTab('home'); w.renderHome();
    const im=w.eval("dayState.plan.findIndex(s=>s.dm==='m')"), iN=w.eval("dayState.plan.findIndex(s=>s.dm==='n')");
    w.eval('expandedSlots.add('+im+'); expandedSlots.add('+iN+'); showDay=true; showPast=true; renderHome()');
    const h1=d.getElementById('main').innerHTML;
    const r1=h1.includes(w.t('dia_m_tit')) && h1.includes(w.t('hm_dia')) && !!d.getElementById('dia_resp')
      && h1.includes(w.esc(w.preguntaRota(w.eval('todayStr()'))));
    w.diarioGuardar(w.eval('todayStr()'), 'Llamar a mi madre <b>');
    w.renderHome(); const h2=d.getElementById('main').innerHTML;
    const r2=h2.includes('Llamar a mi madre &lt;b&gt;') && h2.includes(w.t('dia_resp_noche')) && h2.includes(w.t('dia_noche_preg'));
    const r3=w.entradaAviso({dm:'m'}).startsWith(w.t('dia_m_tit')) && w.entradaAviso({dm:'d'}).startsWith(w.t('dia_d_tit'));
    w.diarioGuardar(w.eval('todayStr()'), ''); restaurar(); w.eval('dayState=null'); w.renderHome();
    return r1 && r2 && r3;
  })());
  ok('día: «hecha» antes de hora no cambia el bloque por otra práctica', (function(){
    conDia({mModo:'hora', mh:1436, nModo:'hora', nh:1437}); w.eval('dayState=null; ensureDayPlan()');
    const i=w.eval("dayState.plan.findIndex(s=>s.dm==='n')"); w.toggleDone(i);
    const s2=w.eval('dayState.plan['+i+']'); const r=s2.dm==='n' && s2.pid==='p213' && s2.done===true;
    restaurar(); w.eval('dayState=null'); return r;
  })());
  ok('día: el diario se guarda saneado en la copia', (function(){
    const c=w.sanearCopia({mpt_diario:JSON.stringify({'2026-03-10':{m:'hola'},'x':{m:'no'},'2026-03-11':{m:5},'2026-03-12':{m:'a'.repeat(3000)}})});
    return c && Object.keys(c.mpt_diario).join()==='2026-03-10,2026-03-12' && c.mpt_diario['2026-03-12'].m.length===2000;
  })());
  ok('días libres: sin patrón ni azar; lo fijado a mano y el modo del día siguen', (function(){
    conDia(); w.eval("cfg.azar.on=true; cfg.libres={rangos:[{a:'2026-03-09',b:'2026-03-11'}],basicas:0}; userEvents=[sanearEvento({id:'e9',pid:'p039',title:'x',time:700,rep:'daily',startY:2026,startM:1,startD:1})]");
    const p=plan(D), fuera=plan('2026-03-12');
    const r=p.length===3 && p.some(e=>e.ev==='e9') && p.filter(e=>e.dm).length===2 && fuera.some(e=>e.az) && w.esDiaLibre(D) && !w.esDiaLibre('2026-03-12');
    w.eval("cfg.dia.on=false; cfg.azar.on=false; cfg.libres.basicas=2; userEvents=[]");
    const b=plan(D), r2=b.length===2 && b[0].time===480 && b[1].time===1200;
    restaurar(); return r && r2;
  })());
  ok('días libres: se añaden y se quitan desde Ajustes', (function(){
    w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
    const hoy=w.eval('todayStr()');
    d.getElementById('lb_a').value=hoy; d.getElementById('lb_b').value=hoy; w.libreAnadir();
    const r1=w.eval('cfg.libres.rangos.length')===1 && w.esDiaLibre(hoy) && d.getElementById('main').innerHTML.includes('libreQuitar(0)');
    w.libreQuitar(0); const r2=w.eval('cfg.libres.rangos.length')===0;
    restaurar(); return r1 && r2;
  })());
  ok('Agenda: origen de Abrir y cerrar el día y de Físico, y resto de la semana', (function(){
    const ev=w.eval("userEvents"); w.eval("userEvents=[{id:'ef',pid:'p039',fis:true,title:'x',time:600,rep:'daily',startY:2026,startM:1,startD:1}]");
    const r1=w.origenTxt({dm:'n'})===w.t('hm_dia') && w.origenTxt({ev:'ef'})===w.t('hm_fis') && w.origenStat({dm:'m'})==='dia' && w.origenStat({ev:'ef'})==='fis';
    w.eval('userEvents='+JSON.stringify(ev));
    w.gotoTab('home'); w.eval('showWeek=true; weekOpen=new Set(semanaDias()); renderHome()');
    const h=d.getElementById('main').innerHTML;
    const r2=h.includes(w.t('h_week')) && d.querySelectorAll('#main [data-sem]').length===5;
    w.eval('showWeek=false; weekOpen=new Set()'); w.renderHome();
    return r1 && r2;
  })());
  ok('biblioteca: Perdón Radical enlaza sus PDF y el temblor lleva su aviso', (function(){
    const bid=id=>w.eval('byId('+JSON.stringify(id)+')');
    const pr=['p216','p217','p218','p219'].map(bid);
    const r1=pr.every(p=>p.cat==='introspeccion' && /^https:\/\/perdonradical\.es\//.test(p.link));
    const tre=w.eval("PRACTICES_ES.filter(p=>p.cat==='temblor')");
    w.renderFullPractice('p226','lib'); const h=d.getElementById('main').innerHTML;
    const r2=tre.length===7 && tre.every(p=>p.link==='https://treglobal.org/about/') && h.includes(w.t('legal_tre')) && !w.avisoPractica(bid('p216'));
    const r3=w.eval("PRACTICES_ES.filter(p=>p.cat==='diario').length")===7 && bid('p214').text.includes('rechazas de otros está dentro de ti') && !bid('p214').text.includes('si te molesta')
      // mismo orden que la infografía (hoja 4): 1 afecta, 2 molesta, 3 gusta, 4 proyección; y las preguntas, una por punto
      && /1\. Lo que otros[\s\S]*2\. Todo lo que te molesta[\s\S]*3\. Todo lo que te gusta[\s\S]*4\. Todo lo que experimentas[\s\S]*1\. ¿Qué me ha afectado[\s\S]*2\. ¿Qué me ha molestado[\s\S]*3\. ¿Qué he admirado[\s\S]*4\. ¿Qué creencia/.test(bid('p214').text)
      && w.eval('NOVENO_QS_ES').find(e=>e.a==='Lao Tsé').c.includes('Tao Te King');
    w.gotoTab('home'); return r1 && r2 && r3;
  })());
  ok('bienvenida: «Abrir y cerrar el día» se suma con su propio paso', (function(){
    w.eval("ob.modo='patron'; ob.dia=true");
    const f=w.eval('JSON.stringify(obFlujo())');
    w.renderOnboarding('dia'); const h=d.getElementById('main').innerHTML;
    w.eval("ob.dia=false"); w.renderOnboarding('modo');
    return f==='["modo",0,1,2,"dia",3]' && h.includes(w.esc(w.eval('DIA_ES.presentacion'))) && h.includes("diaSet('ob','mModo'");
  })());
  ok('métricas: el día y los días libres cuentan, nunca el texto', (function(){
    w.diarioGuardar('2026-03-10','secreto'); const m=w.cuerpoMetricas(); w.diarioGuardar('2026-03-10','');
    return !m.includes('secreto') && m.includes(w.t('mx_diary')) && m.includes(w.t('mx_f_dia')) && w.modosTxt().includes(w.t('dv_m_dia'));
  })());
  // ================= 4.06 =================
  ok('recuerdo de sí: hasta 99 avisos al azar, y el saneado los respeta', (function(){
    conDia({dOn:true, dModo:'azar', dN:99}); const p=plan(D), d=p.filter(e=>e.dm==='d');
    const r=d.length===99 && new Set(d.map(e=>e.time)).size===99;
    restaurar();
    const c=w.sanearCfg({startH:8,startM:0,freq:2,span:12,dia:{dN:99}}), c2=w.sanearCfg({startH:8,startM:0,freq:2,span:12,dia:{dN:150}});
    return r && c.dia.dN===99 && c2.dia.dN===2 && w.eval('DIA_N_MAX')===99;
  })());
  ok('recuerdo de sí: sin cajas ni horas en la Agenda, solo hechos sobre el total', (function(){
    conDia({dOn:true, dModo:'cada', dCada:2, mModo:'hora', mh:1, nModo:'hora', nh:1430}); w.eval('dayState=null; showDay=true; showPast=true; showNextDay=true; showWeek=true; weekOpen=new Set(semanaDias())'); w.gotoTab('home'); w.renderHome();
    const plan0=w.eval('dayState.plan'), d=plan0.filter(s=>s.dm==='d');
    const h=d.map(s=>w.eval('fmtT('+s.time+')'));
    const main=d.length ? w.document.getElementById('main') : null;
    const txt=main ? main.innerHTML : '';
    const sinCaja=!txt.includes('<h4>'+w.t('dia_d_tit')+'</h4>');
    const linea=txt.includes(w.t('dia_rec_hoy').replace('{h}',0).replace('{k}',d.length));
    // el aviso tocado cuenta como hecho (el último pendiente cuya hora ya ha llegado)
    const k=w.eval("(function(){ let r=-1; dayState.plan.forEach((s,i)=>{ if(s.dm==='d' && eff(s)<=nowMins()) r=i; }); return r; })()");
    let hecho=true;
    if(k>=0){ w.eval("pendingOpen='p212'"); w.tryOpenPending(); hecho=w.eval('dayState.plan['+k+'].done')===true && w.document.getElementById('main').innerHTML.includes(w.t('dia_rec_hoy').replace('{h}',1).replace('{k}',d.length)); }
    const res=w.diaResumenHoy();
    const resumen=res.includes(w.t('a_las').replace('{h}','')) && !h.some(x=>res.includes(x)) && res.includes(String(d.length));
    restaurar(); w.eval('dayState=null; showWeek=false; weekOpen=new Set()'); w.renderHome();
    return d.length>0 && sinCaja && linea && hecho && resumen;
  })());
  ok('recuerdo de sí: el calendario no lo apunta', /sl\.dm==='d'\) return/.test(require('fs').readFileSync(require('path').join(__dirname,'..','..','www','js','calendario.js'),'utf8')));
  ok('momentos propios: apagados quedan en pausa (Físico sigue)', (function(){
    conDia(); w.eval("cfg.dia.on=false; userEvents=[sanearEvento({id:'e406',pid:'p039',title:'x',time:700,rep:'daily',startY:2026,startM:1,startD:1}), sanearEvento({id:'e406f',pid:'p039',fis:true,title:'f',time:900,rep:'daily',startY:2026,startM:1,startD:1})]");
    const on=plan(D); w.eval('cfg.momentos=false'); const off=plan(D);
    w.eval("setCollapsed={}"); w.gotoTab('set'); w.renderSet(); const aj=d.getElementById('main').innerHTML;
    const r=on.some(e=>e.ev==='e406') && !off.some(e=>e.ev==='e406') && off.some(e=>e.ev==='e406f')
      && aj.includes('momToggle(this.checked)') && aj.includes(w.t('pt_moments_off')) && w.eval('userEvents.length')===2;
    restaurar(); w.gotoTab('home'); return r;
  })());
  ok('días libres: fines de semana, festivos nacionales y el próximo fin de semana', (function(){
    const pas=w.eval('dateStrOf(pascua(2027))'), vs=w.fechaFestivo('vsanto', 2027);
    conDia(); w.eval("cfg.dia.on=false; cfg.libres={rangos:[],basicas:0,finde:true,fest:['vsanto','navidad']}");
    const r=pas==='2027-03-28' && vs==='2027-03-26' && w.eval('dateStrOf(pascua(2026))')==='2026-04-05'
      && w.festivoDe('2027-03-26')==='vsanto' && w.festivoDe('2026-12-08')==='inmaculada' && w.festivoDe('2026-12-09')===null
      && w.esDiaLibre('2027-03-26') && w.esDiaLibre('2026-12-25') && !w.esDiaLibre('2026-12-08')
      && w.esDiaLibre('2026-12-12') && w.esDiaLibre('2026-12-13') && !w.esDiaLibre('2026-12-14')
      && plan('2026-12-12').length===0 && plan('2026-12-14').length>0;
    w.eval("cfg.libres.finde=false"); w.libreProximoFinde();
    const rg=w.eval('cfg.libres.rangos[0]'), sab=new Date(rg.a+'T12:00:00'), dom=new Date(rg.b+'T12:00:00');
    const r2=sab.getDay()===6 && dom.getDay()===0 && (dom-sab)<2*864e5 && rg.a>w.eval('todayStr()');
    w.eval("setCollapsed={}"); w.gotoTab('set'); w.renderSet(); const aj=d.getElementById('main').innerHTML;
    const r3=aj.includes("libreFestivo('vsanto'") && aj.includes('libresFinde(this.checked)') && aj.includes('libreProximoFinde()');
    const sc=w.sanearCfg({startH:8,startM:0,freq:2,span:12,libres:{rangos:[],basicas:0,finde:1,fest:['vsanto','<b>',5]}});
    restaurar(); w.gotoTab('home');
    return r && r2 && r3 && sc.libres.finde===true && sc.libres.fest.join()==='vsanto';
  })());
  ok('biblioteca: «Editar» y «Eliminar» juntos en las prácticas propias', (function(){
    w.eval("userLib.push({id:'u40601', cat:'Mías', title:'Propia 406', text:'x'}); libCacheDirty(); expandedPropias=new Set(['u40601']); showPropias=true;");
    w.gotoTab('lib'); w.renderLibList(); const h=d.getElementById('main').innerHTML;
    const i=h.indexOf("openAddForm(null,'u40601')"), j=h.indexOf("delUser('u40601')");
    const r=i>0 && j>i && j-i<400 && w.t('lib_edit_own')==='Editar' && w.t('lib_del_own')==='Eliminar';
    w.eval("userLib=userLib.filter(p=>p.id!=='u40601'); libCacheDirty(); expandedPropias=new Set();"); w.gotoTab('home');
    return r;
  })());
  ok('Físico: «Todo el cuerpo» solo resaltado con todo marcado; texto del peso corporal', (function(){
    const antes=w.eval('JSON.stringify(cuerpo)');
    w.eval("cuerpo=sanearCuerpo({sel:['pecho']})"); w.gotoTab('body'); w.matAbrir('cuerpo');
    const b1=[...d.querySelectorAll('#main button')].find(b=>b.textContent===w.t('cz_all'));
    w.czTodo(true);
    const b2=[...d.querySelectorAll('#main button')].find(b=>b.textContent===w.t('cz_all'));
    const r=b1.classList.contains('ghost') && !b1.classList.contains('gold') && b2.classList.contains('gold') && w.t('cz_intro').includes('peso de tu cuerpo');
    w.eval('cuerpo=sanearCuerpo('+antes+')'); w.gotoTab('home'); return r;
  })());
  ok('Físico: apartados plegables como en el resto de la app (▲/▼, «Plegar todo», «Plegar»)', (function(){
    const antes=w.eval('JSON.stringify(cuerpo)');
    w.eval("cuerpo=sanearCuerpo({sel:['pecho']}); czCollapsed={}"); w.gotoTab('body'); w.matAbrir('cuerpo');
    const ids=[...d.querySelectorAll('#main [data-cz]')].map(e=>e.dataset.cz).join();
    const plegarTodo=[...d.querySelectorAll('#main button')].some(b=>b.textContent===w.t('set_collapse_all'));
    w.czPlegar('plan');
    const plan=d.querySelector('[data-cz="plan"] .czbody'), mapa=d.querySelector('[data-cz="mapa"] .czbody');
    const r1=plan.style.display==='none' && mapa.style.display!=='none';
    w.toggleAllCZ(); const r2=[...d.querySelectorAll('.czbody')].every(e=>e.style.display==='none');
    w.toggleAllCZ(); const r3=[...d.querySelectorAll('.czbody')].every(e=>e.style.display!=='none');
    w.eval("czCollapsed={}; cuerpo=sanearCuerpo("+antes+")"); w.gotoTab('home');
    return ids==='mapa,zonas,plan' && plegarTodo && r1 && r2 && r3;
  })());
  ok('Físico: editar (día, hora, programa, modo) repinta sin saltar a otra parte', (function(){
    const antes=w.eval('JSON.stringify(cuerpo)');
    w.eval("cuerpo=sanearCuerpo({sel:['pecho','gluteos']}); window.__vc=0; window.__vcOrig=verCaja; verCaja=function(){ window.__vc++; };");
    w.gotoTab('body'); w.matAbrir('cuerpo');
    w.czHDia(3); w.czHHora('19:30'); w.czHMisma(false); w.czHHoraDia(3,'20:00'); w.czUsa('db'); w.czProg('foundation-program'); w.czHDia(2); w.czHHora('18:00'); w.czUsa('mw');
    const saltos=w.eval('window.__vc');
    w.eval("verCaja=window.__vcOrig; cuerpo=sanearCuerpo("+antes+")"); w.gotoTab('home');
    return saltos===0;
  })());
  ok('conservarPos devuelve la pantalla a donde estaba tras repintar', (function(){
    // el repintado «pierde» la posición (como hace el navegador al encogerse la página)
    let y=null, pos=437; const sc=w.scrollTo; w.scrollTo=(a,b)=>{ y=b; pos=b; };
    Object.defineProperty(w,'scrollY',{get:()=>pos,configurable:true});
    let llamado=false; w.conservarPos(()=>{ llamado=true; pos=0; });
    delete w.scrollY; w.scrollTo=sc;
    return llamado && y===437;
  })());
  ok('Físico: ya no enlaza al blog de ACSM (retirado de su web, solo en inglés); el calentamiento va a DAREBEE', (function(){
    const antes=w.eval('JSON.stringify(cuerpo)');
    w.eval("cuerpo=sanearCuerpo({sel:['pecho']})"); w.gotoTab('body'); w.matAbrir('cuerpo');
    const h=d.getElementById('main').innerHTML;
    const r=!/acsm/i.test(h) && h.includes('darebee.com/workouts/strength-warmup-workout.html') && w.eval("typeof ACSM_CALENTAR")==='undefined';
    const a=w.eval("enlaceExt('https://x.org','Texto largo de prueba')");
    w.eval('cuerpo=sanearCuerpo('+antes+')'); w.gotoTab('home');
    return r && a.includes('Texto largo de prueba&nbsp;↗');
  })());
  ok('Físico: lleva «Seguir el Noveno Camino» como Agenda, Biblioteca, Noveno y Ajustes', (function(){
    w.gotoTab('body'); w.matAbrir('cuerpo'); const h=d.getElementById('main').innerHTML;
    const r=h.includes(w.t('nc_social')) && h.includes('youtube.com/@elnovenocamino') && h.includes('t.me/elnovenocamino');
    w.gotoTab('home'); return r;
  })());
  ok('Enlaces: sin partir palabras a mitad (nada de word-break:break-all)', (function(){
    const css=fs.readFileSync(require('path').join(__dirname,'../../www/estilos.css'),'utf8');
    const regla=(css.match(/\.plink\{[^}]*\}/)||[''])[0];
    return regla && !/break-all/.test(regla) && /overflow-wrap:\s*break-word/.test(regla);
  })());
  // ================= 4.10 =================
  ok('4.10: «Al menos cuatro tradiciones…» en la bienvenida y en Ajustes, en español y en inglés', (function(){
    const es=w.eval('DIA_ES.presentacion'), en=w.eval('DIA_EN.presentacion');
    w.eval("ob.modo='patron'; ob.dia=true"); w.renderOnboarding('dia'); const hb=d.getElementById('main').innerHTML;
    w.eval("ob.dia=false"); w.renderOnboarding('modo');
    w.eval("cfg.dia=diaPorDefecto(); cfg.dia.on=true;"); w.eval('setCollapsed={}'); w.renderSet(); const ha=d.getElementById('main').innerHTML;
    const r=es.startsWith('Al menos cuatro tradiciones sin contacto entre sí prescriben la misma operación: al final del día,') && en.startsWith('At least four traditions')
      && hb.includes(w.esc(es)) && ha.includes(w.esc(es));
    restaurar(); return r;
  })());
  ok('4.16: «Elige cuándo te llega cada momento» propone antes de despertarse, un buen rato antes de dormir o justo antes de aparcar el móvil, en la bienvenida y en Ajustes; sin «una hora antes de dormir» en «Por la noche»', (function(){
    w.eval("ob.modo='patron'; ob.dia=true"); w.renderOnboarding('dia'); const hb=d.getElementById('main').innerHTML;
    w.eval("ob.dia=false"); w.renderOnboarding('modo');
    w.eval("cfg.dia=diaPorDefecto(); cfg.dia.on=true;"); w.eval('setCollapsed={}'); w.renderSet(); const ha=d.getElementById('main').innerHTML;
    const f=w.t('dia_cuando')+' '+w.t('dia_sug');
    const r=hb.includes(f) && ha.includes(f) && /antes de despertarse y un buen rato antes de ir a dormir, o justo antes de aparcar el móvil hasta el día siguiente/.test(f) && !/una hora antes de dormir/.test(w.t('dia_n_hora'));
    restaurar(); return r;
  })());
  ok('4.10: el patrón y el azar no repiten práctica en un día ni proponen la de un momento propio', (function(){
    w.eval("cfg.patron=true; cfg.freq=1; cfg.span=12; cfg.startH=9; cfg.startM=0; cfg.constIni=false; cfg.constMed=false; cfg.constFin=false; cfg.constSem={on:false,filas:[]}; cfg.azar={on:true,ini:540,fin:1260,min:5,max:8,excl:[]}; cfg.dia=diaPorDefecto(); cfg.dia.on=false; userEvents=[{id:'eR',title:'R',time:600,pid:'p001',rep:'daily',n:2,startY:2026,startM:1,startD:1}]; LS.set('mpt_rot',{}); LS.set('mpt_plans',{});");
    let bien=true, n=0;
    for(let k=0;k<25;k++){
      const f='2026-09-'+String(10+k%20).padStart(2,'0')+(k>=20?'':'');
      const e=plan(f).filter(x=>!x.dm); n+=e.length;
      const pids=e.map(x=>x.pid);
      if(new Set(pids).size!==pids.length) bien=false;
      if(e.filter(x=>x.pid==='p001').length!==1 || !e.find(x=>x.pid==='p001').ev) bien=false;
    }
    restaurar(); w.eval("LS.set('mpt_rot',{})"); return bien && n>200;
  })());
  ok('4.10: rotación 4:1: la práctica propuesta 4 veces se pausa hasta que todas salgan una vez, y entonces se reinicia', (function(){
    const uni=w.eval('rotUniverso()');
    w.eval("LS.set('mpt_rot',{'2026-09-01':['p010'],'2026-09-02':['p010'],'2026-09-03':['p010'],'2026-09-04':['p010']})");
    const pausa=w.eval("rotPausadasDe('2026-09-05')").has('p010') && !w.eval("rotPausadasDe('2026-09-04')").has('p010');
    // en un día en que se la pausa, ni el patrón ni el azar la eligen
    w.eval("rotPausadasAhora=rotPausadasDe('2026-09-05')");
    let sale=false; for(let k=0;k<40 && !sale;k++){ if(w.eval('pickPractices(60,[])').includes('p010')) sale=true; if(w.eval("azarPracticas(60,new Set(),{excl:[]})").includes('p010')) sale=true; }
    // si todas han salido al menos una vez, el recuento empieza de cero
    w.eval("LS.set('mpt_rot',{'2026-09-01':"+JSON.stringify(uni)+",'2026-09-02':['p010']})");
    const c=w.eval("rotCuentas('2026-09-03')"); const reinicio=c.p010===1 && Object.keys(c).length===1;
    w.eval("LS.set('mpt_rot',{'2026-09-01':"+JSON.stringify(uni)+",'2026-09-02':['p010'],'2026-09-03':['p010'],'2026-09-04':['p010'],'2026-09-05':['p010']})");
    const pausada2=w.eval("rotPausadasDe('2026-09-06')").has('p010');
    w.eval("LS.set('mpt_rot',{}); rotPausadasAhora=new Set()");
    return uni.length>100 && pausa && !sale && reinicio && pausada2;
  })());
  ok('4.10: reconstruir un día no lo cuenta dos veces en la rotación', (function(){
    w.eval("cfg.patron=true; cfg.freq=1; cfg.span=12; cfg.startH=9; cfg.azar={on:false,ini:540,fin:1260,min:3,max:5,excl:[]}; userEvents=[]; LS.set('mpt_rot',{})");
    plan('2026-09-15'); plan('2026-09-15'); plan('2026-09-15');
    const h=JSON.parse(w.localStorage.getItem('mpt_rot'));
    const r=Object.keys(h).join()==='2026-09-15' && h['2026-09-15'].length===new Set(h['2026-09-15']).size && h['2026-09-15'].length>=10;
    restaurar(); w.eval("LS.set('mpt_rot',{})"); return r;
  })());
  ok('4.10: constelaciones: sin «No proponer» ni «Especiales»; sigue la de la IA', (function(){
    w.eval('setCollapsed={}'); w.renderSet(); const h=d.getElementById('main').innerHTML;
    return !h.includes('constNo') && !h.includes('Especiales') && !h.includes('No proponer constelaciones') && h.includes('abrirConstelacionIA()');
  })());
  ok('4.10: avisos: el límite por hora conserva los de más prioridad', (function(){
    const P=[{time:600,pid:'a',ev:'e1'},{time:605,pid:'b',dm:'n'},{time:610,pid:'c',az:true},{time:615,pid:'d'},{time:700,pid:'e'}];
    w.eval("cfg.avisos={max:2,prio:['propio','dia','azar','patron']}");
    const a=[...w.eval('avisosSilenciados('+JSON.stringify(P)+')')].sort().join();
    w.eval("cfg.avisos={max:2,prio:['patron','propio','dia','azar']}");
    const b=[...w.eval('avisosSilenciados('+JSON.stringify(P)+')')].sort().join();
    w.eval("cfg.avisos={max:0,prio:['propio','dia','azar','patron']}");
    const c=w.eval('avisosSilenciados('+JSON.stringify(P)+')').size;
    w.eval("cfg.avisos={max:1,prio:['propio','dia','azar','patron']}");
    const e=[...w.eval('avisosSilenciados('+JSON.stringify(P)+')')].sort().join();
    restaurar(); return a==='2,3' && b==='1,2' && c===0 && e==='1,2,3';
  })());
  ok('4.10: avisos: el límite se muestra al principio de Notificaciones y se ordena con ▲▼', (function(){
    w.eval("cfg.avisos=avisosPorDefecto()"); w.eval('setCollapsed={}'); w.renderSet();
    let h=d.getElementById('main').innerHTML;
    const sinMax=h.indexOf(w.t('av_title'))>0 && h.indexOf(w.t('av_title'))<h.indexOf(w.t('nt_next')) && !h.includes('class="avprio"');
    w.avisosMax(2); h=d.getElementById('main').innerHTML;
    const conMax=w.eval('cfg.avisos.max')===2 && h.includes('class="avprio"') && d.querySelectorAll('#main .avprio li').length===4;
    w.avisosMover('azar',-1);
    const orden=w.eval('cfg.avisos.prio.join()')==='propio,azar,dia,patron';
    w.avisosMover('propio',-1);   // ya es el primero: no cambia
    const tope=w.eval('cfg.avisos.prio[0]')==='propio';
    restaurar(); return sinMax && conMax && orden && tope;
  })());
  ok('4.10: avisos: nativeReschedule no programa los silenciados', await (async function(){
    w.eval("cfg.patron=true; cfg.freq=1; cfg.span=12; cfg.startH=9; cfg.startM=0; cfg.azar={on:false,ini:540,fin:1260,min:3,max:5,excl:[]}; cfg.dia=diaPorDefecto(); cfg.dia.on=false; cfg.despertar=despertarPorDefecto(); userEvents=[]; cfg.avisos={max:0,prio:['propio','dia','azar','patron']}; notifOn=true; nativePerm='granted'; LS.set('mpt_plans',{}); dayState=null; ensureDayPlan();");
    const antes=programadas.length; await w.nativeReschedule();
    const sin=(programadas[programadas.length-1]||{notifications:[]}).notifications.length;
    const suma=programadas.length>antes;
    w.eval("cfg.avisos={max:1,prio:['propio','dia','azar','patron']}; LS.set('mpt_plans',{}); dayState=null; ensureDayPlan();");
    await w.nativeReschedule();
    const con=(programadas[programadas.length-1]||{notifications:[]}).notifications.length;
    restaurar(); return suma && sin>0 && con>0 && con<=sin;
  })());
  ok('4.10: despertar: enlaces de YouTube admitidos y rechazados', (function(){
    const f=x=>w.eval('despIdDe('+JSON.stringify(x)+')');
    return f('https://youtu.be/dQw4w9WgXcQ?si=abc')==='dQw4w9WgXcQ' && f('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLxx')==='dQw4w9WgXcQ'
      && f('https://music.youtube.com/watch?v=dQw4w9WgXcQ')==='dQw4w9WgXcQ' && f('https://www.youtube.com/shorts/dQw4w9WgXcQ')==='dQw4w9WgXcQ'
      && f('dQw4w9WgXcQ')==='dQw4w9WgXcQ' && f('youtu.be/dQw4w9WgXcQ')==='dQw4w9WgXcQ'
      && f('https://evil.com/watch?v=dQw4w9WgXcQ')===null && f('javascript:alert(1)')===null && f('')===null && f('https://www.youtube.com/playlist?list=PLxx')===null;
  })());
  ok('4.10: despertar: el saneado de la copia deja solo valores válidos', (function(){
    const o=w.eval("sanearCfg({despertar:{on:1,h:99999,modo:'x',url:'javascript:x'},avisos:{max:12,prio:['dia','zz']}})");
    const p=w.eval("sanearCfg({despertar:{on:true,h:420,modo:'fija',url:'dQw4w9WgXcQ'}})").despertar;
    return o.despertar.on===true && o.despertar.h===420 && o.despertar.modo==='lista' && o.despertar.url===''
      && o.avisos.max===12 && o.avisos.prio.join()==='dia,propio,azar,patron' && p.modo==='fija' && p.url==='dQw4w9WgXcQ';
  })());
  ok('4.10: despertar: un aviso al día a la hora elegida, con el botón Escuchar (acción MUS), con lista o con canción elegida', await (async function(){
    w.eval("cfg.patron=false; cfg.azar={on:false,ini:540,fin:1260,min:3,max:5,excl:[]}; cfg.dia=diaPorDefecto(); cfg.dia.on=false; userEvents=[]; notifOn=true; nativePerm='granted'; cfg.avisos=avisosPorDefecto(); cfg.despertar={on:true,h:1260,modo:'lista',url:''}; LS.set('mpt_plans',{}); dayState=null; ensureDayPlan();");
    await w.nativeReschedule();
    let n=(programadas[programadas.length-1]||{notifications:[]}).notifications.filter(x=>x.id>=80000 && x.id<90000);
    const a=n.length===w.eval('DAYS_AHEAD') && n.every(x=>x.extra.mus===1 && x.actionTypeId==='MUS' && x.title.includes('🎵')) && n[0].schedule.at.getHours()===21 && n[0].schedule.at.getMinutes()===0;
    w.eval("cfg.despertar={on:true,h:1260,modo:'fija',url:'dQw4w9WgXcQ'}"); await w.nativeReschedule();
    n=(programadas[programadas.length-1]||{notifications:[]}).notifications.filter(x=>x.id>=80000 && x.id<90000);
    const b=n.length>0 && n.every(x=>x.extra.mus===1 && x.actionTypeId==='MUS');
    w.eval("cfg.despertar.on=false; cfg.patron=true; cfg.freq=1; cfg.span=12; cfg.startH=22; LS.set('mpt_plans',{}); dayState=null; ensureDayPlan();"); await w.nativeReschedule();
    n=(programadas[programadas.length-1]||{notifications:[]}).notifications.filter(x=>x.id>=80000 && x.id<90000);
    const todas=(programadas[programadas.length-1]||{notifications:[]}).notifications.length;
    restaurar(); return a && b && n.length===0 && todas>0;
  })());
  ok('4.10: despertar: al final de Notificaciones y en Materia, con estudios y su DOI', (function(){
    w.eval("cfg.despertar=despertarPorDefecto(); cfg.despertar.on=true"); w.eval('setCollapsed={}'); w.renderSet();
    const h=d.getElementById('main').innerHTML, i=h.indexOf(w.t('mus_on')), fin=h.indexOf(w.t('set_pattern'));
    const enNotif=i>h.indexOf("testNotif()") && i<fin;
    const refs=w.eval('DESP_REFS'); const doi=refs.length>=6 && refs.every(r=>/^10\.\d{4,}\//.test(r.doi)) && h.includes('https://doi.org/10.1126/science.1202775') && h.includes(w.t('mus_c_ojo'));
    w.gotoTab('body'); w.matAbrir('despertar'); const m=d.getElementById('main').innerHTML;
    const enMateria=m.includes(w.t('mus_on')) && m.includes(w.t('mat_back')) && m.includes('despHora(event)');
    w.gotoTab('home'); restaurar(); return enNotif && doi && enMateria;
  })());
  ok('4.10: Materia: «Físico» pasa a Materia, con un cuadrado por función y el cuerpo físico dentro', (function(){
    w.gotoTab('body'); const h=d.getElementById('main').innerHTML;
    const nav=d.querySelector('nav [data-tab="body"] .lbl').textContent;
    const cuad=d.querySelectorAll('#main .matcuadro').length;
    const sinCuerpo=!h.includes('czona');
    w.matAbrir('cuerpo'); const c=d.getElementById('main').innerHTML;
    const dentro=c.includes('czona') && c.includes(w.t('mat_back'));
    w.atrasApp(); const vuelta=d.querySelectorAll('#main .matcuadro').length;
    w.gotoTab('home');
    return nav==='Materia' && w.t('tab_body')==='Materia' && w.t('mat_title')==='Materia' && cuad===4 && sinCuerpo && dentro && vuelta===4;
  })());
  ok('4.11: despertar con YouTube: sin reproductor ni marcos; el botón abre el enlace fuera de la app', await (async function(){
    const sinMarco=!d.querySelector('iframe') && !/youtube-nocookie/.test(d.documentElement.outerHTML) && !/youtube-nocookie|\.despReproducir\b/.test(w.eval('despEscuchar.toString()+despTocado.toString()'));
    const lista=w.eval('DESP_LISTAIDS'); const ids=lista.every(x=>/^[A-Za-z0-9_-]{11}$/.test(x.id) && x.t) && new Set(lista.map(x=>x.id)).size===lista.length && lista.length>=90;
    const uLista=w.eval("despUrlDe(DESP_LISTAIDS[3].id)"), uOtra=w.eval("despUrlDe('dQw4w9WgXcQ')");
    const lis=uLista.startsWith('https://www.youtube.com/watch?v=') && uLista.endsWith('&list=PL0UyPY2z18p3nOmkatQTeC0huTOrwgZhh') && uOtra==='https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    w.eval("cfg.despertar={on:true,h:420,modo:'lista',url:'',orden:'azar',arch:[]}");
    const azar=new Set(); for(let k=0;k<60;k++) azar.add(w.eval('despElegirId()')); const varias=azar.size>5 && [...azar].every(x=>lista.some(y=>y.id===x));
    w.eval("cfg.despertar.modo='fija'; cfg.despertar.url=DESP_LISTAIDS[7].id"); const fija=w.eval('despElegirId()')===lista[7].id && w.eval('despUrl()').includes('list=PL0Uy');
    w.eval("window.__abierta=[]; despAbrirUrl=function(u){ window.__abierta.push(u); }"); w.eval('despEscuchar()');
    const abre=w.eval('window.__abierta.length')===1 && /^https:\/\/www\.youtube\.com\/watch\?v=/.test(w.eval('window.__abierta[0]'));
    const sinOverlay=!d.getElementById('musov');
    restaurar(); return sinMarco && ids && lis && varias && fija && abre && sinOverlay;
  })());
  ok('4.11: despertar con archivos propios: cola al azar o en orden, y el panel solo con audio local', await (async function(){
    w.eval("cfg.despertar={on:true,h:420,modo:'archivos',url:'',orden:'fijo',arch:[{id:'d1',nombre:'a.mp3',mime:'audio/mpeg',kb:10},{id:'d2',nombre:'b.mp3',mime:'audio/mpeg',kb:10},{id:'d3',nombre:'c.mp3',mime:'audio/mpeg',kb:10}]}");
    const fijo=w.eval('despCola(cfg.despertar)').join()==='0,1,2';
    w.eval("cfg.despertar.orden='azar'"); const vistas=new Set(); let completa=true;
    for(let k=0;k<40;k++){ const c=w.eval('despCola(cfg.despertar)'); vistas.add(c.join()); if([...c].sort().join()!=='0,1,2') completa=false; }
    const azar=completa && vistas.size>1;
    w.eval("ADJ.leer=function(){ return Promise.resolve(null); }; URL.createObjectURL=function(){ return 'blob:x'; }");
    w.despReproducirArchivos(); const ov=d.getElementById('musov');
    const panel=!!ov && !!ov.querySelector('audio') && !ov.querySelector('iframe') && ov.innerHTML.includes('despSiguiente(1)');
    w.despCerrarReproductor(); const cerrado=!d.getElementById('musov');
    w.eval("cfg.despertar.arch=[]"); w.despReproducirArchivos(); const sinArch=!d.getElementById('musov');
    restaurar(); return fijo && azar && panel && cerrado && sinArch;
  })());
  ok('4.11: despertar: añadir, mover y quitar audios (solo audio, con tope)', await (async function(){
    const guardados=[]; w.eval("window.__g=[]; ADJ.guardar=function(id,b){ window.__g.push(id); return Promise.resolve(); }; ADJ.borrar=function(){ return Promise.resolve(); };");
    w.eval("cfg.despertar=despertarPorDefecto(); cfg.despertar.on=true");
    const mk=(n,t,size)=>({name:n,type:t,size:size||1000});
    await w.despAnadir({files:[mk('uno.mp3','audio/mpeg'),mk('foto.png','image/png'),mk('dos.ogg','audio/ogg')], value:''});
    const a=w.eval('cfg.despertar.arch.map(f=>f.nombre).join()')==='uno.mp3,dos.ogg' && w.eval('cfg.despertar.modo')==='archivos' && w.eval('window.__g.length')===2;
    w.despMover(0,1); const m=w.eval('cfg.despertar.arch.map(f=>f.nombre).join()')==='dos.ogg,uno.mp3';
    w.despMover(0,-1); const lim=w.eval('cfg.despertar.arch.map(f=>f.nombre).join()')==='dos.ogg,uno.mp3';
    w.despQuitar(0); const q=w.eval('cfg.despertar.arch.map(f=>f.nombre).join()')==='uno.mp3';
    w.eval("cfg.despertar.arch=[]; for(let i=0;i<30;i++) cfg.despertar.arch.push({id:'x'+i,nombre:'n'+i,mime:'audio/mpeg',kb:1})");
    await w.despAnadir({files:[mk('otro.mp3','audio/mpeg')], value:''}); const tope=w.eval('cfg.despertar.arch.length')===30;
    const san=w.eval("sanearCfg({despertar:{on:true,h:420,modo:'archivos',orden:'fijo',arch:[{id:'ok1',nombre:'a',mime:'audio/mpeg',kb:5},{id:'mal id',nombre:'b'},null,{nombre:'c'}]}})").despertar;
    const sanea=san.modo==='archivos' && san.orden==='fijo' && san.arch.length===1 && san.arch[0].id==='ok1';
    w.eval("cfg.despertar=despertarPorDefecto(); cfg.despertar.on=true; cfg.despertar.modo='archivos'"); w.renderSet();
    const ui=d.getElementById('main').innerHTML.includes('despAnadir(this)') && d.getElementById('main').innerHTML.includes('despOrden(');
    restaurar(); return a && m && lim && q && tope && sanea && ui;
  })());
  ok('4.11: despertar: con YouTube se elige la primera canción de la lista o se pega otro enlace', (function(){
    w.eval("cfg.despertar=despertarPorDefecto(); cfg.despertar.on=true; cfg.despertar.modo='fija'"); w.renderSet();
    const h=d.getElementById('main').innerHTML;
    const sel=h.includes('despCancion(this.value)') && (h.match(/<option value="[A-Za-z0-9_-]{11}"/g)||[]).length===w.eval('DESP_LISTAIDS.length');
    w.eval("globalThis.__lsSet=LS.set; LS.set=function(){}"); w.despCancion('GTWnvIad1x4'); const ok1=w.eval('cfg.despertar.url')==='GTWnvIad1x4' && w.eval('cfg.despertar.modo')==='fija';
    w.despEnlace('https://youtu.be/dQw4w9WgXcQ'); const ok2=w.eval('cfg.despertar.url')==='dQw4w9WgXcQ';
    w.eval("LS.set=globalThis.__lsSet"); restaurar(); return sel && ok1 && ok2;
  })());
  ok('4.12: Noche sin pantallas: tres pasos, ayudas, estudios con DOI y los cuadrados de Materia', (function(){
    w.gotoTab('body'); const hub=d.querySelectorAll('#main .matcuadro').length;
    w.matAbrir('noche'); const h=d.getElementById('main').innerHTML;
    const pasos=d.querySelectorAll('#main .noc-pasos li').length;
    const refs=d.querySelectorAll('#main details ol li a[href^="https://doi.org/"]').length;
    const tit=h.includes(w.t('noc_title')) && h.includes(w.t('noc_p1')) && h.includes(w.t('noc_p3')) && h.includes(w.t('noc_gafas_t')) && h.includes(w.t('noc_c_ojo'));
    const doisOk=w.eval('NOCHE_REFS').every(r=>/^10\.\d{4,9}\/\S+$/.test(r.doi) && r.c.length>40) && w.eval('NOCHE_REFS').length===8;
    const sinRed=!/youtube|iframe/i.test(h.split(w.t('nc_social'))[0]);
    w.atrasApp(); const vuelta=d.querySelectorAll('#main .matcuadro').length; w.gotoTab('home');
    return hub===4 && pasos===3 && refs===8 && tit && doisOk && sinRed && vuelta===4;
  })());
  ok('4.12: modo noche: se enciende y apaga solo dentro de la app, se recuerda y el filtro no deja azul ni verde', (function(){
    const fs=require('fs'), path=require('path');
    const html=entorno.leer('index.html'), css=entorno.leer('estilos.css');
    const vals=(html.match(/<feColorMatrix[^>]*values="([^"]+)"/)||[])[1]||'';
    const n=vals.trim().split(/\s+/).map(Number);   // 4 filas de 5: R, G, B, A
    const verdeAzulCero = n.length===20 && n.slice(5,15).every(x=>x===0) && n[4]>1 && n[0]<0 && n[1]<0 && n[2]<0 && n[18]===1;
    const cssOk=/html\.noche\s*\{[^}]*filter:\s*url\(#noche-filtro\)/.test(css) && /id="noche-filtro"/.test(html);
    w.gotoTab('body'); w.matAbrir('noche');
    const chk=d.getElementById('noc_modo'); const antes=!d.documentElement.classList.contains('noche') && chk && !chk.checked;
    chk.checked=true; chk.dispatchEvent(new w.Event('change'));
    const on=d.documentElement.classList.contains('noche') && w.localStorage.getItem('mpt_noche')==='true' && w.eval('nocheActiva()');
    chk.checked=false; chk.dispatchEvent(new w.Event('change'));
    const off=!d.documentElement.classList.contains('noche') && !w.eval('nocheActiva()');
    w.gotoTab('home'); w.localStorage.removeItem('mpt_noche');
    const sinPermiso=!/SYSTEM_ALERT_WINDOW/.test(fs.readFileSync(path.join(entorno.RAIZ,'tools','prepare-android.js'),'utf8'));
    return verdeAzulCero && cssOk && antes && on && off && sinPermiso;
  })());
  ok('4.12: Luz nocturna y Atenuación extra: botones que abren los ajustes de Android, con respaldo', (function(){
    const fs=require('fs'), path=require('path');
    const java=fs.readFileSync(path.join(entorno.RAIZ,'tools','prepare-android.js'),'utf8');
    const nativo=/"luz_nocturna"/.test(java) && /NIGHT_DISPLAY_SETTINGS/.test(java) && /"atenuacion"/.test(java) && /REDUCE_BRIGHT_COLORS_SETTINGS/.test(java) && /ACTION_DISPLAY_SETTINGS/.test(java) && /ACTION_ACCESSIBILITY_SETTINGS/.test(java);
    const llamadas=[]; const orig=w.abrirPantalla; w.abrirPantalla=function(x){ llamadas.push(x); };
    w.gotoTab('body'); w.matAbrir('noche');
    const botones=d.querySelectorAll('#main button[onclick^="nocheAjuste("]').length;
    w.nocheAjuste('luz_nocturna'); w.nocheAjuste('atenuacion');
    w.abrirPantalla=orig; w.gotoTab('home');
    return nativo && botones===2 && llamadas.join()==='luz_nocturna,atenuacion';
  })());
  ok('4.10: configuración v14 y v15: sin constNo y con avisos y despertar (con archivos y orden)', (function(){
    w.eval("cfg={startH:8,startM:0,freq:2,span:14,v:13,constNo:true}; migrarCfg();");
    const r=w.eval('cfg.v')===w.eval('CFG_VERSION') && w.eval('cfg.despertar.orden')==='azar' && w.eval('cfg.despertar.arch.length')===0 && w.eval('cfg.constNo')===undefined && w.eval('cfg.avisos.max')===0 && w.eval('cfg.avisos.prio.join()')==='propio,dia,azar,patron' && w.eval('cfg.despertar.on')===false && w.eval('cfg.despertar.h')===420;
    restaurar(); return r;
  })());
  ok('4.13: Noche sin pantallas: textos en tono de recomendación y modo noche recordado en el último paso', (function(){
    w.gotoTab('body'); w.matAbrir('noche');
    const pasos=[...d.querySelectorAll('#main .noc-pasos li')].map(x=>x.textContent);
    w.gotoTab('home');
    const p1=/^Dejar el móvil una hora antes de dormir/.test(pasos[0]);
    const p2=/^Hacer tu práctica de la noche/.test(pasos[1]) && /lo ideal/i.test(pasos[1]);
    const p3=/^Después, olvidarte de las pantallas hasta el siguiente día\./.test(pasos[2]) && !/un buen rato/.test(pasos[2]) && /modo noche especial/.test(pasos[2]);
    const es=w.eval('I18N.es'), imperativos=/\b(deja el móvil|haz tu práctica|olvídate|pruébalas|déjalas|consúltalo)\b/i;
    const sinImp=!['noc_intro','noc_p1','noc_p2','noc_p3','noc_ayudas_txt','noc_gafas_txt','noc_c_ojo'].some(k=>imperativos.test(es[k]));
    return pasos.length===3 && p1 && p2 && p3 && sinImp;
  })());
  ok('4.13: recordatorio de Noche sin pantallas: apagado por defecto, hora elegida por la persona, un aviso por día, saneado y migración', (function(){
    w.eval("cfg={startH:8,startM:0,freq:2,span:14,v:15}; migrarCfg();");
    const mig=w.eval('cfg.v')===16 && w.eval('cfg.noche.on')===false && w.eval('cfg.noche.h')===1290;
    w.gotoTab('body'); w.matAbrir('noche');
    const sinHora=!d.querySelector('#main button[onclick^="nocheRecHora"]') && d.getElementById('noc_rec') && !d.getElementById('noc_rec').checked;
    const chk=d.getElementById('noc_rec'); chk.checked=true; chk.dispatchEvent(new w.Event('change'));
    const conHora=!!d.querySelector('#main button[onclick^="nocheRecHora"]') && w.eval('cfg.noche.on')===true;
    w.eval("cfg.noche.h=22*60+15");
    const ahora=new Date(2026,0,10,8,0,0), dia=new Date(2026,0,11);
    const av=w.nocheAvisos(dia,1,'canal',ahora);
    const aviso=av.length===1 && av[0].id===81001 && av[0].schedule.at.getHours()===22 && av[0].schedule.at.getMinutes()===15 && !av[0].actionTypeId && av[0].title.includes(w.t('noc_notif_t')) && av[0].body===w.t('noc_notif_b');
    const pasada=w.nocheAvisos(new Date(2026,0,10),0,'canal',new Date(2026,0,10,23,0,0)).length===0;
    w.eval("cfg.noche.on=false"); const apagado=w.nocheAvisos(dia,1,'canal',ahora).length===0;
    const san=w.sanearCfg({noche:{on:1,h:99999}}).noche, san2=w.sanearCfg({noche:{on:false,h:'x'}}).noche;
    const sanOk=san.on===true && san.h===1290 && san2.on===false && san2.h===1290 && w.sanearCfg({noche:{on:true,h:600}}).noche.h===600;
    const sinIdChoque=81000+3 < 90000 && 81000 > 80000+3;
    w.gotoTab('home'); restaurar();
    return mig && sinHora && conHora && aviso && pasada && apagado && sanOk && sinIdChoque;
  })());
  ok('4.14: Hábitos digitales: cuarto cuadrado de Materia con el lanzador minimalista como recomendación y enlaces oficiales', (function(){
    w.gotoTab('body'); const hub=d.querySelectorAll('#main .matcuadro').length;
    w.matAbrir('habitos'); const m=d.getElementById('main'); const h=m.innerHTML;
    const hrefs=[...m.querySelectorAll('a.plink')].map(a=>a.getAttribute('href')), rels=[...m.querySelectorAll('a.plink')].every(a=>/noopener/.test(a.rel) && a.target==='_blank');
    const enlaces=hrefs.join()==='https://f-droid.org/packages/app.olauncher/,https://play.google.com/store/apps/details?id=app.olauncher,https://github.com/tanujnotes/Olauncher' && rels;
    const txt=h.includes(w.t('hab_title')) && h.includes(w.t('hab_lanz_rec')) && h.includes(w.t('hab_nota')) && /Olauncher/.test(h);
    const es=w.eval('I18N.es'), sinImp=!['hab_intro','hab_lanz_que','hab_lanz_rec','hab_lanz_func','hab_lanz_perm','hab_lanz_vuelta'].some(k=>/\b(instálalo|instálala|usa|prueba|mira|decide|descárgalo)\b/i.test(es[k]));
    const sinRed=!/<iframe|<script/i.test(h);
    w.atrasApp(); const vuelta=d.querySelectorAll('#main .matcuadro').length; w.gotoTab('home');
    return hub===4 && enlaces && txt && sinImp && sinRed && vuelta===4;
  })());
  ok('4.15: crear una práctica no abre el correo: antes pregunta si se quiere compartir', (function(){
    w.eval('location.href="#"');
    w.openAddForm(); d.getElementById('np_t').value='Mi práctica 415'; d.getElementById('np_x').value='texto';
    w.saveUserPractice();
    const m=d.getElementById('modalContent').innerHTML, abierta=!d.getElementById('modal').classList.contains('hidden');
    const pregunta=abierta && m.includes(w.t('na_share_t')) && m.includes('compartirPracticaCreada()') && m.includes(w.t('na_share_no'))
      && w.t('na_share_t')==='Compartir es servir, servir es crecer y crear.' && w.eval('location.href').indexOf('mailto')<0;
    w.eval('_pendienteCompartir=null; closeModal()');
    const sigue=w.eval("userLib.some(p=>p.title==='Mi práctica 415')");
    w.eval("userLib=userLib.filter(p=>p.title!=='Mi práctica 415'); LS.set('mpt_userlib',userLib); libCacheDirty();");
    return pregunta && sigue;
  })());
  ok('4.15: editar y eliminar una práctica propia llevan símbolo (lápiz y papelera)', (function(){
    w.eval("userLib.push({id:'u97415', cat:'Mías', title:'Con iconos', text:'x'}); libCacheDirty(); expandedPropias=new Set(['u97415']); showPropias=true;");
    w.gotoTab('lib'); w.eval('renderLibList()');
    const h=d.getElementById('main').innerHTML;
    const r=/onclick="openAddForm\(null,'u97415'\)"><span aria-hidden="true">✏️<\/span>/.test(h) && /onclick="delUser\('u97415'\)"><span aria-hidden="true">🗑️<\/span>/.test(h);
    w.eval("expandedPropias=new Set(); userLib=userLib.filter(p=>p.id!=='u97415'); LS.set('mpt_userlib',userLib); libCacheDirty();"); w.gotoTab('home');
    return r;
  })());
  ok('4.15: Físico y Noche: «Volver» y «Plegar todo» van en la misma fila, uno a cada lado', (function(){
    const fila=()=>{ const c=d.querySelector('#main .matcab'); return c && c.children.length===2 && /atrasApp/.test(c.children[0].getAttribute('onclick')) && /toggleAll/.test(c.children[1].getAttribute('onclick')); };
    w.gotoTab('body'); w.matAbrir('cuerpo'); const a=fila();
    w.atrasApp(); w.matAbrir('noche'); const b=fila(); w.atrasApp(); w.gotoTab('home');
    return a && b && /\.matcab\{[^}]*justify-content:\s*space-between/.test(require('fs').readFileSync(require('path').join(__dirname,'../../www/estilos.css'),'utf8'));
  })());
  ok('4.15: Noche sin pantallas: las cajas se pliegan y despliegan (cada una y todas a la vez)', (function(){
    w.eval('nocCollapsed={}'); w.gotoTab('body'); w.matAbrir('noche');
    const cuerpos=()=>[...d.querySelectorAll('#main [data-noc] .nocbody')].map(x=>x.style.display==='none');
    const abiertas=cuerpos().join()==='false,false';
    w.nocPlegar('pasos'); const una=cuerpos().join()==='true,false' && d.querySelector("[data-noc='pasos'] h2").getAttribute('aria-expanded')==='false';
    w.toggleAllNoc(); const todas=cuerpos().join()==='true,true' && d.querySelector('#main .matcab').textContent.includes(w.t('set_expand_all'));
    w.toggleAllNoc(); const abre=cuerpos().join()==='false,false';
    w.eval('nocCollapsed={}'); w.atrasApp(); w.gotoTab('home');
    return abiertas && una && todas && abre;
  })());
  ok('4.15: límite de avisos: explica que sirve cuando se acumulan propuestas no hechas', (function(){
    const es=w.eval('I18N.es.av_txt'), en=w.eval('I18N.en.av_txt');
    return /En caso de que se te acumulen propuestas de actividades no hechas y quieras limitar el número de notificaciones visibles, tienes esta opción\./.test(es)
      && /pile up/.test(en) && w.avisosLimiteHTML().includes(es.slice(0,20));
  })());
  ok('4.17: Físico: se elige uno o los dos, con UN solo horario, y cada sesión lleva todo lo elegido', (function(){
    const antes=w.eval('JSON.stringify(cuerpo)'), usa=()=>JSON.stringify(w.eval('cuerpo.usa'));
    w.eval("cuerpo=sanearCuerpo({sel:['pecho','gluteos','abdominales'],usa:{mw:true,db:false}})");
    w.gotoTab('body'); w.matAbrir('cuerpo');
    const main=()=>d.getElementById('main');
    const solo=usa()==='{"mw":true,"db":false}' && main().querySelectorAll('.czprogs').length===0 && main().querySelectorAll('.czwd').length===1;
    w.czUsa('db');
    const dos=usa()==='{"mw":true,"db":true}' && main().querySelectorAll('.czwd').length===1 && main().querySelectorAll('.czprogs').length===1
      && main().querySelectorAll('.czdia').length===3 && [...main().querySelectorAll('.czdia')].every(x=>x.querySelector('ul') && /DAREBEE/.test(x.textContent))
      && main().innerHTML.includes(w.t('cz_usa_help'));
    w.czUsa('mw'); w.czUsa('db'); const siempreUno=usa()==='{"mw":false,"db":true}'; w.czUsa('mw');
    // un solo horario: de 1 a 7 días, misma hora o una por día
    [2,4,6,0].forEach(x=>w.czHDia(x)); const todos=w.eval('cuerpo.hor.dias').join()==='1,2,3,4,5,6,0' || w.eval('cuerpo.hor.dias.length')===7;
    [2,3,4,5,6,0,1].forEach(x=>w.czHDia(x)); const min1=w.eval('cuerpo.hor.dias').join()==='1';
    w.czHDia(2); const dosDias=w.eval('cuerpo.hor.dias').join()==='1,2';
    // Detalles de diseño de la 4.28
  { w.gotoTab('body'); w.matAbrir('despertar');
    ok('Materia: «Volver» a la izquierda, no centrado', /class="matcab"/.test(w.matVolver()) && !/text-align:\s*center/.test(w.matVolver()));
    w.matAbrir('cuerpo'); w.eval('cuerpo.hor.misma=true'); w.renderCuerpo();
    const html=d.getElementById('main').innerHTML;
    ok('Cuerpo físico: la hora se elige con el reloj de la app', /czHoraClic\(event\)/.test(html) && !/type="time"/.test(html));
    w.eval('cuerpo.hor.misma=false'); w.renderCuerpo();
    ok('Cuerpo físico: también la hora de cada día', /czHoraDiaClic\(\d,event\)/.test(d.getElementById('main').innerHTML));
    w.czHoraClic({}); ok('Cuerpo físico: el reloj se abre', !!d.getElementById('relojov'));
    d.getElementById('relojov').remove(); w.eval('cuerpo.hor.misma=true');
    ok('Cuerpo físico: el reloj guarda la hora en minutos', (w.czHHora(455), w.eval('cuerpo.hor.h'))===455);
    const css=require('fs').readFileSync(require('path').join(__dirname,'..','..','www','estilos.css'),'utf8');
    ok('las listas se leen a la izquierda', /#main li[^{]*\{[^}]*text-align:\s*left/.test(css)); }
  // En la app los datos van siempre al móvil: sin ellos no habría avisos.
  ok('la app guarda siempre en el dispositivo', w.eval("guardadoActual()")==='navegador'
    && w.eval("fijarGuardado('nada'); guardadoActual()")==='navegador'
    && w.localStorage.getItem('mpt_cfg')!==null);
  w.czHHora('07:30'); const misma=w.eval('cuerpo.hor.misma')===true && w.eval('cuerpo.hor.h')===450;
    w.czHMisma(false); w.czHHoraDia(2,'19:00'); const porDia=w.eval('cuerpo.hor.horas[1]')===450 && w.eval('cuerpo.hor.horas[2]')===1140;
    w.czAgenda(true);
    const evs=w.eval('userEvents.filter(e=>e.fis)'), ps=w.eval('userLib.filter(p=>p.fis)');
    const agenda=ps.length===2 && evs.length===2 && ps.every(p=>/Zonas de hoy/.test(p.text) && /DAREBEE/.test(p.text) && p.link.includes('/programs/'))
      && evs.some(e=>e.wd.join()==='1' && e.time===450) && evs.some(e=>e.wd.join()==='2' && e.time===1140);
    w.czAgenda(false);
    const limpio=!w.eval('userLib.some(p=>p.fis)') && !w.eval('userEvents.some(e=>e.fis)');
    w.eval('cuerpo=sanearCuerpo('+antes+'); guardarCuerpo()'); w.gotoTab('home');
    return solo && dos && siempreUno && todos && min1 && dosDias && misma && porDia && agenda && limpio;
  })());
  let sinError=true; try{ w.nativeReschedule(); }catch(e){ sinError=false; }
  ok('nativeReschedule sin error', sinError);
  console.log(res.join('\n'));
  const fallos=res.filter(r=>r.startsWith('MAL')).length;
  console.log('\nRESULTADO: ' + (fallos===0 ? 'TODO OK ('+res.length+')' : 'FALLOS ('+fallos+')'));
  process.exit(fallos ? 1 : 0);
 }catch(e){ console.log(res.join('\n')); console.log('EXCEPCIÓN:', e.message); process.exit(1); }
});
