/* Moment · Hábitos digitales (4.14)
   Apartado de Materia con recomendaciones para que el móvil distraiga menos.
   Por ahora: un lanzador minimalista (Olauncher). Son apps externas: Moment no las
   instala ni se conecta a ellas; solo enseña los enlaces a sus fichas oficiales.
   Datos comprobados en F-Droid y en el repositorio del proyecto. */

const HAB_LANZADOR = {
  nombre: 'Olauncher',
  licencia: 'GPL-3.0',
  fdroid: 'https://f-droid.org/packages/app.olauncher/',
  play: 'https://play.google.com/store/apps/details?id=app.olauncher',
  codigo: 'https://github.com/tanujnotes/Olauncher'
};

function habitosEnlace(url, texto){
  return `<a class="plink" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${texto}&nbsp;↗</a>`;
}
function habitosHTML(){
  const L = HAB_LANZADOR;
  return `<div class="card">
      <h2 style="margin:0 0 10px">📱 ${t('hab_title')}</h2>
      <p class="muted" style="margin:0 0 12px">${t('hab_intro')}</p>
      <div class="subcaja">
        <p style="margin:0 0 4px"><b>${t('hab_lanz_t')}</b></p>
        <p class="muted" style="margin:0 0 8px">${t('hab_lanz_que')}</p>
        <p style="margin:0 0 8px">${t('hab_lanz_rec')}</p>
        <p class="muted" style="margin:0 0 8px">${t('hab_lanz_func')}</p>
        ${habitosEnlace(L.fdroid, t('hab_f_droid'))}
        ${habitosEnlace(L.play, t('hab_play'))}
        ${habitosEnlace(L.codigo, t('hab_codigo'))}
        <p class="muted" style="margin:10px 0 0;font-size:.85rem">${t('hab_lanz_perm')}</p>
        <p class="muted" style="margin:6px 0 0;font-size:.85rem">${t('hab_lanz_vuelta')}</p>
      </div>
      <p class="muted" style="margin:12px 0 0;font-size:.85rem">${t('hab_nota')}</p>
    </div>`;
}
