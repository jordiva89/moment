/* Moment · Noche sin pantallas (4.12)
   Apartado de Materia para cuidar el sueño frente a la luz de las pantallas:
   1. Lo principal: nada de móvil la hora previa a dormir.
   2. Ayudas: modo noche de Moment (rojo, solo dentro de la app, sin permisos),
      enlaces a la Luz nocturna y a la Atenuación extra de Android, y gafas.
   3. Qué dicen los estudios, con referencias.
   No pide ningún permiso ni sale a Internet. El modo noche se guarda en el propio
   móvil (clave mpt_noche) y se aplica con la clase «noche» en <html>; el dibujo
   rojo lo hace el filtro SVG #noche-filtro de index.html. */

/* Referencias comprobadas en PubMed. Los títulos se copian tal cual. */
const NOCHE_REFS = [
  {c:'Gooley JJ, Chamberlain K, Smith KA, Khalsa SBS, Rajaratnam SMW, Van Reen E, Zeitzer JM, Czeisler CA, Lockley SW (2011). Exposure to room light before bedtime suppresses melatonin onset and shortens melatonin duration in humans. Journal of Clinical Endocrinology & Metabolism, 96(3), E463-E472.', doi:'10.1210/jc.2010-2098'},
  {c:'Chang AM, Aeschbach D, Duffy JF, Czeisler CA (2015). Evening use of light-emitting eReaders negatively affects sleep, circadian timing, and next-morning alertness. PNAS, 112(4), 1232-1237.', doi:'10.1073/pnas.1418490112'},
  {c:'Höhn C, Hahn MA, Gruber G, Pletzer B, Cajochen C, Hoedlmoser K (2024). Effects of evening smartphone use on sleep and declarative memory consolidation in male adolescents and young adults. Brain Communications, 6(3), fcae173.', doi:'10.1093/braincomms/fcae173'},
  {c:'Exelmans L, Van den Bulck J (2016). Bedtime mobile phone use and sleep in adults. Social Science & Medicine, 148, 93-101.', doi:'10.1016/j.socscimed.2015.11.037'},
  {c:'Calvo-Sanz JA, Tapia-Ayuga CE (2020). Blue light emission spectra of popular mobile devices: The extent of user protection against melatonin suppression by built-in screen technology and light filtering software systems. Chronobiology International, 37(7), 1016-1022.', doi:'10.1080/07420528.2020.1781149'},
  {c:'Rabiei M, Masoumi SJ, Haghani M, Nematolahi S, Rabiei R, Mortazavi SMJ (2024). Do blue light filter applications improve sleep outcomes? A study of smartphone users\' sleep quality in an observational setting. Electromagnetic Biology and Medicine, 43(1-2), 107-116.', doi:'10.1080/15368378.2024.2327432'},
  {c:'Hester L, Dang D, Barker CJ, Heath M, Mesiya S, Tienabeso T, Watson K (2021). Evening wear of blue-blocking glasses for sleep and mood disorders: a systematic review. Chronobiology International, 38(10), 1375-1383.', doi:'10.1080/07420528.2021.1930029'},
  {c:'Singh S, Keller PR, Busija L, McMillan P, Makrai E, Lawrenson JG, Hull CC, Downie LE (2023). Blue-light filtering spectacle lenses for visual performance, sleep, and macular health in adults. Cochrane Database of Systematic Reviews, 8, CD013244.', doi:'10.1002/14651858.CD013244.pub2'}
];

/* ---- Modo noche de Moment ---- */
function nocheActiva(){ return LS.get('mpt_noche', false) === true; }
function nocheAplicar(on){
  try{ document.documentElement.classList.toggle('noche', !!on); }catch(e){}
}
function nocheToggle(on){
  LS.set('mpt_noche', !!on);
  nocheAplicar(!!on);
}

/* Abre la pantalla de Android (solo en la app; en el navegador no hay forma). */
function nocheAjuste(tipo){
  if(IS_NATIVE) abrirPantalla(tipo);
}

/* ---- Recordatorio opcional (4.13): una notificación por día, a la hora que elija la persona ---- */
function nocheCfg(){ if(!cfg) return nochePorDefecto(); if(!cfg.noche) cfg.noche = nochePorDefecto(); return cfg.noche; }
// Se suma a la lista que arma nativeReschedule (avisos.js); «day» es la fecha y «d» los días desde hoy.
function nocheAvisos(day, d, canal, now){
  const c = cfg && cfg.noche;
  if(!c || !c.on) return [];
  const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(c.h/60), c.h%60, 0);
  if(at <= now) return [];
  return [{
    id: 81000 + d, title: '🌙 ' + t('noc_notif_t'), body: t('noc_notif_b'),
    schedule: {at, allowWhileIdle: true}, channelId: canal
  }];
}
function nocheRefrescar(){
  LS.set('mpt_cfg', cfg);
  try{ scheduleNext(); }catch(e){}
  conservarPos(()=>renderMateria());
}
function nocheRecToggle(on){ nocheCfg().on = !!on; nocheRefrescar(); }
function nocheRecHora(e){ const c = nocheCfg(); abrirReloj(c.h, m=>{ c.h = m; nocheRefrescar(); }, faseDe(e)); }
function nocheRecordatorioHTML(){
  const c = nocheCfg();
  const aviso = IS_NATIVE ? (notifActive() ? '' : `<p class="muted" style="margin:8px 0 0;font-size:.85rem">⚠️ ${t('noc_sin_avisos')}</p>`)
                          : `<p class="muted" style="margin:8px 0 0;font-size:.85rem">ℹ️ ${t('noc_solo_app')}</p>`;
  return `<div class="subcaja" style="margin-top:12px">
      <p style="margin:0 0 4px"><b>${t('noc_rec_t')}</b></p>
      <p class="muted" style="margin:0 0 8px">${t('noc_rec_txt')}</p>
      <label class="chkrow" style="margin:0 0 6px"><input type="checkbox" id="noc_rec" ${c.on?'checked':''} onchange="nocheRecToggle(this.checked)"> <span>${t('noc_rec_chk')}</span></label>
      ${c.on ? `<label class="fld">${t('noc_rec_hora')}</label>
        <div style="margin:0 0 4px"><button type="button" class="btn ghost" style="margin:0;font-weight:700" onclick="nocheRecHora(event)">🕐 ${horaPartes(c.h)}</button></div>` : ''}
      ${aviso}
    </div>`;
}

/* ---- Pantalla ---- */
function nocheAyudaAjuste(titulo, texto, boton, tipo, ruta){
  return `<div class="subcaja">
    <p style="margin:0 0 4px"><b>${titulo}</b></p>
    <p class="muted" style="margin:0 0 8px">${texto}</p>
    ${IS_NATIVE
      ? `<p class="cbtn" style="margin:0"><button type="button" class="tbtn" onclick="nocheAjuste('${tipo}')">${boton}</button></p>`
      : ''}
    <p class="muted" style="margin:6px 0 0;font-size:.82rem">${ruta}</p>
  </div>`;
}
function nocheCiencia(){
  return `<details class="subcaja" style="margin-top:12px">
    <summary style="cursor:pointer;font-weight:700">${t('noc_cien')}</summary>
    <p class="muted" style="margin:8px 0 0">${t('noc_c1')}</p>
    <p class="muted" style="margin:8px 0 0">${t('noc_c2')}</p>
    <p class="muted" style="margin:8px 0 0">${t('noc_c3')}</p>
    <p class="muted" style="margin:8px 0 0">${t('noc_c4')}</p>
    <p class="muted" style="margin:8px 0 0">${t('noc_c5')}</p>
    <div class="infobox" style="margin-top:10px">${t('noc_c_ojo')}</div>
    <p style="margin:12px 0 4px"><b>${t('mus_refs')}</b></p>
    <ol class="muted" style="margin:0;padding-left:20px;font-size:.85rem;line-height:1.5">${NOCHE_REFS.map(r=>`<li>${esc(r.c)} <a class="plink" href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener noreferrer">doi:${esc(r.doi)}&nbsp;↗</a></li>`).join('')}</ol>
  </details>`;
}
/* Apartados plegables, igual que en Cuerpo físico: cabecera con ▲/▼, «Plegar todo» arriba
   y «▲ Plegar» al final de cada apartado. El estado vive solo mientras la app está abierta. */
let nocCollapsed={};
const NOC_IDS=['pasos','ayudas'];
function nocPlegar(id){ nocCollapsed[id]=!nocCollapsed[id]; renderMateria(); verCaja("[data-noc='"+id+"']"); }
function nocTodoPlegado(){ return NOC_IDS.every(id=>nocCollapsed[id]); }
function toggleAllNoc(){
  const todo=nocTodoPlegado();
  NOC_IDS.forEach(id=>nocCollapsed[id]=!todo);
  renderMateria();
}
function secNoche(id,titulo,cuerpoHTML){
  const abierta=!nocCollapsed[id];
  return `<div class="card" data-noc="${id}">
    <h2 role="button" tabindex="0" aria-expanded="${abierta}" onclick="nocPlegar('${id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();nocPlegar('${id}')}" style="cursor:pointer;margin:0">${titulo} <span class="muted" aria-hidden="true">${abierta?'▲':'▼'}</span></h2>
    <div class="nocbody" style="${abierta?'margin-top:10px':'display:none'}">
      ${cuerpoHTML}
      <p class="center cbtn" style="margin-top:10px"><button type="button" class="tbtn suave" onclick="nocPlegar('${id}')">${t('set_collapse')}</button></p>
    </div>
  </div>`;
}
function nocheHTML(){
  return secNoche('pasos', `🌙 ${t('noc_title')}`, `
      <p style="margin:0 0 8px">${t('noc_intro')}</p>
      <ol class="noc-pasos">
        <li>${t('noc_p1')}</li>
        <li>${t('noc_p2')}</li>
        <li>${t('noc_p3')}</li>
      </ol>
      ${nocheRecordatorioHTML()}`)
    + secNoche('ayudas', t('noc_ayudas'), `
      <p class="muted" style="margin:0 0 10px">${t('noc_ayudas_txt')}</p>
      <div class="subcaja">
        <p style="margin:0 0 4px"><b>${t('noc_modo_t')}</b></p>
        <p class="muted" style="margin:0 0 8px">${t('noc_modo_txt')}</p>
        <label class="chkrow" style="margin:0"><input type="checkbox" id="noc_modo" ${nocheActiva()?'checked':''} onchange="nocheToggle(this.checked)"> <span>${t('noc_modo_chk')}</span></label>
      </div>
      ${nocheAyudaAjuste(t('noc_ln_t'), t('noc_ln_txt'), t('noc_ln_btn'), 'luz_nocturna', t('noc_ln_ruta'))}
      ${nocheAyudaAjuste(t('noc_ad_t'), t('noc_ad_txt'), t('noc_ad_btn'), 'atenuacion', t('noc_ad_ruta'))}
      <div class="subcaja">
        <p style="margin:0 0 4px"><b>${t('noc_gafas_t')}</b></p>
        <p class="muted" style="margin:0">${t('noc_gafas_txt')}</p>
      </div>
      ${nocheCiencia()}`);
}

// El modo noche se aplica nada más cargar, antes de que se vea la primera pantalla
nocheAplicar(nocheActiva());
