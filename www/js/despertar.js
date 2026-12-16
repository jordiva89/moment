/* Moment · Materia: despertar con música
   La pantalla «Materia» (antes «Físico») reúne las funciones del cuerpo y de lo que nos
   rodea: de momento, el cuerpo físico y el despertar con música. Este archivo tiene el
   despertar (cfg.despertar, ver configuracion.js), sus avisos y la pantalla de Materia.

   Script clásico: comparte el ámbito global con los demás módulos de js/. */

// Lista de YouTube de Jordi Beold: «Canciones entre la quinta y décima dimensión»
const DESP_LISTA = 'PL0UyPY2z18p3nOmkatQTeC0huTOrwgZhh';
const DESP_LISTA_URL = 'https://www.youtube.com/playlist?list=' + DESP_LISTA;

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
// Lo que abre el aviso: la canción fija o, si no hay, la lista (y ahí decide YouTube)
function despUrl(c){
  c = c || despCfg();
  return (c.modo === 'fija' && c.url) ? 'https://www.youtube.com/watch?v=' + c.url : DESP_LISTA_URL;
}
function despAbrir(){ try{ window.open(despUrl(), '_blank', 'noopener'); }catch(e){} }

/* Reproductor dentro de la app. Solo se carga cuando la persona toca el aviso o «Escuchar
   ahora»: nunca al arrancar ni en segundo plano. Usa youtube-nocookie.com (la CSP de
   index.html solo permite ese origen como marco). Con la lista, se pide a YouTube el modo
   aleatorio y se salta a una canción al azar; con una canción fija, suena esa. */
function despCerrarReproductor(){ const o=document.getElementById('musov'); if(o) o.remove(); }
function despReproducir(id){
  despCerrarReproductor();
  const c=despCfg(), fija=id || (c.modo==='fija' && c.url ? c.url : '');
  const origen=/^https?:/.test(location.origin) ? '&origin='+encodeURIComponent(location.origin) : '';
  const src='https://www.youtube-nocookie.com/embed/'+(fija ? fija+'?' : 'videoseries?list='+DESP_LISTA+'&')
    +'autoplay=1&playsinline=1&rel=0&enablejsapi=1'+origen;
  const ov=document.createElement('div');
  ov.id='musov';
  ov.style.cssText='position:fixed;inset:0;background:rgba(43,36,28,.7);z-index:300;display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="${esc(t('mus_title'))}" style="width:100%;max-width:520px;margin:0">
    <h2 style="margin:0 0 10px">🎵 ${t('mus_notif_t')}</h2>
    <iframe id="musfr" title="YouTube" src="${esc(src)}" style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px;background:#000"
      allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    <p class="muted" style="margin:8px 0;font-size:.82rem">${t('mus_priv')}</p>
    <div class="row"><button type="button" class="btn ghost" style="flex:1" onclick="despAbrir()">${t('mus_yt')}</button>
    <button type="button" class="btn primary" style="flex:1" onclick="despCerrarReproductor()">${t('mus_cerrar')}</button></div></div>`;
  ov.addEventListener('click', e=>{ if(e.target===ov) despCerrarReproductor(); });
  document.body.appendChild(ov);
  if(!fija){
    const fr=document.getElementById('musfr');
    fr.addEventListener('load', ()=>setTimeout(()=>{
      const w=fr.contentWindow; if(!w) return;
      const cmd=(f,a)=>w.postMessage(JSON.stringify({event:'command', func:f, args:a||[]}), '*');
      cmd('setShuffle',[true]);
      cmd('playVideoAt',[Math.floor(Math.random()*80)]);
    }, 1500));
  }
}
// Al tocar el aviso: espera a que la app esté lista y suena
function despTocado(id, n){
  n=n||0;
  if(!cfg || document.getElementById('splash')){ if(n<30) setTimeout(()=>despTocado(id, n+1), 400); return; }
  despReproducir(id);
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
    schedule: {at, allowWhileIdle: true}, channelId: canal,
    extra: {mus: (c.modo === 'fija' && c.url) ? c.url : ''}
  }];
}

/* ---- Ajustes del despertar (en Materia y al final de Notificaciones) ---- */
function despRefrescar(){
  LS.set('mpt_cfg', cfg);
  try{ scheduleNext(); }catch(e){}
  conservarPos(()=>{ if(tab === 'set') renderSet(); else renderMateria(); });
}
function despToggle(on){ despCfg().on = !!on; despRefrescar(); }
function despModo(m){ despCfg().modo = m === 'fija' ? 'fija' : 'lista'; despRefrescar(); }
function despHora(e){ const c = despCfg(); abrirReloj(c.h, m=>{ c.h = m; despRefrescar(); }, faseDe(e)); }
function despEnlace(v){
  if(!String(v || '').trim()){ return; }
  const id = despIdDe(v);
  if(!id){ toast(t('mus_bad')); return; }
  const c = despCfg(); c.url = id; c.modo = 'fija';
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
function despertarHTML(){
  const c = despCfg();
  const aviso = IS_NATIVE ? (notifActive() ? '' : `<p class="muted" style="margin:8px 0 0;font-size:.85rem">⚠️ ${t('mus_sin_avisos')}</p>`)
                          : `<p class="muted" style="margin:8px 0 0;font-size:.85rem">ℹ️ ${t('mus_solo_app')}</p>`;
  return `<p class="muted" style="margin:0 0 8px">${t('mus_intro')}</p>
    <label class="chkrow" style="margin:0 0 6px"><input type="checkbox" ${c.on?'checked':''} onchange="despToggle(this.checked)"> ${t('mus_on')}</label>
    ${c.on ? `
      <label class="fld">${t('mus_hora')}</label>
      <div style="margin:0 0 8px"><button type="button" class="btn ghost" style="margin:0;font-weight:700" onclick="despHora(event)">🕐 ${horaPartes(c.h)}</button></div>
      <label class="chkrow" style="margin:0 0 6px"><input type="radio" name="desp_modo" ${c.modo==='lista'?'checked':''} onchange="despModo('lista')"> <span>${t('mus_modo_lista')}</span></label>
      <label class="chkrow" style="margin:0 0 6px"><input type="radio" name="desp_modo" ${c.modo==='fija'?'checked':''} onchange="despModo('fija')"> <span>${t('mus_modo_fija')}</span></label>
      ${c.modo==='fija' ? `
        <p class="muted" style="margin:0 0 6px 26px;font-size:.85rem">${t('mus_fija_txt')}</p>
        <div style="margin:0 0 8px 26px">
          <a class="plink" href="${DESP_LISTA_URL}" target="_blank" rel="noopener noreferrer">${t('mus_lista')}&nbsp;↗</a>
          <input type="text" inputmode="url" autocomplete="off" spellcheck="false" maxlength="200" placeholder="${esc(t('mus_fija_ph'))}"
            style="width:100%;margin-top:8px" onchange="despEnlace(this.value)">
          <p class="muted" style="margin:6px 0 0;font-size:.85rem">${c.url ? `${t('mus_fija_actual')} <a class="plink" style="display:inline;margin:0" href="https://www.youtube.com/watch?v=${esc(c.url)}" target="_blank" rel="noopener noreferrer">youtu.be/${esc(c.url)}&nbsp;↗</a>` : t('mus_fija_ninguna')}</p>
        </div>` : `
        <p class="muted" style="margin:0 0 6px 26px;font-size:.85rem">${t('mus_lista_txt')}</p>`}
      <p class="cbtn" style="margin:8px 0 0"><button type="button" class="tbtn" onclick="despReproducir()">▶ ${t('mus_escuchar')}</button></p>
      ${aviso}` : ''}
    ${despCiencia()}`;
}

/* ---- Pantalla Materia ---- */
let matSub = null;     // null = las funciones; 'cuerpo' | 'despertar' = una de ellas
function matAbrir(sub){ pushView({type:'tab', tab:'body', sub}); }
function matVolver(){
  return `<div style="margin:0 0 10px"><button type="button" class="btn small ghost" onclick="atrasApp()">${t('mat_back')}</button></div>`;
}
function renderMateria(){
  const M = document.getElementById('main');
  if(matSub === 'cuerpo'){ renderCuerpo(); return; }
  if(matSub === 'despertar'){
    M.innerHTML = matVolver() + `<div class="card"><h2 style="margin:0 0 10px">🎵 ${t('mus_title')}</h2>${despertarHTML()}</div>
      <div class="card"><h2 style="margin:0 0 12px">${t('nc_social')}</h2>${ncSocialBlock()}</div>`;
    return;
  }
  const cuadro = (sub, ic, tit, desc) => `<button type="button" class="matcuadro" onclick="matAbrir('${sub}')">
    <span class="matic" aria-hidden="true">${ic}</span><b>${tit}</b><span class="muted">${desc}</span></button>`;
  M.innerHTML = `<div class="card"><h2 style="margin:0 0 6px">${t('mat_title')}</h2>
    <p class="muted" style="margin:0 0 12px">${t('mat_intro')}</p>
    <div class="matgrid">
      ${cuadro('cuerpo', '💪', t('mat_cuerpo'), t('mat_cuerpo_d'))}
      ${cuadro('despertar', '🎵', t('mat_musica'), t('mat_musica_d'))}
    </div></div>
    <div class="card"><h2 style="margin:0 0 12px">${t('nc_social')}</h2>${ncSocialBlock()}</div>`;
}
