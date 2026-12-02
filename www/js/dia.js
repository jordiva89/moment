/* Moment · Abrir y cerrar el día, y días libres
   El cuarto modo de prácticas propuestas (mañana, recuerdo de sí y noche), las
   respuestas de la mañana que se repasan por la noche, los días libres y la vista
   de la semana de la Agenda.

   Script clásico: comparte el ámbito global con los demás módulos de js/, que
   index.html carga en orden (ver la tabla en DOCUMENTACION-TECNICA.md). El orden
   solo importa para lo que se ejecuta al cargar; las funciones se llaman después.

   Los ajustes viven en cfg.dia y cfg.libres (forma y valores de partida en
   configuracion.js, saneado en saneado.js). Los textos del modo, en contenido.js
   (DIA_ES, DIA_EN); las prácticas, en practices.js (categoría «diario»). */

// Prácticas de cada momento del día. La primera de cada bloque es la que lleva la
// entrada de la Agenda (pid): así los avisos, las métricas y «hecha» funcionan igual
// que con cualquier otra propuesta.
const DIA_IDS = {quietud:'p209', intencion:'p210', visual:'p211', recuerdo:'p212', repaso:'p213', espejo:'p214', perdon:'p215'};
const DIA_BLOQUES = {
  m: ['p209','p210','p211'],   // mañana: quietud, intención, visualización
  d: ['p212'],                 // durante el día: recuerdo de sí
  n: ['p213','p214','p215'],   // noche: repaso, espejo, perdonar y perdonarme
};
const DIA_CADA_MAX = 6, DIA_N_MAX = 6;
const DIARIO_DIAS = 31;        // respuestas de la mañana que se guardan (días)

function diaActivo(){ return !!(cfg && cfg.dia && cfg.dia.on); }
function diaTxt(){ return getLang()==='en' ? DIA_EN : DIA_ES; }
function diaAjustar(c){
  c.mModo = c.mModo==='hora' ? 'hora' : 'primera';
  c.dModo = c.dModo==='azar' ? 'azar' : 'cada';
  c.nModo = c.nModo==='ultima' ? 'ultima' : 'hora';
  c.dCada = Math.max(1, Math.min(DIA_CADA_MAX, parseInt(c.dCada,10) || 3));
  c.dN = Math.max(1, Math.min(DIA_N_MAX, parseInt(c.dN,10) || 2));
  return c;
}

/* ---- Días libres ---- */
function libresCfg(){ if(!cfg.libres) cfg.libres=libresPorDefecto(); return cfg.libres; }
function esDiaLibre(dstr){
  const r = cfg && cfg.libres && cfg.libres.rangos;
  return Array.isArray(r) && r.some(x=>x && x.a<=dstr && dstr<=x.b);
}
// Horas de las prácticas básicas de un día libre: repartidas sobre el patrón guardado
// (aunque esté apagado, sus horas siguen ahí): la del medio; la primera y la última;
// o la primera, la del medio y la última.
function horasBasicas(){
  const n = cfg && cfg.libres ? Math.max(0, Math.min(3, cfg.libres.basicas|0)) : 0;
  const ts = slotTimesDe(cfg);
  if(!n || !ts.length) return [];
  const u = ts.length-1, med = Math.floor(u/2);
  const idx = n===1 ? [med] : n===2 ? [0, u] : [0, med, u];
  return [...new Set(idx)].map(k=>ts[k]);
}

/* ---- Las entradas del día ----
   Mañana a la hora de la primera práctica (o a una hora fija), noche a una hora
   elegida (o a la de la última práctica) y, si se quiere, el recuerdo de sí entre
   las dos. Si la mañana o la noche caen a la misma hora que una propuesta que eligió
   la app (patrón o azar), la sustituyen: así no suenan dos avisos a la vez. Lo que
   eligió la persona (momentos propios, una constelación concreta) se respeta.
   No mira la pausa de la biblioteca: este modo lo ha activado la persona. */
function diaEntradas(entries){
  if(!diaActivo()) return entries;
  const c = diaAjustar(Object.assign(diaPorDefecto(), cfg.dia));
  const orden = entries.slice().sort((a,b)=>a.time-b.time);
  const primera = orden.length ? orden[0].time : null;
  const ultima = orden.length ? orden[orden.length-1].time : null;
  const m = c.mModo==='hora' ? c.mh : (primera!==null ? primera : cfg.startH*60+cfg.startM);
  let n = (c.nModo==='ultima' && ultima!==null && ultima>m) ? ultima : c.nh;
  if(n<=m) n += 1440;                   // una noche después de medianoche
  const deLaApp = e=>!e.ev && !e.fija && !e.dm;
  for(let k=entries.length-1; k>=0; k--){
    if(deLaApp(entries[k]) && (entries[k].time===m || entries[k].time===n)) entries.splice(k,1);
  }
  entries.push({time:m, pid:DIA_BLOQUES.m[0], dm:'m'});
  entries.push({time:n, pid:DIA_BLOQUES.n[0], dm:'n'});
  if(c.dOn) diaHorasRecuerdo(c, m, n, entries.map(e=>e.time))
    .forEach(h=>entries.push({time:h, pid:DIA_BLOQUES.d[0], dm:'d'}));
  return entries;
}
// Horas del recuerdo de sí, entre la mañana y la noche, a 10 minutos como poco de
// cualquier otra propuesta. «Cada X horas» se corre un cuarto de hora si choca; «al
// azar» elige minutos sueltos, separados entre sí al menos 45 minutos.
function diaHorasRecuerdo(c, m, n, ocupadas){
  const libre = h=>ocupadas.every(o=>Math.abs(o-h)>=10);
  const out = [];
  if(c.dModo==='cada'){
    const paso = c.dCada*60;
    for(let h=m+paso; h<n-15; h+=paso){
      let x=h;
      for(let k=0; k<4 && !libre(x); k++) x+=15;
      if(x<n-15 && libre(x)){ out.push(x); ocupadas=ocupadas.concat(x); }
    }
    return out;
  }
  const cand=[];
  for(let h=m+30; h<=n-30; h++) if(libre(h)) cand.push(h);
  shuffle(cand);
  for(const h of cand){
    if(out.length>=c.dN) break;
    if(out.every(x=>Math.abs(x-h)>=45)) out.push(h);
  }
  return out.sort((a,b)=>a-b);
}

/* ---- Preguntas del día ----
   Rotan por fecha, no al azar: así la misma fecha da siempre las mismas preguntas
   (en Hoy y en Mañana, y al volver a abrir la app). */
function diaNum(dstr){ const [y,m,d]=dstr.split('-').map(Number); return Math.floor(Date.UTC(y,m-1,d)/864e5); }
function preguntaRota(dstr){ const L=diaTxt().mananaRota; return L[diaNum(dstr)%L.length]; }
// Dos preguntas cada noche del banco (que incluye las de la ley del espejo): nunca la
// misma dos veces, y la pareja va cambiando con los días.
function preguntasNoche(dstr){
  const L=diaTxt().noche, k=diaNum(dstr), i=k%L.length;
  const j=(i + 5 + Math.floor(k/L.length)%6) % L.length;
  return [L[i], L[j]];
}

/* ---- Lo que se escribe por la mañana ----
   Opcional y solo en el móvil (mpt_diario): {AAAA-MM-DD: {m: texto}}. Por la noche
   se muestra para repasarlo. Se guardan los últimos DIARIO_DIAS días. El texto nunca
   sale del móvil: ni en las métricas ni en ningún correo. */
function diarioLeer(dstr){ const d=LS.get('mpt_diario', {}); return (d && d[dstr] && typeof d[dstr].m==='string') ? d[dstr].m : ''; }
function diarioGuardar(dstr, txt){
  const d=LS.get('mpt_diario', {}) || {};
  const v=String(txt||'').slice(0, 2000);
  if(v.trim()) d[dstr]={m:v}; else delete d[dstr];
  const claves=Object.keys(d).sort();
  claves.slice(0, Math.max(0, claves.length-DIARIO_DIAS)).forEach(k=>delete d[k]);
  LS.set('mpt_diario', d);
}

/* ---- Cómo se ve en la Agenda y en los avisos ---- */
function diaTitulo(dm){ return t(dm==='m' ? 'dia_m_tit' : dm==='n' ? 'dia_n_tit' : 'dia_d_tit'); }
function entradaTitulo(s, p){ return s && s.dm ? diaTitulo(s.dm) : (p ? p.title : ''); }
// Texto de la notificación: el título del bloque y las prácticas que lo forman
function entradaAviso(s, p, evd){
  if(s && s.dm){
    if(s.dm==='d'){ const r=byId(DIA_IDS.recuerdo); return diaTitulo('d')+' — '+(r ? r.text.replace(/\s+/g,' ').slice(0,80)+'…' : ''); }
    return diaTitulo(s.dm)+' — '+DIA_BLOQUES[s.dm].map(id=>(byId(id)||{}).title).filter(Boolean).join(' · ');
  }
  return (evd ? evd.title+': ' : '')+p.title+' — '+p.text.slice(0, evd ? 70 : 80)+'…';
}
function listaPreguntas(L){ return `<ul class="diapreg">${L.map(q=>`<li>${esc(q)}</li>`).join('')}</ul>`; }
// Cuerpo de una entrada del modo: las prácticas del bloque, una tras otra, con lo que
// cambia cada día. editable = se puede escribir (la mañana de hoy).
function diaCuerpoHTML(s, dstr, editable){
  const T=diaTxt();
  return DIA_BLOQUES[s.dm].map((id,k)=>{
    const p=byId(id); if(!p) return '';
    let cuerpo=`<div class="ptext">${esc(p.text)}</div>`, extra='';
    if(id===DIA_IDS.intencion){
      cuerpo=`<p class="diaint">${t('dia_int_txt')}</p>${listaPreguntas(T.manana)}
        <p class="diaint">${t('dia_int_hoy')}</p><p class="diahoy">${esc(preguntaRota(dstr))}</p>`;
      if(editable) extra=`<label class="fld" for="dia_resp" style="margin-top:10px">${t('dia_resp_lbl')}</label>
        <textarea id="dia_resp" rows="3" maxlength="2000" placeholder="${esc(t('dia_resp_ph'))}" oninput="diarioGuardar('${dstr}', this.value)">${esc(diarioLeer(dstr))}</textarea>
        <p class="muted" style="font-size:.78rem;margin:4px 0 0">${t('dia_resp_priv')}</p>`;
    }
    if(id===DIA_IDS.repaso && editable!==null){
      const r=diarioLeer(dstr);
      extra=`<div class="infobox" style="margin-top:10px"><b>${t('dia_resp_noche')}</b><br>${r ? `<span style="white-space:pre-line">${esc(r)}</span>` : `<span class="muted">${t('dia_resp_nada')}</span>`}</div>`;
    }
    if(id===DIA_IDS.espejo) extra=`<p class="diaint" style="margin-top:10px">${t('dia_noche_preg')}</p>${listaPreguntas(preguntasNoche(dstr))}`;
    const enlace=enlaceSeguro(p.link)?`<a class="plink" href="${esc(enlaceSeguro(p.link))}" target="_blank" rel="noopener noreferrer">${t('open_ex')}</a>`:'';
    return `<div class="diapaso"><h5>${DIA_BLOQUES[s.dm].length>1 ? (k+1)+'. ' : ''}${esc(p.title)}</h5>${cuerpo}${enlace}${extra}</div>`;
  }).join('');
}

/* ---- Presentación y ajustes (bienvenida 'ob' y Ajustes 'cfg') ---- */
function diaPresentacionHTML(){
  const T=diaTxt();
  return `<blockquote class="diacita">${esc(T.presentacion)}</blockquote>
    <ul class="diafuentes">${T.fuentes.map(f=>`<li><b>${esc(f[0])}</b> · ${esc(f[1])}</li>`).join('')}</ul>`;
}
function diaObj(ctx){
  if(ctx==='ob'){ if(!ob.diaCfg) ob.diaCfg=diaPorDefecto(); return ob.diaCfg; }
  if(!cfg.dia) cfg.dia=diaPorDefecto();
  return cfg.dia;
}
function diaRefrescar(ctx){ diaAjustar(diaObj(ctx)); if(ctx==='ob') renderOnboarding(ob._paso); else applyCfg(); }
function diaSet(ctx, k, v){ diaObj(ctx)[k]=v; diaRefrescar(ctx); }
function diaPaso(ctx, k, d){ const c=diaObj(ctx); c[k]=(parseInt(c[k],10)||0)+d; diaRefrescar(ctx); }
function diaHora(ctx, k, e){ const c=diaObj(ctx); abrirReloj(c[k], m=>{ c[k]=m; diaRefrescar(ctx); }, faseDe(e)); }
function diaToggle(on){
  diaObj('cfg').on=!!on;
  if(on) statUso('dia');
  applyCfg();
}
// Opción de radio; «extra» (la hora elegible) va debajo, sangrada, cuando está marcada
function diaRadio(ctx, k, v, sel, etiqueta, extra){
  return `<label class="chkrow" style="margin:0 0 6px"><input type="radio" name="dia_${ctx}_${k}" ${sel?'checked':''} onchange="diaSet('${ctx}','${k}','${v}')"> <span>${etiqueta}</span></label>${extra||''}`;
}
function diaBotonHora(ctx, k){
  const c=diaObj(ctx);
  return `<div style="margin:0 0 8px 26px"><button type="button" class="btn ghost" style="margin:0;font-weight:700" onclick="diaHora('${ctx}','${k}',event)">🕐 ${horaPartes(c[k])}</button></div>`;
}
function diaContador(ctx, k, max, etiqueta){
  const c=diaObj(ctx), v=c[k];
  return `<div class="contador" style="margin:4px 0 6px 26px">
    <span>${etiqueta}</span>
    <button type="button" class="stp" ${v<=1?'disabled':''} onclick="diaPaso('${ctx}','${k}',-1)" aria-label="−">−</button>
    <b>${v}</b>
    <button type="button" class="stp" ${v>=max?'disabled':''} onclick="diaPaso('${ctx}','${k}',1)" aria-label="+">+</button>
  </div>`;
}
function diaAjustesHTML(ctx){
  const c=diaAjustar(diaObj(ctx));
  return `<label class="fld">🌅 ${t('dia_m_lbl')}</label>
    <p class="muted" style="margin:0 0 6px;font-size:.85rem">${t('dia_m_txt')}</p>
    ${diaRadio(ctx,'mModo','primera', c.mModo==='primera', t('dia_m_primera'))}
    ${diaRadio(ctx,'mModo','hora', c.mModo==='hora', t('dia_m_hora'), c.mModo==='hora'?diaBotonHora(ctx,'mh'):'')}
    <label class="fld">☀️ ${t('dia_d_lbl')}</label>
    <p class="muted" style="margin:0 0 6px;font-size:.85rem">${t('dia_d_txt')}</p>
    <label class="chkrow" style="margin:0 0 6px"><input type="checkbox" ${c.dOn?'checked':''} onchange="diaSet('${ctx}','dOn',this.checked)"> ${t('dia_d_on')}</label>
    ${c.dOn?`
      ${diaRadio(ctx,'dModo','cada', c.dModo==='cada', t('dia_d_cada'))}
      ${c.dModo==='cada'?diaContador(ctx,'dCada',DIA_CADA_MAX,t('dia_d_cada_n')):''}
      ${diaRadio(ctx,'dModo','azar', c.dModo==='azar', t('dia_d_azar'))}
      ${c.dModo==='azar'?diaContador(ctx,'dN',DIA_N_MAX,t('dia_d_azar_n'))+`<p class="muted" style="margin:0 0 6px 26px;font-size:.85rem">${t('dia_d_azar_txt')}</p>`:''}`:''}
    <label class="fld">🌙 ${t('dia_n_lbl')}</label>
    <p class="muted" style="margin:0 0 6px;font-size:.85rem">${t('dia_n_txt')}</p>
    ${diaRadio(ctx,'nModo','hora', c.nModo==='hora', t('dia_n_hora'), c.nModo==='hora'?diaBotonHora(ctx,'nh'):'')}
    ${diaRadio(ctx,'nModo','ultima', c.nModo==='ultima', t('dia_n_ultima'))}`;
}
// Resumen de hoy, a partir del plan ya calculado
function diaResumenHoy(){
  if(!diaActivo() || !dayState) return '';
  const de=dm=>dayState.plan.filter(s=>s.dm===dm).map(s=>fmtT(s.time));
  const m=de('m'), n=de('n'), d=de('d');
  let txt=t('dia_sum').replace('{m}', m[0]||'—').replace('{n}', n[0]||'—');
  if(d.length) txt+=' · '+t('dia_sum_d').replace('{h}', d.join(', '));
  return `<p class="muted" style="margin:10px 0 0;text-align:center"><b>${txt}</b></p>`;
}
function diaBloqueAjustes(){
  return `<div class="subcaja">
    ${diaPresentacionHTML()}
    ${diaAjustesHTML('cfg')}
    ${diaResumenHoy()}
  </div>`;
}

/* ---- Días libres: Ajustes ---- */
function libresFuturos(){ return libresCfg().rangos.filter(r=>r.b>=todayStr()); }
function libreAnadir(){
  const a=(document.getElementById('lb_a')||{}).value, b=(document.getElementById('lb_b')||{}).value || a;
  const ok=/^\d{4}-\d{2}-\d{2}$/;
  if(!ok.test(a||'') || !ok.test(b||'')){ toast(t('lb_free_bad')); return; }
  const r=a<=b ? {a, b} : {a:b, b:a};
  const c=libresCfg();
  c.rangos=libresFuturos().concat(r).sort((x,y)=>x.a.localeCompare(y.a)).slice(0, 50);
  statUso('libre');
  applyCfg();
}
function libreQuitar(k){
  const c=libresCfg(), f=libresFuturos();
  f.splice(k,1);
  c.rangos=f;
  applyCfg();
}
function libresBasicas(d){
  const c=libresCfg();
  c.basicas=Math.max(0, Math.min(3, (c.basicas|0)+d));
  applyCfg();
}
function fechaCorta(dstr){
  const [y,m,d]=dstr.split('-').map(Number), f=new Date(y,m-1,d);
  return nombreDia(f.getDay())+' '+d+'/'+m;
}
function libresHTML(){
  const c=libresCfg(), f=libresFuturos(), hoy=todayStr();
  return `<div class="subcaja">
    ${f.length?f.map((r,k)=>`<div class="row" style="align-items:center;gap:8px;margin:0 0 6px">
      <span style="flex:1">🏖️ ${esc(r.a===r.b ? fechaCorta(r.a) : fechaCorta(r.a)+' → '+fechaCorta(r.b))}</span>
      <button type="button" class="btn ghost small" style="margin:0" onclick="libreQuitar(${k})" aria-label="${t('lb_free_del')}">✕</button>
    </div>`).join(''):`<p class="muted" style="margin:0 0 8px">${t('lb_free_none')}</p>`}
    <div class="row" style="align-items:flex-end;gap:8px">
      <div style="flex:1;min-width:130px"><label class="fld" for="lb_a" style="margin:0 0 4px">${t('lb_free_from')}</label><input type="date" id="lb_a" min="${hoy}" value="${hoy}"></div>
      <div style="flex:1;min-width:130px"><label class="fld" for="lb_b" style="margin:0 0 4px">${t('lb_free_to')}</label><input type="date" id="lb_b" min="${hoy}" value="${hoy}"></div>
    </div>
    <button class="btn ghost block" style="margin-top:8px" onclick="libreAnadir()">${t('lb_free_add')}</button>
    <label class="fld">${t('lb_free_basic')}</label>
    <p class="muted" style="margin:0 0 6px;font-size:.85rem">${t('lb_free_basic_txt')}</p>
    <div class="contador">
      <span>${t('lb_free_basic_n')}</span>
      <button type="button" class="stp" ${(c.basicas|0)<=0?'disabled':''} onclick="libresBasicas(-1)" aria-label="−">−</button>
      <b>${c.basicas|0}</b>
      <button type="button" class="stp" ${(c.basicas|0)>=3?'disabled':''} onclick="libresBasicas(1)" aria-label="+">+</button>
    </div>
  </div>`;
}

/* ---- Vista de la semana (Agenda) ----
   Hoy y mañana tienen su caja; aquí van los cinco días siguientes, plegables, para
   completar la semana. Solo se mira: para cambiar algo, cada caja de su día. */
let showWeek=false, weekOpen=new Set();
function semanaDias(){
  const out=[], hoy=new Date();
  for(let k=2;k<=6;k++){ const d=new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()+k); out.push(dateStrOf(d)); }
  return out;
}
function toggleSemanaDia(ds){ if(weekOpen.has(ds)) weekOpen.delete(ds); else weekOpen.add(ds); renderHome(); verCaja('[data-sem=\''+ds+'\']'); }
function semanaHTML(){
  const dias=semanaDias();
  return `<div class="card">
    ${boxHead(t('h_week'), showWeek, 'showWeek', 'renderHome()', 'expandSemana()', dias.every(d=>weekOpen.has(d)))}
    ${showWeek?dias.map(ds=>{
      const plan=getPlanFor(ds).filter(e=>byId(e.pid));
      const abierto=weekOpen.has(ds), libre=esDiaLibre(ds);
      return `<div class="ditem ${abierto?'open':''}" data-sem="${ds}">
        <div class="dhead" role="button" tabindex="0" onclick="toggleSemanaDia('${ds}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleSemanaDia('${ds}')}">
          <div class="grow"><h4>${esc(fechaCorta(ds))}</h4><span class="catpill">${plan.length} ${t('hdr_moments')}${libre?' · 🏖️ '+t('lb_free_day'):''}</span></div>
          <span class="muted">${abierto?'▲':'▼'}</span>
        </div>
        ${abierto?`<div class="dbody">${plan.length?plan.map(e=>{ const p=byId(e.pid);
          return `<div class="semfila"><span class="hora">${fmtT(e.time)}</span><span class="grow"><b>${esc(entradaTitulo(e,p))}</b><br><span class="catpill">${e.dm?'':esc(catLabel(p.cat))+' · '}${origenTxt(e)}</span></span></div>`; }).join('')
          :`<p class="muted">${t('no_more')}</p>`}</div>`:''}
      </div>`;
    }).join(''):''}
  </div>`;
}
function expandSemana(){
  const dias=semanaDias(), todos=dias.every(d=>weekOpen.has(d));
  weekOpen=new Set(todos?[]:dias);
  renderHome();
}

/* ---- Aviso previo de «Cuerpo y temblor» ----
   Se muestra al abrir cualquiera de sus prácticas, en la Agenda, en la biblioteca y
   en la ficha completa. */
function avisoPractica(p){
  if(!p || p.cat!=='temblor') return '';
  return `<div class="infobox" style="margin:8px 0">⚠️ <b>${t('legal_tre_t')}</b> ${t('legal_tre')}</div>`;
}
