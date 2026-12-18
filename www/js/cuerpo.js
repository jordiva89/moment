/* ---------- FÍSICO: ejercicios para fortalecer cada zona del cuerpo ----------
   Mapa del cuerpo propio (delante y detrás) para elegir zonas, enlaces a sus
   ejercicios y calentamientos, y un plan semanal que se añade a la Agenda:
   músculo a músculo (plan propio) o con un programa de DAREBEE.

   Moment no copia ni guarda ejercicios: solo ENLAZA. MuscleWiki prohíbe el
   scraping y DAREBEE no permite incluir su material en apps, pero los dos
   permiten enlazar a sus páginas (DAREBEE lo pide expresamente: «link to and
   reference the source»). Los enlaces se eligieron a mano, siempre con
   ejercicios sin material (peso corporal), como el resto de Moment.

   Encuadre legal: se habla de «fortalecer» cada zona, sin promesas sobre la
   salud. El aviso (legal_cuerpo) lo dice y remite a un profesional. */

const MW_BASE = 'https://musclewiki.com';
const DB_BASE = 'https://darebee.com';
const DB_CALENTAR = 'workouts/strength-warmup-workout.html';
const DB_CALMA = 'collections/cool-down-workouts.html';

// Zonas: región, grupo muscular de MuscleWiki y colecciones de DAREBEE. Los
// nombres, descripciones y calentamientos están en i18n (cz_<id>, _d, _w).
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
// Programas de DAREBEE, todos sin material (comprobados en darebee.com/programs)
const DB_PROGRAMAS = [
  {id:'first-7-days-program', k:'cz_p_first7'},
  {id:'primer-program',       k:'cz_p_primer'},
  {id:'primer-plus-program',  k:'cz_p_primerplus'},
  {id:'foundation-program',   k:'cz_p_found'},
  {id:'total-body',           k:'cz_p_total'},
  {id:'primal-strength',      k:'cz_p_primal'}
];
const DB_PROG_IDS = DB_PROGRAMAS.map(p => p.id);
// Retos de 30 días de DAREBEE por objetivo (zona del cuerpo)
const DB_RETO = {arriba:'upper+body', centro:'abs', abajo:'lower+body'};

/* Estado: zonas elegidas, qué sistemas entran en el plan (músculo a músculo con
   MuscleWiki, programa de DAREBEE, o los dos a la vez) y, para cada sistema, su
   horario: los días de la semana y la hora (la misma todos los días o una por
   día). El horario funciona igual en los dos. Días: 0 = domingo … 6 = sábado
   (como en los momentos propios). Si el plan está en la Agenda, se guarda en agenda. */
const WD_DEF = {2:[1,4], 3:[1,3,5], 4:[1,2,4,5]};
const MW_DIAS = [2, 4];     // músculo a músculo: de 2 a 4 días por semana
const DB_DIAS = [1, 7];     // programa de DAREBEE: de 1 a 7
const ordenSemana = ds => ds.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));   // lunes primero
function sanearHorario(x, def, min, max){
  const o = (x && typeof x === 'object') ? x : {};
  const hora = h => (Number.isInteger(h) && h >= 0 && h < 1440) ? h : null;
  let dias = [...new Set((Array.isArray(o.dias) ? o.dias : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
  if (dias.length < min) dias = def.slice();
  dias = ordenSemana(dias).slice(0, max);
  const h = hora(o.h) === null ? 18 * 60 : o.h;
  const horas = {};
  dias.forEach(d => { const v = hora(o.horas && o.horas[d]); horas[d] = v === null ? h : v; });
  return { dias, misma: o.misma !== false, h, horas };
}
function sanearCuerpo(x){
  const o = (x && typeof x === 'object') ? x : {};
  const sel = Array.isArray(o.sel) ? o.sel.filter((id, i, a) => CUERPO_IDS.includes(id) && a.indexOf(id) === i) : [];
  // Formato de la 4.14 y anteriores: modo, n.º de días, sesiones {wd,h}, pwd, ph y prog
  let mw = o.mw, db = o.db;
  if (!mw) {
    const ses = Array.isArray(o.ses) ? o.ses.filter(v => v && Number.isInteger(v.wd)) : [];
    mw = ses.length
      ? { dias: ses.map(v => v.wd), horas: Object.fromEntries(ses.map(v => [v.wd, v.h])), h: ses[0].h, misma: new Set(ses.map(v => v.h)).size <= 1 }
      : { dias: WD_DEF[[2, 3, 4].includes(o.dias) ? o.dias : 3] };
  }
  if (!db) db = { dias: o.pwd, h: o.ph, misma: true, prog: o.prog };
  const u = (o.usa && typeof o.usa === 'object') ? o.usa : { mw: o.modo !== 'prog', db: o.modo === 'prog' };
  const usa = { mw: u.mw === true, db: u.db === true };
  if (!usa.mw && !usa.db) usa.mw = true;
  const dbH = sanearHorario(db, [1, 3, 5], DB_DIAS[0], DB_DIAS[1]);
  dbH.prog = DB_PROG_IDS.includes(db && db.prog) ? db.prog : 'primer-program';
  return { sel, usa, mw: sanearHorario(mw, [1, 3, 5], MW_DIAS[0], MW_DIAS[1]), db: dbH, agenda: o.agenda === true };
}
let cuerpo = sanearCuerpo(LS.get('mpt_cuerpo', null));
function guardarCuerpo(){ LS.set('mpt_cuerpo', cuerpo); }

function zonaDe(id){ return CUERPO_ZONAS.find(z => z.id === id); }
function urlMuscleWiki(z, tipo){
  return MW_BASE + (getLang() === 'es' ? '/es-es' : '') + '/exercises/' + z.mw + '/' + (tipo || 'bodyweight');
}
function urlDarebee(p){ return DB_BASE + '/' + p; }
function urlPrograma(id){ return urlDarebee('programs/' + id + '.html'); }
function urlReto(regs){ return urlDarebee('challenge/goal/' + regs.map(r => DB_RETO[r]).sort().join('%7C') + '.html'); }

// Cada cambio se guarda; si el plan está en la Agenda, la Agenda se actualiza.
// La pantalla se repinta SIN moverse: quien está editando sigue donde estaba.
function czCambio(){ guardarCuerpo(); if (cuerpo.agenda) czSincronizar(); conservarPos(renderCuerpo); }
function czToggle(id){
  if (!CUERPO_IDS.includes(id)) return;
  const i = cuerpo.sel.indexOf(id);
  if (i >= 0) cuerpo.sel.splice(i, 1); else cuerpo.sel.push(id);
  czCambio();
}
function czTodo(on){ cuerpo.sel = on ? CUERPO_IDS.slice() : []; czCambio(); }
// Qué sistemas entran en el plan: uno o los dos (siempre queda al menos uno)
function czUsa(sis){
  const u = Object.assign({}, cuerpo.usa); u[sis] = !u[sis];
  if (!u.mw && !u.db) return;
  cuerpo.usa = u; czCambio();
}
function czProg(id){ if (DB_PROG_IDS.includes(id)) { cuerpo.db.prog = id; czCambio(); } }
// Horario de cada sistema (sis = 'mw' | 'db'): mismos manejadores para los dos
const czHor = sis => sis === 'db' ? cuerpo.db : cuerpo.mw;
const czRango = sis => sis === 'db' ? DB_DIAS : MW_DIAS;
const czMin = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
function czHDia(sis, d){
  const hz = czHor(sis), [min, max] = czRango(sis), i = hz.dias.indexOf(d);
  if (i >= 0) {
    if (hz.dias.length <= min) { if (min > 1) toast(t('cz_mw_rango')); return; }
    hz.dias.splice(i, 1);
  } else {
    if (hz.dias.length >= max) { toast(t('cz_mw_rango')); return; }
    hz.dias.push(d); hz.horas[d] = hz.h;
  }
  hz.dias = ordenSemana(hz.dias); czCambio();
}
function czHMisma(sis, on){
  const hz = czHor(sis);
  if (on) hz.h = hz.horas[hz.dias[0]]; else hz.dias.forEach(d => { hz.horas[d] = hz.h; });
  hz.misma = !!on; czCambio();
}
function czHHora(sis, v){ const m = czMin(v); if (m !== null) { czHor(sis).h = m; czCambio(); } }
function czHHoraDia(sis, d, v){ const m = czMin(v), hz = czHor(sis); if (m !== null && hz.dias.includes(d)) { hz.horas[d] = m; czCambio(); } }
const czHoraDe = (hz, d) => hz.misma ? hz.h : hz.horas[d];
function czAgenda(on){
  cuerpo.agenda = !!on; guardarCuerpo(); czSincronizar(); conservarPos(renderCuerpo);
  toast(t(on ? 'cz_ag_added' : 'cz_ag_removed'));
}

/* Plan músculo a músculo: cada zona elegida sale DOS días por semana, en días
   distintos, intercalando las regiones (arriba, abajo, centro) para que cada
   sesión quede equilibrada. */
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
  return plan.map(d => CUERPO_IDS.filter(id => d.includes(id)));
}

/* Agenda: las sesiones son prácticas propias (categoría «Físico», marcadas con
   fis) y momentos propios semanales que las proponen el día y a la hora
   elegidos. Se rehacen enteras en cada cambio. Las prácticas fis no entran en el
   patrón ni en el azar: solo salen en sus días. */
function czSincronizar(){
  const viejas = new Set(userLib.filter(p => p.fis).map(p => p.id));
  userLib = userLib.filter(p => !p.fis);
  userEvents = userEvents.filter(e => !e.fis && !viejas.has(e.pid));
  favs = favs.filter(f => !viejas.has(f)); paused = paused.filter(f => !viejas.has(f));
  if (cuerpo.agenda) {
    const base = Date.now(), cat = t('cat_fisico'), hoy = new Date();
    const momento = (pid, k, wd, h) => {
      const e = sanearEvento({id: 'e' + base + 'f' + k, pid, time: h, rep: 'wdays', wd,
        startY: hoy.getFullYear(), startM: hoy.getMonth() + 1, startD: hoy.getDate()});
      if (e) e.fis = true;
      return e;
    };
    // Programa de DAREBEE: una práctica con su enlace; un momento con todos los días
    // (misma hora) o uno por día (cada día a su hora)
    if (cuerpo.usa.db) {
      const hz = cuerpo.db, pr = DB_PROGRAMAS.find(x => x.id === hz.prog);
      const p = {id: 'u' + base + 'fp', cat, fis: true, title: t('cz_ses_prog').replace('{p}', t(pr.k)),
        text: t('cz_ses_prog_txt'), link: urlPrograma(pr.id)};
      userLib.push(p);
      if (hz.misma) userEvents.push(momento(p.id, 'p', hz.dias.slice(), hz.h));
      else hz.dias.forEach((d, i) => userEvents.push(momento(p.id, 'p' + i, [d], hz.horas[d])));
    }
    // Músculo a músculo: una sesión por día elegido, con las zonas repartidas
    if (cuerpo.usa.mw && cuerpo.sel.length) {
      const hz = cuerpo.mw;
      planCuerpo(cuerpo.sel, hz.dias.length).forEach((zonas, i) => {
        const d = hz.dias[i];
        const p = {id: 'u' + base + 'f' + i, cat, fis: true, title: t('cz_ses_title').replace('{n}', i + 1),
          text: t('cz_ses_txt').replace('{z}', zonas.map(id => t('cz_' + id)).join(', ')), link: urlDarebee(DB_CALENTAR)};
        userLib.push(p); userEvents.push(momento(p.id, i, [d], czHoraDe(hz, d)));
      });
    }
    userEvents = userEvents.filter(Boolean);
  }
  LS.set('mpt_userlib', userLib); LS.set('mpt_events', userEvents);
  LS.set('mpt_favs', favs); LS.set('mpt_paused', paused); libCacheDirty();
  LS.set('mpt_plans', {});
  try { rebuildToday(); } catch (e) {}
  try { scheduleNext(); } catch (e) {}
}

/* ---- Mapa del cuerpo: dibujo propio (el de MuscleWiki tiene derechos) ----
   Cada forma se describe por una mitad (lado izquierdo) y se refleja. Las curvas
   se suavizan con Catmull-Rom para que la silueta y los músculos sean redondos. */
const r1 = v => Math.round(v * 10) / 10;
function curva(pts){
  const n = pts.length, P = i => pts[(i + n) % n];
  let d = 'M' + pts[0][0] + ',' + pts[0][1];
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += ' C' + r1(p1[0] + (p2[0] - p0[0]) / 6) + ',' + r1(p1[1] + (p2[1] - p0[1]) / 6) + ' '
       + r1(p2[0] - (p3[0] - p1[0]) / 6) + ',' + r1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + p2[0] + ',' + p2[1];
  }
  return d + 'Z';
}
const espejo = pts => pts.map(([x, y]) => [200 - x, y]);
const par = pts => `<path d="${curva(pts)}"/><path d="${curva(espejo(pts))}"/>`;
// Silueta: mitad izquierda del cuello a la entrepierna, y su reflejo
const SILUETA = [[91,57],[88,67],[78,72],[64,77],[54,84],[48,96],[45,112],[43,128],[41,142],[38,158],[35,176],[32,192],[29,204],
  [31,216],[37,218],[41,208],[44,196],[48,180],[52,162],[56,146],[59,130],[62,116],[66,126],[67,146],[68,166],[66,184],[65,204],
  [67,232],[70,262],[73,290],[74,304],[72,322],[73,346],[76,372],[75,388],[73,398],[84,402],[93,399],[92,386],[92,370],[93,344],
  [95,318],[95,302],[96,276],[97,246],[98,228],[100,220]];
function siluetaCuerpo(){
  const contorno = SILUETA.concat(espejo(SILUETA).reverse().slice(1));
  return `<path class="czbase" d="${curva(contorno)}"/><ellipse class="czbase" cx="100" cy="34" rx="16" ry="20"/>`;
}
const ABS = [118, 135, 152, 169].map((y, i) => `<rect x="88.5" y="${y}" width="10" height="${i === 3 ? 18 : 14}" rx="3.5"/><rect x="101.5" y="${y}" width="10" height="${i === 3 ? 18 : 14}" rx="3.5"/>`).join('');
const ANTEBRAZO = [[44,148],[52,150],[54,160],[50,176],[44,190],[38,190],[38,172],[40,158]];
const HOMBRO = [[64,79],[56,84],[50,94],[48,106],[54,110],[61,100],[68,88]];
const CUERPO_DELANTE = [
  ['cuello', par([[92,58],[97,62],[99,76],[94,77],[89,70]])],
  ['hombros', par(HOMBRO)],
  ['pecho', par([[70,86],[84,84],[97,88],[98,104],[92,114],[78,115],[68,108],[64,96]])],
  ['biceps', par([[50,112],[56,110],[60,122],[58,138],[52,144],[46,136],[46,122]])],
  ['antebrazos', par(ANTEBRAZO)],
  ['abdominales', ABS],
  ['oblicuos', par([[70,118],[84,120],[86,150],[84,182],[74,190],[69,170],[68,140]])],
  ['cuadriceps', par([[70,228],[84,226],[95,236],[95,266],[90,292],[82,298],[75,292],[71,264]])]
];
const CUERPO_DETRAS = [
  ['cuello', par([[92,56],[99,56],[99,66],[93,66]])],
  ['trapecio', par([[100,58],[93,60],[86,70],[70,78],[80,88],[92,104],[100,128]])],
  ['hombros', par(HOMBRO)],
  ['dorsales', par([[66,104],[78,100],[90,112],[95,134],[90,158],[78,162],[70,146],[66,126]])],
  ['triceps', par([[46,112],[53,110],[58,124],[57,140],[50,146],[45,134],[44,122]])],
  ['antebrazos', par(ANTEBRAZO)],
  ['lumbares', par([[88,150],[99,152],[99,188],[90,190],[85,176],[85,160]])],
  ['gluteos', par([[68,196],[84,192],[98,198],[99,220],[92,234],[78,236],[68,226],[66,210]])],
  ['isquios', par([[70,240],[84,238],[95,244],[95,274],[90,296],[80,298],[73,288],[70,264]])],
  ['gemelos', par([[73,306],[84,302],[92,310],[93,332],[88,356],[80,358],[75,344],[72,324]])]
];
function mapaCuerpoSVG(vista, zonas){
  const g = zonas.map(([id, formas]) => {
    const on = cuerpo.sel.includes(id), nombre = esc(t('cz_' + id));
    return `<g class="czona${on ? ' on' : ''}" data-z="${id}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${nombre}"
      onclick="czToggle('${id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();czToggle('${id}')}"><title>${nombre}</title>${formas}</g>`;
  }).join('');
  return `<figure class="czfig"><svg viewBox="22 10 156 396" role="group" aria-label="${esc(t(vista))}">${siluetaCuerpo()}${g}</svg>
    <figcaption>${t(vista)}</figcaption></figure>`;
}

function enlaceExt(url, texto){
  return `<a class="plink" href="${esc(url)}" target="_blank" rel="noopener noreferrer" onclick="statUso('cuerpo')">${texto}&nbsp;↗</a>`;
}
function fichaZona(id){
  const z = zonaDe(id);
  return `<div class="czficha">
    <h3>${esc(t('cz_' + id))}</h3>
    <p class="muted">${esc(t('cz_' + id + '_d'))}</p>
    <p class="czcal"><b>${t('cz_warm_zone')}</b> ${esc(t('cz_' + id + '_w'))}</p>
    <div class="czenl">${enlaceExt(urlMuscleWiki(z), t('cz_mw'))}
      ${enlaceExt(urlMuscleWiki(z, 'stretches'), t('cz_mw_mob'))}
      ${z.db.map(p => enlaceExt(urlDarebee('collections/' + p + '.html'), t('cz_db') + ' · ' + t('cz_c_' + p.replace(/-/g, '_')))).join('')}</div>
  </div>`;
}
const fmtHora = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
function botonesAgenda(puede){
  if (!puede) return '';
  return cuerpo.agenda
    ? `<p class="czok">✓ ${t('cz_ag_on')}</p><button class="btn ghost block" onclick="czAgenda(false)">${t('cz_ag_off_btn')}</button>`
    : `<button class="btn primary block" onclick="czAgenda(true)">📅 ${t('cz_ag_btn')}</button>`;
}
// Regiones de las zonas elegidas, para recomendar retos y programas
function regionesSel(){ return ['arriba', 'centro', 'abajo'].filter(r => cuerpo.sel.some(id => zonaDe(id).reg === r)); }

// Horario de un sistema: días en fichas y hora (la misma todos los días o una por día).
// Es el mismo para músculo a músculo y para el programa de DAREBEE.
function horarioHTML(sis){
  const hz = czHor(sis);
  const fichas = [1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="czchip${hz.dias.includes(d) ? ' on' : ''}"
    aria-pressed="${hz.dias.includes(d)}" onclick="czHDia('${sis}',${d})">${esc(nombreDia(d).slice(0, 3))}</button>`).join('');
  const una = hz.dias.length > 1;
  const horas = (hz.misma || !una)
    ? `<label class="fld" style="margin-top:10px">${t('cz_time')}</label>
       <input type="time" value="${fmtHora(hz.misma ? hz.h : hz.horas[hz.dias[0]])}" onchange="czHHora('${sis}',this.value)" style="margin-bottom:8px">`
    : hz.dias.map(d => `<div class="czdia-h"><h3>${esc(nombreDia(d))}</h3>
        <input type="time" value="${fmtHora(hz.horas[d])}" aria-label="${esc(nombreDia(d) + ' · ' + t('cz_time'))}" onchange="czHHoraDia('${sis}',${d},this.value)"></div>`).join('');
  return `<p class="muted" style="margin:12px 0 6px">${t('cz_prog_days')}</p>
    <div class="czwd">${fichas}</div>
    ${una ? `<label class="chkrow" style="margin:10px 0 0"><input type="checkbox" ${hz.misma ? 'checked' : ''} onchange="czHMisma('${sis}',this.checked)"> <span>${t('cz_misma')}</span></label>` : ''}
    ${horas}`;
}
function planZonasHTML(sel){
  if (!sel.length) return `<p class="muted">${t('cz_plan_nozones')}</p>`;
  const hz = cuerpo.mw, plan = planCuerpo(sel, hz.dias.length);
  return `${horarioHTML('mw')}
    <div style="margin-top:12px">${plan.map((d, i) => `<div class="czdia">
      <div class="czdia-h"><h3>${t('cz_day').replace('{n}', i + 1)}</h3>
        <span class="muted">${esc(nombreDia(hz.dias[i]))} · ${fmtHora(czHoraDe(hz, hz.dias[i]))}</span></div>
      <p class="czdia-l">${enlaceExt(urlDarebee(DB_CALENTAR), t('cz_warm'))}</p>
      <ul>${d.map(id => `<li>${esc(t('cz_' + id))} · ${enlaceExt(urlMuscleWiki(zonaDe(id)), t('cz_mw_short'))}</li>`).join('')}</ul>
      <p class="czdia-l">${enlaceExt(urlDarebee(DB_CALMA), t('cz_cool'))}</p>
    </div>`).join('')}</div>
    <p class="muted" style="margin:6px 0 0;font-size:.86rem">${t('cz_plan_rest')}</p>`;
}
function planProgHTML(){
  const regs = regionesSel();
  return `${regs.length ? `<p class="muted" style="margin:0 0 6px"><b>${t('cz_rec')}</b></p>
      <ul class="czprog">
        <li>${enlaceExt(urlReto(regs), t('cz_rec_reto').replace('{z}', regs.map(r => t('cz_reg_' + r)).join(', ')))}</li>
        ${regs.length >= 2 ? `<li>${t('cz_rec_full')}</li>` : ''}
      </ul>` : ''}
    <p class="muted" style="margin:10px 0 6px">${t('cz_prog_pick')}</p>
    <div class="czprogs" role="radiogroup">
      ${DB_PROGRAMAS.map(p => `<div class="czprogfila${cuerpo.db.prog === p.id ? ' on' : ''}">
        <button type="button" role="radio" aria-checked="${cuerpo.db.prog === p.id}" class="czradio" onclick="czProg('${p.id}')">${cuerpo.db.prog === p.id ? '◉' : '○'} ${esc(t(p.k))}</button>
        ${enlaceExt(urlPrograma(p.id), t('cz_see'))}
      </div>`).join('')}
    </div>
    ${horarioHTML('db')}`;
}

// Apartados plegables de Físico: mismo patrón que Ajustes y El Noveno Camino
// (cabecera con ▲/▼, «Plegar todo» arriba y «▲ Plegar» al final de cada apartado).
let czCollapsed = {};   // {idCaja:true} apartados plegados
function czPlegar(id){ czCollapsed[id] = !czCollapsed[id]; renderCuerpo(); verCaja('[data-cz=\'' + id + '\']'); }
function toggleAllCZ(){
  const ids = Array.from(document.querySelectorAll('[data-cz]')).map(e => e.dataset.cz);
  const todoPlegado = ids.every(id => czCollapsed[id]);
  ids.forEach(id => czCollapsed[id] = !todoPlegado);
  renderCuerpo();
}
function secCuerpo(id, titulo, cuerpoHTML){
  const abierta = !czCollapsed[id];
  return `<div class="card" data-cz="${id}">
    <h2 onclick="czPlegar('${id}')" style="cursor:pointer;margin:0">${titulo} <span class="muted">${abierta ? '▲' : '▼'}</span></h2>
    <div class="czbody" style="${abierta ? 'margin-top:10px' : 'display:none'}">
      ${cuerpoHTML}
      <p class="center cbtn" style="margin-top:10px"><button type="button" class="tbtn suave" onclick="czPlegar('${id}')">${t('set_collapse')}</button></p>
    </div>
  </div>`;
}

function renderCuerpo(){
  const M = document.getElementById('main');
  const sel = CUERPO_IDS.filter(id => cuerpo.sel.includes(id));
  const ids = sel.length ? ['mapa', 'zonas', 'plan'] : ['mapa', 'plan'];
  M.innerHTML = `
    ${matCabecera('toggleAllCZ()', ids.every(id => czCollapsed[id]))}
    ${secCuerpo('mapa', t('cz_title'), `
      <p class="muted" style="margin:0 0 12px;line-height:1.55">${t('cz_intro')}</p>
      <div class="czmapa">${mapaCuerpoSVG('cz_front', CUERPO_DELANTE)}${mapaCuerpoSVG('cz_back', CUERPO_DETRAS)}</div>
      <div class="czchips">${CUERPO_IDS.map(id => `<button type="button" class="czchip${cuerpo.sel.includes(id) ? ' on' : ''}"
        aria-pressed="${cuerpo.sel.includes(id)}" onclick="czToggle('${id}')">${esc(t('cz_' + id))}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px">
        <button class="btn ${sel.length===CUERPO_IDS.length ? 'gold' : 'ghost'}" style="flex:1" onclick="czTodo(true)" aria-pressed="${sel.length===CUERPO_IDS.length}">${t('cz_all')}</button>
        <button class="btn ghost" style="flex:1" onclick="czTodo(false)" ${sel.length ? '' : 'disabled'}>${t('cz_none')}</button>
      </div>`)}
    ${sel.length ? secCuerpo('zonas', t('cz_sel').replace('{n}', sel.length), `
      <p class="muted" style="margin:0 0 6px">${t('cz_sel_help')} ${enlaceExt(urlDarebee(DB_CALENTAR), t('cz_warm'))}</p>
      ${sel.map(fichaZona).join('')}`) : ''}
    ${secCuerpo('plan', t('cz_plan'), `
      <p class="muted" style="margin:0 0 10px;line-height:1.55">${t('cz_plan_help')}</p>
      <p class="muted" style="margin:0 0 10px;line-height:1.55">${t('cz_usa_help')}</p>
      <div class="row" role="group" style="margin-bottom:12px">
        <button class="btn ${cuerpo.usa.mw ? 'primary' : 'ghost'}" style="flex:1" aria-pressed="${cuerpo.usa.mw}" onclick="czUsa('mw')">${t('cz_mode_z')}</button>
        <button class="btn ${cuerpo.usa.db ? 'primary' : 'ghost'}" style="flex:1" aria-pressed="${cuerpo.usa.db}" onclick="czUsa('db')">${t('cz_mode_p')}</button>
      </div>
      ${cuerpo.usa.mw ? `<div class="czsis"><h3>${t('cz_mode_z')}</h3>${planZonasHTML(sel)}</div>` : ''}
      ${cuerpo.usa.db ? `<div class="czsis"><h3>${t('cz_mode_p')}</h3>${planProgHTML()}</div>` : ''}
      ${botonesAgenda(cuerpo.usa.db || (cuerpo.usa.mw && sel.length > 0))}`)}
    <div class="card">
      <p style="margin:0 0 10px;line-height:1.55"><b>${t('legal_cuerpo_t')}</b> ${t('legal_cuerpo')}</p>
      <p class="muted" style="margin:0;font-size:.86rem;line-height:1.5">${t('cz_credits')}</p>
    </div>
    <div class="card"><h2 style="margin:0 0 12px">${t('nc_social')}</h2>${ncSocialBlock()}</div>`;
}
