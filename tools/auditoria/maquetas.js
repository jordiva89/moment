// Maquetas: todas las pantallas de Moment, sacadas de la app real.
//
//   npm i --no-save playwright && npx playwright install chromium
//   node tools/auditoria/maquetas.js ../maquetas            # carpeta de salida, fuera del repositorio
//   node tools/auditoria/maquetas.js ../maquetas --lienzo   # además, archivos .dc.html y canvas.json
//
// Por cada pantalla deja un .html independiente (textos y estilos editables) y un .png de la app
// tal cual, más indice.html con todas. Con --lienzo prepara el formato del lienzo Design de Claude:
// las imágenes se suben aparte y sus direcciones se pasan con ICONO=… y NOVENO=… (variables de entorno).
// Las pantallas y cómo llegar a ellas están en FLOWS: al añadir una a la app, añadirla ahí.
const {chromium}=require('playwright'), fs=require('fs'), path=require('path'), http=require('http');
const WWW=path.join(__dirname,'..','..','www'), SALIDA=path.resolve(process.argv[2]||'../maquetas'), LIENZO=process.argv.includes('--lienzo');
const TIPO={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/json'};
const servidor=http.createServer((q,r)=>{ const f=path.join(WWW,path.normalize(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));
  if(!f.startsWith(WWW)||!fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200,{'Content-Type':TIPO[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
const W=390;
const SER=()=>{
  const root={}; for(const p of ['--crema','--crema2','--oscuro','--oscuro2','--verde','--verde2','--dorado','--terracota','--gris','--radius']) root[p]=getComputedStyle(document.documentElement).getPropertyValue(p).trim();
  const spec=s=>{ s=s.replace(/::?(hover|active|focus-visible|focus|disabled|checked|first-child|last-child)/g,'.x'); return (s.match(/#/g)||[]).length*10000+(s.match(/[.\[]/g)||[]).length*100+(s.match(/(^|[\s>+~])[a-z]/gi)||[]).length; };
  const rules=[]; let n=0;
  const walk=rs=>{ for(const r of rs){ if(r.type===4){ if(matchMedia(r.conditionText||r.media.mediaText).matches) walk(r.cssRules); } else if(r.selectorText){ for(const s of r.selectorText.split(/,(?![^(]*\))/)) if(s.trim()!=='*' && !/^(html|body)/.test(s.trim())&& !/::/.test(s)) rules.push({s:s.trim(),sp:spec(s),n:n++,css:r.style.cssText}); } } };
  for(const sh of document.styleSheets) walk(sh.cssRules);
  const NC=['cursor','-webkit-tap-highlight-color','transition','user-select','-webkit-user-select','touch-action','outline','animation','will-change','-webkit-overflow-scrolling','overscroll-behavior','pointer-events','overflow-anchor'];
  const vars=t=>{ for(let i=0;i<3;i++) t=t.replace(/var\((--[\w-]+)(?:,([^()]*))?\)/g,(m,a,b)=>root[a]||b||getComputedStyle(document.documentElement).getPropertyValue(a).trim()); return t.replace(/env\([^)]*\)/g,'0px'); };
  const estilo=(el,extra)=>{ const tmp=document.createElement('div').style; let acc='';
    rules.filter(r=>{try{return el.matches(r.s)}catch(e){return false}}).sort((a,b)=>a.sp-b.sp||a.n-b.n).forEach(r=>acc+=r.css+';');
    tmp.cssText=vars(acc+(el.getAttribute('style')||'')+';'+(extra||'')); NC.forEach(p=>tmp.removeProperty(p));
    return tmp.cssText.replace(/ !important/g,''); };
  const E=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\{\{/g,'{ {'), A=s=>E(s).replace(/"/g,'&quot;');
  const VOID=['img','input','br','hr'];
  window.SER=(el,extra)=>{
    if(el.nodeType===3) return E(el.data.replace(/\s+/g,getComputedStyle(el.parentNode).whiteSpace.startsWith('pre')?'$&':' ')); if(el.nodeType!==1) return '';
    const cs=getComputedStyle(el), tag=el.tagName.toLowerCase();
    if(cs.display==='none' || tag==='script' || tag==='style') return '';
    let st=estilo(el,extra), at='';
    if(tag==='svg'){ const c=el.cloneNode(true); [...c.querySelectorAll('*'),c].forEach(x=>{[...x.attributes].forEach(a=>{ if(/^on|^tabindex|^class$/.test(a.name)) x.removeAttribute(a.name); });});
      const org=[el,...el.querySelectorAll('*')], cp=[c,...c.querySelectorAll('*')]; org.forEach((o,i)=>{ const s=estilo(o); if(s) cp[i].setAttribute('style',s); });
      if(!el.style.width && !el.getAttribute('width')) c.setAttribute('width',Math.round(el.getBoundingClientRect().width));
      return vars(c.outerHTML.replace(/ xmlns="[^"]*"/g,'')); }
    if(tag==='audio') return `<div style="height:44px;border-radius:22px;background:#e9e2d2;display:flex;align-items:center;padding:0 16px">▶ 0:00</div>`;
    let t=tag, href='';
    const oc=el.getAttribute('onclick')||'';
    const m=el.dataset.tab||(oc.match(/matAbrir\('(\w+)'\)/)||[])[1];
    if(m && window.LINKS[m]){ t='a'; href=window.LINKS[m]; const tmp=document.createElement('div').style; tmp.cssText=st; tmp.textDecoration='none'; if(!tmp.color) tmp.color=cs.color; if(tag==='button' && !tmp.textAlign) tmp.textAlign='center'; if(!tmp.fontSize) tmp.fontSize=cs.fontSize; st=tmp.cssText; }
    if(t==='a' && !href) href='#';
    if(tag==='img') at+=` src="${el.src.includes('icon-192')?'@@ICON@@':A(el.getAttribute('src')||'')}" alt="${A(el.alt||'')}"`;
    if(tag==='input'){ at+=` type="${el.type}"`; if(el.type==='checkbox'||el.type==='radio'){ if(el.checked) at+=' checked=""'; } else if(el.type!=='file'){ if(el.value) at+=` value="${A(el.value)}"`; if(el.min) at+=` min="${el.min}" max="${el.max}"`; } if(el.placeholder) at+=` placeholder="${A(el.placeholder)}"`; if(!el.closest('label')) at+=` aria-label="${A(el.getAttribute('aria-label')||el.placeholder||el.id||'campo')}"`; }
    if(tag==='textarea') at+=` placeholder="${A(el.placeholder||'')}" aria-label="${A(el.placeholder||'texto')}"`;
    if(tag==='select') at+=` aria-label="${A(el.options[el.selectedIndex]?.text||'opción')}"`;
    if((tag==='button')&&el.disabled) at+=' disabled=""';
    if(tag==='details'&&el.open) at+=' open=""';
    const al=el.getAttribute('aria-label'); if(al && tag!=='input') at+=` aria-label="${A(al)}"`;
    if(href) at=` href="${href}"`+at;
    if(st) at+=` style="${A(st)}"`;
    if(VOID.includes(tag)) return `<${tag}${at}>`;
    let inn=tag==='select' ? `<option>${E(el.options[el.selectedIndex]?.text||'')}</option>` : tag==='textarea' ? E(el.value) : [...el.childNodes].map(x=>window.SER(x)).join('');
    return `<${t}${at}>${inn}</${t}>`;
  };
};
const MOCK=()=>{ const P=v=>Promise.resolve(v), ok={remove(){}};
  window.Capacitor={isNativePlatform:()=>true,Plugins:{Ajustes:{renombrarCanal:()=>P(),abrirPantalla:()=>P(),compartirArchivo:()=>P(),guardarDescarga:()=>P(),listarArchivosMoment:()=>P({archivos:[]}),infoDispositivo:()=>P({fabricante:'realme',modelo:'RMX3521',dispositivo:'RE54C4',android:'14',sdk:34,pantalla:'1080x2400',densidad:2.75,canalAlarma:'importancia 4',bateriaExenta:false,nomolestar:1})},
  LocalNotifications:{checkPermissions:()=>P({display:'granted'}),requestPermissions:()=>P({display:'granted'}),schedule:()=>P(),cancel:()=>P(),getPending:()=>P({notifications:[]}),addListener:()=>P(ok),removeAllListeners:()=>P(),createChannel:()=>P(),listChannels:()=>P({channels:[]}),deleteChannel:()=>P(),registerActionTypes:()=>P()},App:{addListener:()=>P(ok),removeAllListeners:()=>P()}}}; };
const S=(id,title,js,o)=>({id,title,js,...o});
const solo=sec=>`gotoTab('set');setCollapsed={patron:1,stats:1,notif:1,share:1,cuenta:1};setCollapsed['${sec}']=0;renderSet()`;
const FLOWS=[
 {pg:'ob',native:true,fresh:true,rows:[
  ['Primeros pasos',[S('Splash','Pantalla de carga','',{mode:'splash'}),S('ObIdioma','Idioma',"renderOnboarding('lang')"),S('ObAceptacion','Aceptación',"setLang('es');ob._langDone=true;renderAceptacion('ob')"),S('ObCopia','¿Tienes una copia?',"LS.set('mpt_accept',{v:1,ts:1});renderOnboarding('import')"),S('ObModo','Elegir una forma de empezar',"renderOnboarding('modo')")]],
  ['Modo patrón',[S('ObPatronHora','Patrón · hora de inicio',"ob.modo='patron';renderOnboarding(0)"),S('ObPatronFrecuencia','Patrón · cada cuánto',"renderOnboarding(1)"),S('ObPatronPeriodo','Patrón · periodo activo',"renderOnboarding(2)"),S('ObAvisos','Avisos (última pantalla)',"renderOnboarding(3)")]],
  ['Modo al azar, propio y abrir y cerrar el día',[S('ObAzarFranja','Al azar · franja',"ob.modo='azar';renderOnboarding('az1')"),S('ObAzarCuantas','Al azar · cuántas',"renderOnboarding('az2')"),S('ObAzarCategorias','Al azar · categorías',"renderOnboarding('az3')"),S('ObPropio','A mi manera',"ob.modo='propio';renderOnboarding('pr')"),S('ObDia','Abrir y cerrar el día',"ob.modo='patron';ob.dia=true;renderOnboarding('dia')")]]]},
 {pg:'app',native:true,rows:[
  ['Agenda',[S('Agenda','Agenda',"gotoTab('home')"),S('AgendaAbierta','Agenda · dos prácticas abiertas',"expandedSlots=new Set([dayState.plan.findIndex(x=>!x.done&&eff(x)>nowMins())]);renderHome()"),S('Practica','Práctica a pantalla completa',"openFullPractice(dayState.plan[0].pid)"),S('NuevoMomento','Crear un Momento para ti',"gotoTab('home');openEventForm()",{mode:'modal'}),S('RelojHora','Reloj',"closeModal();abrirReloj(570,()=>{})",{mode:'reloj'})]],
  ['Biblioteca',[S('Biblioteca','Biblioteca',"document.getElementById('relojov')?.remove();gotoTab('lib')",{maxItems:12}),S('BibliotecaAbierta','Biblioteca · práctica abierta',"expandedLib=new Set([libVisibles()[0].id]);renderLibList()",{maxItems:5}),S('NuevaPractica','Añadir una práctica propia',"openAddForm()",{mode:'modal'}),S('PreguntaCompartir','¿Compartir la práctica creada?',"closeModal();_pendienteCompartir={title:'Respiración de la calma',cat:'respiracion',text:'Inspirar en 4, espirar en 6.'};preguntarCompartir()",{mode:'modal'}),S('ConstelacionIA','Constelación con ayuda de la IA',"closeModal();abrirConstelacionIA()",{mode:'modal'})]],
  ['El Noveno Camino y Materia',[S('NovenoCamino','El Noveno Camino',"closeModal();gotoTab('fav');ncCollapsed={citas:1};renderFav()"),S('NovenoCitas','El Noveno Camino · citas',"ncCollapsed={texto:1};renderFav()",{maxH:7600}),S('Materia','Materia',"gotoTab('body')"),S('CuerpoFisico','Materia · Cuerpo físico',"matAbrir('cuerpo')"),S('CuerpoPlan','Cuerpo físico · con zonas elegidas y plan',"cuerpo.sel=['pecho','espalda','abdomen'].filter(x=>true);",{plan:true}),S('DespertarMusica','Materia · Despertar con música',"matAbrir('despertar');despCfg().on=true;renderMateria()"),S('Noche','Materia · Noche sin pantallas',"matAbrir('noche')"),S('Habitos','Materia · Hábitos digitales',"matAbrir('habitos')")]],
  ['Ajustes',[S('Ajustes','Ajustes · todo plegado',"gotoTab('set');setCollapsed={patron:1,stats:1,notif:1,share:1,cuenta:1};renderSet()"),S('AjustesPracticas','Ajustes · prácticas',solo('patron')),S('AjustesNotificaciones','Ajustes · notificaciones',solo('notif')),S('AjustesCompartir','Ajustes · compartir',solo('share')),S('AjustesEstadisticas','Ajustes · estadísticas',solo('stats')),S('AjustesPrivacidad','Ajustes · datos y privacidad',solo('cuenta'))]],
  ['Ventanas',[S('GuiaAvisos','Guía de avisos con el móvil bloqueado',"abrirGuiaBloqueado()",{mode:'modal'}),S('BorrarEstadisticas','Borrar estadísticas',"closeModal();openResetStats()",{mode:'modal'})]]]},
 {pg:'web',native:false,rows:[['Solo lo que cambia en la web',[S('WebCalendario','Web · tu calendario',solo('notif')),S('WebCompartir','Web · compartir',solo('share')),S('WebOpinion','Web · tu opinión',solo('stats')),S('WebMusica','Web · despertar con música',"matAbrir('despertar');despCfg().on=true;renderMateria()"),S('WebNoche','Web · noche sin pantallas',"matAbrir('noche')")]]]}
];
(async()=>{ await new Promise(r=>servidor.listen(0,'127.0.0.1',r)); const PORT=servidor.address().port;
 const b=await chromium.launch(); const out={}; fs.mkdirSync(SALIDA,{recursive:true});
 for(const f of FLOWS){ const c=await b.newContext({viewport:{width:W,height:844},serviceWorkers:'block',locale:'es-ES',timezoneId:'Europe/Madrid'}); const p=await c.newPage(); p.on('pageerror',e=>console.log('ERROR',f.pg,e.message.slice(0,150)));
  await p.clock.install({time:new Date('2026-12-30T10:20:00+01:00')});
  if(f.native) await p.addInitScript(MOCK);
  await p.addInitScript(fr=>{ window.LINKS={}; if(localStorage.length) return; localStorage.setItem('mpt_lang','"es"'); if(!fr){ localStorage.setItem('mpt_accept','{"v":1,"ts":1}'); localStorage.setItem('mpt_cfg',JSON.stringify({startH:8,startM:0,freq:2,span:14,favPerDay:0,catsPref:{},visDia:false})); }},!!f.fresh);
  await p.goto(`http://127.0.0.1:${PORT}/`); 
  const shots=[];
  for(const [rt,list] of f.rows) for(const s of list){
    if(s.mode!=='splash' && !p._w){ await p.clock.runFor(6000); await p.waitForTimeout(300); p._w=1; }
    
    await p.evaluate(SER);
    await p.evaluate(({ob})=>{ window.LINKS=ob?{}:{home:'Agenda.dc.html',lib:'Biblioteca.dc.html',fav:'NovenoCamino.dc.html',body:'Materia.dc.html',set:'Ajustes.dc.html',cuerpo:'CuerpoFisico.dc.html',despertar:'DespertarMusica.dc.html',noche:'Noche.dc.html',habitos:'Habitos.dc.html'}; },{ob:f.pg==='ob'});
    try{ if(s.plan) await p.evaluate(()=>{ cuerpo.sel=CUERPO_IDS.slice(0,3); czCollapsed={}; renderCuerpo(); });
      else await p.evaluate(s.js); }catch(e){ console.log('FALLA',s.id,e.message.slice(0,200)); }
    await p.clock.runFor(700); await p.waitForTimeout(80);
    const r=await p.evaluate(({mode,maxItems,maxH})=>{ const q=x=>document.querySelector(x);
      const base='width:390px;box-sizing:border-box;background:#F4EDDE;color:#2B241C;font-family:system-ui,-apple-system,Roboto,\'Noto Sans\',sans-serif;font-size:16px;';
      if(maxItems){ [...document.querySelectorAll('#liblist .ditem')].slice(maxItems).forEach(x=>x.remove()); }
      if(maxH){ const c=[...document.querySelectorAll('[data-nc=citas]>div>div')]; while(document.getElementById('main').scrollHeight>maxH && c.length) c.pop().remove(); }
      if(mode==='splash') return base.replace('#F4EDDE','#2B241C')&&{h:844,html:`<div style="${base}height:844px;position:relative;background:#2B241C;overflow:hidden">${SER(q('#splash'),'position:absolute')}</div>`};
      if(mode==='modal'){ const m=q('#modalContent'), h=Math.max(844,m.scrollHeight+70); return {h,html:`<div style="${base}min-height:${h}px;background:#7E766A;display:flex;flex-direction:column;justify-content:flex-end">${SER(m,'max-height:none;overflow:visible;width:100%;animation:none')}</div>`}; }
      if(mode==='reloj'){ return {h:844,html:`<div style="${base}height:844px;position:relative;background:#7E766A">${SER(q('#relojov').firstElementChild,'position:absolute;left:35px;top:200px;width:320px')}</div>`}; }
      const nav=!q('#nav').classList.contains('hidden'); const H=Math.max(844,Math.ceil(q('#main').getBoundingClientRect().height+q('header.top').getBoundingClientRect().height));
      return {h:H,html:`<div style="${base}min-height:${H}px;display:flex;flex-direction:column">${SER(q('header.top'),'position:static')}${SER(q('#main'),nav?'padding-bottom:18px':'')}${nav?SER(q('#nav'),'position:static'):''}</div>`}; },{mode:s.mode,maxItems:s.maxItems,maxH:s.maxH});
    await p.screenshot({path:path.join(SALIDA,s.id+'.png'),fullPage:!s.mode});
    out[s.id]={...r,title:s.title,pg:f.pg,row:rt};
  }
  await c.close(); }

 // --- salida ---
 const E=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;'), PG={app:'App Android',ob:'Bienvenida',web:'Web'};
 const datos=f=>'data:image/png;base64,'+fs.readFileSync(path.join(WWW,f)).toString('base64');
 const p=await b.newPage({viewport:{width:W,height:844}}), CSS='<style>*{box-sizing:border-box}body{margin:0}a{color:#C4622D}</style>';
 for(const [k,v] of Object.entries(out)){
  const doc=`<!doctype html><html lang="es"><meta charset="utf-8"><title>${E(v.title)}</title>${CSS}${v.html.replace(/@@ICON@@/g,datos('icon-192.png')).replace(/noveno-es\.png/g,datos('noveno-es.png')).replace(/([A-Za-z]+)\.dc\.html/g,'$1.html')}</html>`;
  fs.writeFileSync(path.join(SALIDA,k+'.html'),doc); await p.setContent(doc);
  const alto=await p.evaluate(()=>Math.round(document.body.lastElementChild.getBoundingClientRect().height)); v.alto=alto<=844?844:alto+40; }
 fs.writeFileSync(path.join(SALIDA,'indice.html'),`<!doctype html><html lang="es"><meta charset="utf-8"><title>Maquetas de Moment</title><body style="font-family:system-ui;margin:24px">`+Object.keys(PG).map(g=>`<h1>${PG[g]}</h1><div style="display:flex;flex-wrap:wrap;gap:24px">`+Object.entries(out).filter(([,v])=>v.pg===g).map(([k,v])=>`<a href="${k}.html" style="width:200px;color:#222"><img src="${k}.png" alt="" style="width:200px;height:430px;object-fit:cover;object-position:top;border:1px solid #ccc"><br>${E(v.title)}</a>`).join('')+'</div>').join('')+'</body></html>');
 if(LIENZO){ const dir=path.join(SALIDA,'project'), boards={}, order=[], notes={}; fs.mkdirSync(dir,{recursive:true}); const fn=k=>(k==='Agenda'?'Main':k)+'.dc.html';
  for(const g of Object.keys(PG)){ let y=0; const filas=[...new Set(Object.values(out).filter(v=>v.pg===g).map(v=>v.row))];
   filas.forEach((fila,fi)=>{ const ks=Object.keys(out).filter(k=>out[k].pg===g&&out[k].row===fila); let alto=0;
    ks.forEach((k,i)=>{ const v=out[k], h=v.alto; alto=Math.max(alto,h);
     const m=v.html.replace(/@@ICON@@/g,process.env.ICONO||'').replace(/noveno-es\.png/g,process.env.NOVENO||'').replace(/Agenda\.dc\.html/g,'Main.dc.html').replace(/min-height:\d+px/,`min-height:${h}px`);
     boards[fn(k)]={x:i*470,y,w:W,h,title:v.title,page:g,...(m.includes('href="Main.dc.html"')?{is_interactive:true}:{})}; order.push(fn(k));
     fs.writeFileSync(path.join(dir,fn(k)),`<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<title>${E(v.title)}</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<style>\n*{box-sizing:border-box}\nbody{margin:0}\na{color:#C4622D}a:hover{color:#48583A}\n</style>\n</helmet>\n${m}\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${W},"height":${h}}}'>\nclass Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}\n</script>\n</body>\n</html>\n`); });
    notes[g+fi]={x:0,y:y-240,text:fila,kind:'title1',maxW:Math.max(900,ks.length*470-80),page:g}; y+=alto+420; }); }
  fs.writeFileSync(path.join(dir,'canvas.json'),JSON.stringify({v:3,createdOnFiles:{v:1,at:new Date().toISOString().slice(0,19)+'Z'},title:'Moment: maquetas',launch:{view:'canvas',page:'app'},pages:Object.entries(PG).map(([id,name])=>({id,name})),boards,order,notes,designSystems:[]},null,1)); }
 console.log(Object.keys(out).length+' pantallas en '+SALIDA); await b.close(); servidor.close(); })();
