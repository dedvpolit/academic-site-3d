/* =====================================================================
   miniplanet.js — виджет «мини-планета» у фильтров (страница Analytics).
   Подписан на Store: при любом изменении фильтров/порога показывает планету выбранного предмета
   (или всю систему, если предмет не выбран), студентов вокруг неё (тёплые — в зоне риска; не прошедшие фильтры скрыты)
   и цифры выборки: средний балл и доля риска — те же, что в заголовочном выводе.
   Рисует общий 3D-мир (World.mini). Без 3D остаётся статичная «планета» из CSS и те же цифры.
   ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const box = document.getElementById('miniPlanet'); if (!box || !window.Store || !window.Data) return;
  const cv = box.querySelector('.mp-canvas'), dot = box.querySelector('.mp-dot');
  const elName = document.getElementById('mpName'), elAvg = document.getElementById('mpAvg'), elRisk = document.getElementById('mpRisk');
  const T = (k, v) => I18n.t(k, v);

  // 2D-канвас с запасом под плотность пикселей: картинка копируется из общего WebGL-канваса
  const size = Math.round((cv.getBoundingClientRect().width || 96) * Math.min(window.devicePixelRatio || 1, 2));
  cv.width = cv.height = size;
  const on = !!(window.World && World.ready && World.mini.attach(cv));
  box.classList.toggle('is-3d', on);

  if (on && 'IntersectionObserver' in window)            // за пределами экрана мини-сцену не рисуем
    new IntersectionObserver(es => World.mini.setVisible(es[0].isIntersecting)).observe(box);

  let lastKey = '';
  function update() {
    const st = Store.state, list = Store.list(), f = Store.filt(), subject = st.subject;
    const s = list.length ? Data.summary(list, f) : null;
    elName.textContent = subject === 'all' ? T('an.allSubjects') : I18n.subject(subject);
    elAvg.textContent = s ? I18n.num(s.avg) : '—';
    elRisk.textContent = s ? I18n.num(s.riskShare) + ' %' : '—';
    // запасная «планета» без 3D: размер — балл, тёплое свечение — доля риска
    if (dot && s) { dot.style.setProperty('--s', Math.max(0, Math.min(1, (s.avg - 45) / 50)).toFixed(2)); dot.style.setProperty('--r', Math.min(1, s.riskShare / 40).toFixed(2)); }
    if (!on) return;
    const ids = list.length < Data.students.length ? new Set(list.map(x => x.id)) : null;
    const key = subject + '|' + (ids ? list.map(x => x.id).join(',') : '*') + '|' + Data.RISK;
    if (key === lastKey) return; lastKey = key;
    World.mini.update({ subject, ids });
    World.highlight(subject === 'all' ? null : subject);  // та же планета слабо подсвечивается в фоновой сцене
  }
  Store.subscribe(update);                                // фильтры, ползунок порога, загрузка CSV — всё идёт через Store.set
  I18n.onChange(update);
  window.addEventListener('data:replaced', () => { lastKey = ''; update(); });
  update();
});
