/* ---------- CUERPO: ejercicios físicos para fortalecer cada zona ----------
   Mapa del cuerpo propio (delante y detrás) para elegir las zonas, enlaces a los
   ejercicios de cada una y un plan semanal.

   Moment no copia ni guarda ejercicios: solo ENLAZA. MuscleWiki prohíbe el
   scraping y DAREBEE no permite incluir su material en apps, pero los dos
   permiten enlazar a sus páginas (DAREBEE lo pide expresamente: «link to and
   reference the source»). Los enlaces se eligieron a mano, uno por zona, siempre
   con ejercicios sin material (peso corporal), como el resto de Moment.

   Encuadre legal: se habla de «fortalecer» cada zona, sin promesas sobre la
   salud. El aviso (legal_cuerpo) lo dice y remite a un profesional. */

const MW_BASE = 'https://musclewiki.com';
const DB_BASE = 'https://darebee.com';
// Zonas: región (para repartir el plan), grupo muscular de MuscleWiki y
// colecciones de DAREBEE. Los nombres y descripciones están en i18n (cz_<id>).
const CUERPO_ZONAS = [
  {id:'cuello',      reg:'arriba', mw:'neck',         db:['neck-workouts','posture-workouts']},
  {id:'hombros',     reg:'arriba', mw:'shoulders',    db:['shoulder-workouts']},
  {id:'pecho',       reg:'arriba', mw:'chest',        db:['chest-workouts','push-ups-workouts']},
  {id:'biceps',      reg:'arriba', mw:'biceps',       db:['biceps-workouts','no-equipment-arms-workouts']},
  {id:'triceps',     reg:'arriba', mw:'triceps',      db:['triceps-workouts']},
  {id:'antebrazos',  reg:'arriba', mw:'forearms',     db:['grip-workouts','wrist-elbow-workouts']},
  {id:'trapecio',    reg:'arriba', mw:'traps-middle', db:['posture-workouts','no-equipment-back-workouts']},
  {id:'dorsales',    reg:'arriba', mw:'lats',         db:['no-equipment-back-workouts']},
  {id:'abdominales', reg:'centro', mw:'abdominals',   db:['easy-abs-workouts','core-workouts']},
  {id:'oblicuos',    reg:'centro', mw:'obliques',     db:['core-workouts','standing-abs-workouts']},
  {id:'lumbares',    reg:'centro', mw:'lowerback',    db:['lower-back-workouts']},
  {id:'gluteos',     reg:'abajo',  mw:'glutes',       db:['glute-workouts','hip-workouts']},
  {id:'cuadriceps',  reg:'abajo',  mw:'quads',        db:['leg-workouts','squats-workouts']},
  {id:'isquios',     reg:'abajo',  mw:'hamstrings',   db:['leg-workouts']},
  {id:'gemelos',     reg:'abajo',  mw:'calves',       db:['calves-workouts']}
];
const CUERPO_IDS = CUERPO_ZONAS.map(z => z.id);
// Para el cuerpo entero y para cada sesión del plan (todo sin material)
const DB_CALENTAR = 'collections/warmups-collection.html';
const DB_CALMA = 'collections/cool-down-workouts.html';
const DB_PROGRAMAS = [
  {k:'cz_p_first7',  p:'programs/first-7-days-program.html'},
  {k:'cz_p_primer',  p:'programs/primer-program.html'},
  {k:'cz_p_total',   p:'programs/total-body-strength.html'},
  {k:'cz_p_begin',   p:'collections/beginner-workouts.html'},
  {k:'cz_p_stretch', p:'collections/full-body-stretching-workouts.html'},
  {k:'cz_p_mob',     p:'collections/mobility-workouts.html'},
  {k:'cz_p_balance', p:'collections/balance-workouts.html'}
];

// Estado: zonas elegidas, días por semana del plan y figura de MuscleWiki
function sanearCuerpo(x){
  const o = (x && typeof x === 'object') ? x : {};
  const sel = Array.isArray(o.sel) ? o.sel.filter((id, i, a) => CUERPO_IDS.includes(id) && a.indexOf(id) === i) : [];
  const dias = [2, 3, 4].includes(o.dias) ? o.dias : 3;
  return { sel, dias, modelo: o.modelo === 'f' ? 'f' : 'm' };
}
let cuerpo = sanearCuerpo(LS.get('mpt_cuerpo', null));
function guardarCuerpo(){ LS.set('mpt_cuerpo', cuerpo); }

function zonaDe(id){ return CUERPO_ZONAS.find(z => z.id === id); }
// Enlace a los ejercicios sin material de ese grupo en MuscleWiki, en el idioma
// de la app (español o inglés) y con la figura elegida
function urlMuscleWiki(z){
  const pre = getLang() === 'es' ? '/es-es' : '';
  return MW_BASE + pre + '/exercises/' + z.mw + '/bodyweight' + (cuerpo.modelo === 'f' ? '?model=f' : '');
}
function urlDarebee(p){ return DB_BASE + '/' + p; }

function czToggle(id){
  if (!CUERPO_IDS.includes(id)) return;
  const i = cuerpo.sel.indexOf(id);
  if (i >= 0) cuerpo.sel.splice(i, 1); else cuerpo.sel.push(id);
  guardarCuerpo(); renderCuerpo();
}
function czTodo(on){ cuerpo.sel = on ? CUERPO_IDS.slice() : []; guardarCuerpo(); renderCuerpo(); }
function czDias(n){ cuerpo.dias = [2, 3, 4].includes(n) ? n : 3; guardarCuerpo(); renderCuerpo(); verCaja('[data-cz=\'plan\']'); }
function czModelo(m){ cuerpo.modelo = m === 'f' ? 'f' : 'm'; guardarCuerpo(); renderCuerpo(); }

/* Plan semanal: cada zona elegida sale DOS días por semana, en días separados.
   La OMS recomienda actividades de fortalecimiento muscular que trabajen todos
   los grandes grupos al menos dos días por semana (Directrices de la OMS sobre
   actividad física y hábitos sedentarios, 2020). Las zonas se intercalan por
   región (arriba, abajo, centro) para que cada día quede equilibrado. */
function planCuerpo(sel, dias){
  const orden = [];
  const porReg = ['arriba', 'abajo', 'centro'].map(r => CUERPO_IDS.filter(id => sel.includes(id) && zonaDe(id).reg === r));
  while (porReg.some(l => l.length)) porReg.forEach(l => { if (l.length) orden.push(l.shift()); });
  const plan = Array.from({length: dias}, () => []);
  const salto = Math.ceil(dias / 2);
  orden.forEach((id, k) => {
    const d1 = k % dias, d2 = (k + salto) % dias;
    plan[d1].push(id);
    if (d2 !== d1) plan[d2].push(id);
  });
  // dentro de cada día, en el orden del cuerpo (de arriba abajo)
  return plan.map(d => CUERPO_IDS.filter(id => d.includes(id)));
}

/* Mapa del cuerpo. Dibujo propio y esquemático (el de MuscleWiki tiene derechos).
   Cada zona es una forma con data-z; las dos vistas comparten la silueta. */
function siluetaCuerpo(){
  const b = 'fill="#F1E8D6" stroke="#CDBF9F" stroke-width="1.5"';
  return `<circle cx="100" cy="32" r="21" ${b}/>
    <path d="M64,74 Q100,62 136,74 L141,150 Q134,196 130,208 L70,208 Q66,196 59,150 Z" ${b}/>
    <ellipse cx="52" cy="120" rx="12" ry="30" ${b}/><ellipse cx="148" cy="120" rx="12" ry="30" ${b}/>
    <ellipse cx="44" cy="172" rx="10" ry="28" ${b}/><ellipse cx="156" cy="172" rx="10" ry="28" ${b}/>
    <circle cx="40" cy="206" r="9" ${b}/><circle cx="160" cy="206" r="9" ${b}/>
    <ellipse cx="86" cy="252" rx="17" ry="46" ${b}/><ellipse cx="114" cy="252" rx="17" ry="46" ${b}/>
    <ellipse cx="85" cy="334" rx="12" ry="40" ${b}/><ellipse cx="115" cy="334" rx="12" ry="40" ${b}/>
    <ellipse cx="82" cy="380" rx="13" ry="6" ${b}/><ellipse cx="118" cy="380" rx="13" ry="6" ${b}/>`;
}
const CUERPO_DELANTE = [
  ['cuello', '<rect x="91" y="52" width="18" height="18" rx="5"/>'],
  ['hombros', '<ellipse cx="64" cy="84" rx="15" ry="12"/><ellipse cx="136" cy="84" rx="15" ry="12"/>'],
  ['pecho', '<ellipse cx="86" cy="101" rx="17" ry="14"/><ellipse cx="114" cy="101" rx="17" ry="14"/>'],
  ['biceps', '<ellipse cx="52" cy="122" rx="9" ry="20"/><ellipse cx="148" cy="122" rx="9" ry="20"/>'],
  ['antebrazos', '<ellipse cx="44" cy="171" rx="8" ry="23"/><ellipse cx="156" cy="171" rx="8" ry="23"/>'],
  ['abdominales', '<rect x="89" y="120" width="22" height="62" rx="9"/>'],
  ['oblicuos', '<ellipse cx="76" cy="152" rx="8" ry="24"/><ellipse cx="124" cy="152" rx="8" ry="24"/>'],
  ['cuadriceps', '<ellipse cx="86" cy="252" rx="13" ry="38"/><ellipse cx="114" cy="252" rx="13" ry="38"/>']
];
const CUERPO_DETRAS = [
  ['cuello', '<rect x="91" y="52" width="18" height="16" rx="5"/>'],
  ['trapecio', '<path d="M100,62 L126,80 L100,124 L74,80 Z"/>'],
  ['hombros', '<ellipse cx="62" cy="86" rx="13" ry="11"/><ellipse cx="138" cy="86" rx="13" ry="11"/>'],
  ['dorsales', '<ellipse cx="80" cy="122" rx="12" ry="26"/><ellipse cx="120" cy="122" rx="12" ry="26"/>'],
  ['triceps', '<ellipse cx="52" cy="122" rx="9" ry="20"/><ellipse cx="148" cy="122" rx="9" ry="20"/>'],
  ['antebrazos', '<ellipse cx="44" cy="171" rx="8" ry="23"/><ellipse cx="156" cy="171" rx="8" ry="23"/>'],
  ['lumbares', '<rect x="88" y="142" width="24" height="34" rx="9"/>'],
  ['gluteos', '<ellipse cx="88" cy="200" rx="15" ry="16"/><ellipse cx="112" cy="200" rx="15" ry="16"/>'],
  ['isquios', '<ellipse cx="86" cy="258" rx="13" ry="33"/><ellipse cx="114" cy="258" rx="13" ry="33"/>'],
  ['gemelos', '<ellipse cx="85" cy="324" rx="11" ry="25"/><ellipse cx="115" cy="324" rx="11" ry="25"/>']
];
function mapaCuerpoSVG(vista, zonas){
  const g = zonas.map(([id, formas]) => {
    const on = cuerpo.sel.includes(id);
    return `<g class="czona${on ? ' on' : ''}" data-z="${id}" role="button" tabindex="0" aria-pressed="${on}"
      aria-label="${esc(t('cz_' + id))}" onclick="czToggle('${id}')"
      onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();czToggle('${id}')}"><title>${esc(t('cz_' + id))}</title>${formas}</g>`;
  }).join('');
  return `<figure class="czfig"><svg viewBox="20 6 160 384" role="group" aria-label="${esc(t(vista))}">${siluetaCuerpo()}${g}</svg>
    <figcaption>${t(vista)}</figcaption></figure>`;
}

function enlaceExt(url, texto){
  return `<a class="plink" href="${esc(url)}" target="_blank" rel="noopener noreferrer" onclick="statUso('cuerpo')">${texto} ↗</a>`;
}
function fichaZona(id){
  const z = zonaDe(id);
  return `<div class="czficha">
    <h3>${esc(t('cz_' + id))}</h3>
    <p class="muted">${esc(t('cz_' + id + '_d'))}</p>
    <div class="czenl">${enlaceExt(urlMuscleWiki(z), t('cz_mw'))}
      ${z.db.map(p => enlaceExt(urlDarebee('collections/' + p + '.html'), t('cz_db') + ' · ' + t('cz_c_' + p.replace(/-/g, '_')))).join('')}</div>
  </div>`;
}

function renderCuerpo(){
  const M = document.getElementById('main');
  const sel = CUERPO_IDS.filter(id => cuerpo.sel.includes(id));
  const plan = sel.length ? planCuerpo(sel, cuerpo.dias) : [];
  M.innerHTML = `
    <div class="card">
      <h2 style="margin:0 0 6px">${t('cz_title')}</h2>
      <p class="muted" style="margin:0 0 12px;line-height:1.55">${t('cz_intro')}</p>
      <div class="czmapa">${mapaCuerpoSVG('cz_front', CUERPO_DELANTE)}${mapaCuerpoSVG('cz_back', CUERPO_DETRAS)}</div>
      <div class="czchips">${CUERPO_IDS.map(id => `<button type="button" class="czchip${cuerpo.sel.includes(id) ? ' on' : ''}"
        aria-pressed="${cuerpo.sel.includes(id)}" onclick="czToggle('${id}')">${esc(t('cz_' + id))}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px">
        <button class="btn gold" style="flex:1" onclick="czTodo(true)">${t('cz_all')}</button>
        <button class="btn ghost" style="flex:1" onclick="czTodo(false)" ${sel.length ? '' : 'disabled'}>${t('cz_none')}</button>
      </div>
    </div>
    ${sel.length ? `<div class="card" data-cz="zonas">
      <h2 style="margin:0 0 4px">${t('cz_sel').replace('{n}', sel.length)}</h2>
      <p class="muted" style="margin:0 0 6px">${t('cz_sel_help')}</p>
      ${sel.map(fichaZona).join('')}
    </div>
    <div class="card" data-cz="plan">
      <h2 style="margin:0 0 4px">${t('cz_plan')}</h2>
      <p class="muted" style="margin:0 0 10px;line-height:1.55">${t('cz_plan_help')}</p>
      <div class="row" role="group" aria-label="${esc(t('cz_days'))}" style="margin-bottom:12px">
        ${[2, 3, 4].map(n => `<button class="btn ${cuerpo.dias === n ? 'primary' : 'ghost'}" style="flex:1"
          aria-pressed="${cuerpo.dias === n}" onclick="czDias(${n})">${t('cz_days_n').replace('{n}', n)}</button>`).join('')}
      </div>
      ${plan.map((d, i) => `<div class="czdia">
        <h3>${t('cz_day').replace('{n}', i + 1)}</h3>
        <p class="czdia-l">${enlaceExt(urlDarebee(DB_CALENTAR), t('cz_warm'))}</p>
        <ul>${d.map(id => `<li>${esc(t('cz_' + id))} · ${enlaceExt(urlMuscleWiki(zonaDe(id)), t('cz_mw_short'))}</li>`).join('')}</ul>
        <p class="czdia-l">${enlaceExt(urlDarebee(DB_CALMA), t('cz_cool'))}</p>
      </div>`).join('')}
      <p class="muted" style="margin:10px 0 0;font-size:.86rem">${t('cz_plan_rest')}</p>
    </div>` : ''}
    <div class="card">
      <h2 style="margin:0 0 4px">${t('cz_progs')}</h2>
      <p class="muted" style="margin:0 0 8px">${t('cz_progs_help')}</p>
      <ul class="czprog">${DB_PROGRAMAS.map(x => `<li>${enlaceExt(urlDarebee(x.p), t(x.k))}</li>`).join('')}</ul>
    </div>
    <div class="card">
      <p style="margin:0 0 10px;line-height:1.55"><b>${t('legal_cuerpo_t')}</b> ${t('legal_cuerpo')}</p>
      <p class="muted" style="margin:0 0 10px;font-size:.86rem;line-height:1.5">${t('cz_credits')}</p>
      <p class="muted" style="margin:0 0 6px;font-size:.86rem">${t('cz_model')}</p>
      <div class="row">
        <button class="btn ${cuerpo.modelo === 'm' ? 'primary' : 'ghost'}" style="flex:1" aria-pressed="${cuerpo.modelo === 'm'}" onclick="czModelo('m')">${t('cz_model_m')}</button>
        <button class="btn ${cuerpo.modelo === 'f' ? 'primary' : 'ghost'}" style="flex:1" aria-pressed="${cuerpo.modelo === 'f'}" onclick="czModelo('f')">${t('cz_model_f')}</button>
      </div>
    </div>`;
}
