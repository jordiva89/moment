// Pruebas de la VERSIÓN WEB (navegador, sin Capacitor).
//
//   node tools/auditoria/pruebas-web.js
//
// La web no puede programar avisos: en su lugar descarga un calendario (.ics).
// Aquí se comprueba que la web muestra lo que le corresponde, que no muestra lo
// que solo tiene sentido en el APK, y que el calendario generado es válido.
const entorno = require('./entorno');
const { JSDOM } = require(entorno.rutaJsdom());
const html = entorno.htmlConScripts();
let swRegistrado = null;

const dom = new JSDOM(html, { runScripts:'dangerously', url:'https://app.local/',
  beforeParse(w){
    w.localStorage.setItem('mpt_cfg', JSON.stringify({startH:8,startM:0,freq:2,span:14,favPerDay:0,catsPref:{},visDia:false}));
    w.localStorage.setItem('mpt_lang', JSON.stringify('es'));
    w.localStorage.setItem('mpt_accept', JSON.stringify({v:1,ts:1}));
    w.localStorage.setItem('mpt_stats', JSON.stringify({lastOpen:0,lastDone:0,lastSend:0,days:{}}));
    w.scrollTo=()=>{}; w.requestAnimationFrame=f=>{try{f()}catch(e){}};
    w.confirm=()=>true; w.fetch=()=>Promise.reject();
    w.Notification=function(){}; w.Notification.permission='default';
    w.navigator.serviceWorker={register:u=>{ swRegistrado=u; return Promise.resolve({update(){}}); },
      addEventListener:()=>{}, getRegistration:()=>Promise.resolve(null)};
    // sin window.Capacitor: es el navegador
  }});

const res=[]; const ok=(n,c)=>res.push((c?'OK ':'MAL ')+n);
setTimeout(()=>{
 const w=dom.window, d=w.document;
 try{
  ok('arranca en modo web', w.eval('IS_NATIVE')===false);
  ok('service worker con la versión en la dirección', swRegistrado==='sw.js?v='+w.eval('APP_VERSION'));
  // ---------- Ajustes ----------
  w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
  const st=d.getElementById('main').innerHTML;
  ok('Ajustes: sección «Tu calendario»', st.includes(w.t('set_cal')) && st.includes('descargarICS()'));
  ok('Ajustes: compartir en la web invita con el enlace, sin hablar del archivo de instalación', st.includes(w.t('sr_web_intro')) && st.includes('compartirWeb(true)') && !st.includes('shareApp(') && !st.includes(w.t('sr_intro')) && !st.includes(w.t('sr_wa')));
  ok('compartir: la frase «Compartir es servir» no va en el mensaje para quien lo recibe', !w.t('cal_share_txt').includes('servir') && !w.shareMsg().includes('servir es crecer'));
  ok('Ajustes: instrucciones para iPhone y Android', st.includes(w.t('cal_ios')) && st.includes(w.t('cal_android')));
  ok('Ajustes: sin activar avisos ni alarmas', !st.includes('toggleNotif') && !st.includes('toggleAlarmMode') && !st.includes('abrirAjusteExacto'));
  ok('Ajustes: sin métricas ni historial de uso', !st.includes('sendMetrics') && !st.includes(w.t('st_top_slots')));
  ok('Ajustes: patrón, resumen y constelaciones siguen', st.includes(w.t('pt_first_hour')) && st.includes('id="pt_sum"') && st.includes('class="subcaja"'));
  ok('Ajustes: traducir desde la web también', st.includes('descargarPlantillaTraduccion()'));
  ok('Biblioteca: sin rachas ni niveles', w.renderHechasBox()==='');
  // ---------- bienvenida ----------
  w.renderOnboarding(3);
  const ob=d.getElementById('main').innerHTML;
  ok('bienvenida: el último paso habla del calendario', ob.includes(w.t('ob_cal_start')) && ob.includes('descargarICS()'));
  ok('bienvenida: sin pedir permiso de notificaciones', !ob.includes('toggleNotif') && !ob.includes(w.t('ob_rem_title')));
  // ---------- calendario ----------
  w.eval("cfg.constSem={on:true,filas:[{d:1,h:1260,pid:null},{d:4,h:1290,pid:'p039'}]}; LS.set('mpt_plans',{});");
  const ics=w.generarICS(), L=ics.split('\r\n'), enc=new w.TextEncoder();
  ok('calendario: empieza y termina bien', ics.startsWith('BEGIN:VCALENDAR') && ics.trim().endsWith('END:VCALENDAR'));
  const icsPlano=ics.replace(/\r\n /g,''), bloques=icsPlano.split('BEGIN:VEVENT').slice(1), conLegal=bloques.filter(b=>b.includes('No diagnostica'));
  ok('calendario: cada práctica termina con el compartir y el enlace de la web', conLegal.length>0 && conLegal.every(b=>b.includes(w.icsEsc(w.t('cal_share_ics'))+'\\n'+w.eval('WEB_APP_URL'))));
  ok('web: botón Compartir Moment en Ajustes', st.includes('compartirWeb()') && typeof w.compartirWeb==='function');
  ok('calendario: tres avisos de renovación', (ics.match(/moment-renovar-/g)||[]).length===3);
  ok('calendario: ninguna línea pasa de 75 octetos', L.every(l=>enc.encode(l).length<=75));
  ok('calendario: identificadores únicos', (function(){ const u=L.filter(l=>l.startsWith('UID:')); return new Set(u).size===u.length; })());
  ok('calendario: hora flotante, sin zona', !/DTSTART:[0-9T]+Z/.test(ics) && !/TZID/.test(ics));
  ok('calendario: incluye las constelaciones semanales', /DTSTART:\d{8}T210000/.test(ics));
  ok('calendario: la constelación elegida, su día y a su hora', (function(){
    const ev=ics.split('BEGIN:VEVENT').filter(b=>/DTSTART:\d{8}T213000/.test(b));
    const titulo=w.eval("byId('p039').title");
    return ev.length>=11 && ev.every(b=>b.replace(/\r\n /g,'').includes(titulo));
  })());
  ok('calendario: el aviso legal va como texto fijo', w.eval("NO_TRADUCIBLE.test('legal_ics')") && ics.replace(/\r\n /g,'').includes('No diagnostica'));
  w.eval("cfg.constSem={on:false,filas:[]}; LS.set('mpt_plans',{});");
  // como hace Ajustes al cambiar algo (applyCfg): se rehace también el día de hoy
  w.eval("cfg.patron=false; cfg.azar={on:true,ini:540,fin:1260,min:2,max:2,excl:[]}; LS.set('mpt_plans',{}); dayState=null;");
  const icsAz=w.generarICS();
  ok('calendario: solo al azar, 2 al día durante 84 días', (icsAz.match(/BEGIN:VEVENT/g)||[]).length===84*2+3);
  w.eval("cfg.patron=true; cfg.azar.on=false; LS.set('mpt_plans',{}); dayState=null;");
  // Al tocar botones o llegar la hora de una práctica, Moment no suena: distrae.
  // Lo único que suena es la música que la persona pide con «Escuchar».
  ok('sin sonidos propios al usar la app', (function(){ const fs=require('fs'), path=require('path'), dir=path.join(__dirname,'..','..','www','js');
    return fs.readdirSync(dir).every(f=>!/AudioContext|createOscillator|new Audio\(/.test(fs.readFileSync(path.join(dir,f),'utf8'))); })());
  // ---------- música en el calendario ----------
  { const mus=x=>{ w.eval('Object.assign(despCfg(),'+JSON.stringify(x)+')'); return w.generarICS().replace(/\r\n /g,'').split('BEGIN:VEVENT').filter(b=>b.includes('moment-musica-')); };
    ok('música: apagada, sin avisos en el calendario', mus({on:false}).length===0);
    const li=mus({on:true,modo:'lista',h:450});
    ok('música: un aviso al día, a su hora, con la canción y la lista', li.length===84 && li.every(b=>/DTSTART:\d{8}T073000/.test(b) && /URL:https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}&list=/.test(b) && b.includes('BEGIN:VALARM')));
    ok('música: canción fija', mus({modo:'fija',url:'GTWnvIad1x4'}).every(b=>b.includes('watch?v=GTWnvIad1x4')));
    ok('música: audios propios, el enlace abre Moment', mus({modo:'archivos',arch:[{id:'a1',nombre:'x.mp3'}]}).every(b=>b.includes('URL:'+w.eval('WEB_APP_URL'))));
    ok('música: sin audios, sin avisos', mus({arch:[]}).length===0);
    mus({on:false,modo:'lista'}); }
  ok('Ajustes web: sin estadísticas, con la opinión y el límite del calendario', !st.includes(w.t('set_stats')) && !st.includes('openResetStats') && st.includes('enviarFeedback()') && st.includes(w.t('av_web_txt')) && !st.includes(w.t('av_txt')));
  w.eval("ob.modo='propio'"); w.renderOnboarding(3);
  const obPr=d.getElementById('main').innerHTML;
  ok('bienvenida web, personalizado: sin descargar aún el calendario vacío', !obPr.includes('descargarICS()') && obPr.includes(w.t('ob_cal_propio')));
  w.eval("ob.modo='patron'");

  // ---------- dónde se guardan los datos (solo web) ----------
  // Tres opciones: en este navegador, solo en una copia suya, o en ningún sitio.
  { w.renderOnboarding('guardar');
    const obG=d.getElementById('main').innerHTML;
    ok('la bienvenida pregunta dónde se guardan los datos',
      ['navegador','copia','nada'].every(m=>obG.includes("obGuardado('"+m+"')")) && obG.includes(w.t('alm_aviso')));

    w.eval('setCollapsed={}'); w.gotoTab('set'); w.renderSet();
    const stG=d.getElementById('main').innerHTML;
    ok('Ajustes web: se puede cambiar dónde se guardan los datos',
      ['navegador','copia','nada'].every(m=>stG.includes("cambiarGuardado('"+m+"')"))
      && stG.includes('class="modo sel" aria-pressed="true" onclick="cambiarGuardado(\'navegador\')"'));

    ok('de partida, en este navegador', w.eval("guardadoActual()")==='navegador' && w.eval('guardadoElegido()')===true);

    // Al pedir que no se guarde nada: el navegador se vacía y lo de antes sigue vivo en memoria
    w.eval("LS.set('mpt_cfgprueba', 7); fijarGuardado('nada')");
    ok('sin guardar nada: el navegador queda vacío',
      w.localStorage.getItem('mpt_cfgprueba')===null && w.localStorage.getItem('mpt_cfg')===null
      && w.localStorage.getItem('mpt_accept')===null);
    ok('sin guardar nada: lo configurado sigue durante la visita',
      w.eval("LS.get('mpt_cfgprueba',0)")===7 && w.eval("LS.get('mpt_cfg',null)")!==null && w.eval('aceptado()')===true);
    w.eval("LS.set('mpt_cfgprueba2', 8)");
    ok('sin guardar nada: lo nuevo tampoco se escribe en el navegador',
      w.localStorage.getItem('mpt_cfgprueba2')===null && w.eval("LS.get('mpt_cfgprueba2',0)")===8);

    // Y al volver al navegador, se lleva lo que hay
    w.eval("fijarGuardado('navegador')");
    ok('al volver al navegador, se guarda lo que había',
      w.eval("guardadoActual()")==='navegador' && w.localStorage.getItem('mpt_cfg')!==null
      && JSON.parse(w.localStorage.getItem('mpt_cfgprueba2'))===8
      && JSON.parse(w.localStorage.getItem('mpt_guardado'))==='navegador');
    w.eval("LS.remove('mpt_cfgprueba'); LS.remove('mpt_cfgprueba2')");
  }

  console.log(res.join('\n'));
  const fallos=res.filter(r=>r.startsWith('MAL')).length;
  console.log('\nRESULTADO: ' + (fallos===0 ? 'TODO OK ('+res.length+')' : 'FALLOS ('+fallos+')'));
  process.exit(fallos ? 1 : 0);
 }catch(e){ console.log(res.join('\n')); console.log('EXCEPCIÓN:', e.message); process.exit(1); }
}, 2500);
