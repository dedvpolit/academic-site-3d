/* =====================================================================
   main.js — общие функции для всех страниц:
   1) меню (подсветка активной страницы, бургер);
   2) значок «Демо-данные» в шапке;
   3) главная: живой заголовок и три показателя (считаются из data.js);
   4) страница «Методика»: порог, шкала оценок из Data;
   5) фоновая музыка: значок в шапке + панель (состояние в sessionStorage);
   6) плейсхолдеры для изображений и видео, пока нет ваших файлов;
   7) валидация формы на странице Contact.
   ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const f1 = x => I18n.num(x);
  const T = (k, v) => I18n.t(k, v);

  /* ---------- 1. МЕНЮ ---------- */
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach(a => {
    if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');   // подсветка активной страницы
  });
  const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
  if (burger) burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });

  /* ---------- 2. ЗНАЧОК «ДЕМО-ДАННЫЕ» (один на весь сайт, вместо повторяющихся пометок) ---------- */
  const bar = document.querySelector('.site-header .bar');
  const badge = document.createElement('span');
  badge.className = 'demo-badge'; badge.tabIndex = 0;
  let usingCsv = false;
  const paintBadge = () => {
    badge.textContent = T(usingCsv ? 'demo.csv' : 'demo.badge');
    badge.title = T('demo.tip'); badge.setAttribute('aria-label', T(usingCsv ? 'demo.csv' : 'demo.badge') + '. ' + T('demo.tip'));
    badge.classList.toggle('own', usingCsv);
  };
  bar.insertBefore(badge, bar.querySelector('.lang'));
  window.addEventListener('data:replaced', () => { usingCsv = true; paintBadge(); });   // analytics.js сообщает о загрузке CSV
  paintBadge();

  /* ---------- 3. ГЛАВНАЯ: живой заголовок и три показателя (всё из Data) ---------- */
  const all = { subject: 'all', sem: 'all' };
  const sum = Data.summary(Data.students, all);
  // Мини-график «средний балл по семестрам» с пунктиром порога риска (чистый SVG)
  function sparkSvg(sems) {
    const W = 380, H = 190, L = 20, R = 20, TOP = 26, B = 36;
    const lo = Math.floor(Math.min(Data.RISK, ...sems.map(s => s.avg)) - 4), hi = Math.ceil(Math.max(Data.RISK, ...sems.map(s => s.avg)) + 4);
    const x = i => L + (sems.length > 1 ? i * (W - L - R) / (sems.length - 1) : (W - L - R) / 2);
    const y = v => TOP + (hi - v) * (H - TOP - B) / (hi - lo);
    const ty = y(Data.RISK).toFixed(1);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + T('home.spark.cap') + '">' +
      '<line class="sp-thr" x1="' + L + '" x2="' + (W - R) + '" y1="' + ty + '" y2="' + ty + '"/>' +
      '<text class="sp-thr-t" x="' + (W - R) + '" y="' + (+ty - 6) + '" text-anchor="end">' + T('home.spark.thr', { v: Data.RISK }) + '</text>' +
      '<polyline class="sp-line" points="' + sems.map((s, i) => x(i).toFixed(1) + ',' + y(s.avg).toFixed(1)).join(' ') + '"/>' +
      sems.map((s, i) => '<circle class="sp-dot" cx="' + x(i).toFixed(1) + '" cy="' + y(s.avg).toFixed(1) + '" r="4"/>' +
        '<text class="sp-val" x="' + x(i).toFixed(1) + '" y="' + (y(s.avg) - 10).toFixed(1) + '" text-anchor="middle">' + f1(s.avg) + '</text>' +
        '<text class="sp-ax" x="' + x(i).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle">' + T('home.spark.s', { n: s.sem }) + '</text>').join('') +
      '</svg><figcaption>' + T('home.spark.cap') + '</figcaption>';
  }
  function paintHome() {
    const h1 = document.getElementById('h1'); if (!h1) return;
    const ch = Data.subjectChanges(Data.students)[0];          // предмет с наименьшим изменением балла
    const dropped = ch && ch.delta < 0;                         // «просел» — только если балл реально снизился
    h1.textContent = T(dropped ? 'home.h1.drop' : 'home.h1.weak',
      { r: sum.risk.length, n: sum.n, s: I18n.subject(dropped ? ch.subject : sum.worstSubject.subject) });
    const first = sum.sems[0], last = sum.sems[sum.sems.length - 1], d = last.avg - first.avg;
    const fig = [
      [f1(sum.avg), T('home.f.avg')],
      [sum.risk.length + ' / ' + sum.n, T('home.f.risk')],
      [(d >= 0 ? '+' : '') + f1(d), T('home.f.trend', { n: Data.semesters.length })]
    ];
    const sp = document.getElementById('heroSpark'); if (sp) sp.innerHTML = sparkSvg(sum.sems);
    document.getElementById('figures').innerHTML = fig.map(x => '<div><dt>' + x[1] + '</dt><dd>' + x[0] + '</dd></div>').join('');
  }
  paintHome();

  /* ---------- 4. МЕТОДИКА: числа и шкала берутся из Data, а не вписаны в текст ---------- */
  function paintMethod() {
    const r = document.getElementById('meRisk'); if (!r) return;
    r.textContent = T('me.risk.p', { risk: Data.RISK0 });
    document.getElementById('meStatus').textContent = T('me.status.p', { good: Data.CUT.good, top: Data.CUT.top });
    const last = Data.SCALE[Data.SCALE.length - 1][0];
    document.getElementById('scaleBody').innerHTML = Data.SCALE.map(x => '<tr><th scope="row">' + x[1] + '</th><td class="num">' + x[0] + '</td></tr>').join('') +
      '<tr><th scope="row">F</th><td class="num">' + T('scale.below') + ' ' + last + '</td></tr>';
  }
  paintMethod();

  /* ---------- 5. ФОНОВАЯ МУЗЫКА: значок в шапке + всплывающая панель ----------
     Файл: assets/audio/background.mp3. Браузеры запрещают автозапуск звука, поэтому музыка
     стартует только по кнопке. Позиция, громкость, mute и «играла ли» хранятся в sessionStorage —
     при переходе на другую страницу трек продолжается с того же места. */
  const audio = document.createElement('audio');
  audio.src = 'assets/audio/background.mp3'; audio.loop = true; audio.preload = 'none';   // 4 МБ качаются только при запуске музыки
  document.body.appendChild(audio);

  const wrapM = document.createElement('div');
  wrapM.className = 'music';
  wrapM.innerHTML =
    '<button type="button" class="icon-btn" id="mBtn" aria-expanded="false" aria-controls="mPop">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/></svg>' +
    '</button>' +
    '<div class="pop" id="mPop" role="group" hidden>' +
      '<strong class="pop-t"></strong>' +
      '<div class="pop-row"><button type="button" class="btn small" id="mPlay"></button>' +
      '<button type="button" class="btn ghost small" id="mMute" aria-pressed="false"></button></div>' +
      '<label for="mVol" class="vol-l"></label><input type="range" id="mVol" min="0" max="1" step="0.05">' +
      '<p class="note m-note" id="mNote" role="status" hidden></p>' +
    '</div>';
  bar.insertBefore(wrapM, bar.querySelector('.burger'));
  const mBtn = wrapM.querySelector('#mBtn'), pop = wrapM.querySelector('#mPop'),
        bPlay = wrapM.querySelector('#mPlay'), bMute = wrapM.querySelector('#mMute'),
        vol = wrapM.querySelector('#mVol'), note = wrapM.querySelector('#mNote');
  let noteState = '';   // ключ текущей подсказки — чтобы перевести её при смене языка
  const ss = window.sessionStorage;
  const get = (k, d) => { try { const v = ss.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { ss.setItem(k, v); } catch (e) { /* хранилище недоступно — не страшно */ } };

  audio.volume = parseFloat(get('bgm.vol', '0.4')); vol.value = audio.volume;
  audio.muted = get('bgm.muted', '0') === '1';
  const savedTime = parseFloat(get('bgm.time', '0'));
  audio.addEventListener('loadedmetadata', () => { if (savedTime && savedTime < audio.duration) audio.currentTime = savedTime; });

  function paint() {
    const playing = !audio.paused;
    bPlay.textContent = playing ? T('mus.pause') : T('mus.play');
    bMute.textContent = audio.muted ? T('mus.unmute') : T('mus.mute');
    bMute.setAttribute('aria-pressed', audio.muted);
    mBtn.classList.toggle('on', playing);
    mBtn.setAttribute('aria-label', T('mus.btn') + ' — ' + T(playing ? 'mus.pause' : 'mus.play'));
    mBtn.title = T('mus.btn');
    pop.setAttribute('aria-label', T('mus.group'));
    wrapM.querySelector('.pop-t').textContent = T('mus.title');
    wrapM.querySelector('.vol-l').textContent = T('mus.vol');
    if (noteState && !note.hidden) note.textContent = T(noteState);
  }
  function play() {
    return audio.play().then(() => { set('bgm.playing', '1'); note.hidden = true; paint(); })
      .catch(() => {   // браузер заблокировал запуск или файла нет
        note.hidden = false; noteState = audio.error ? 'mus.nofile' : 'mus.press'; paint();
      });
  }
  const setPop = open => { pop.hidden = !open; mBtn.setAttribute('aria-expanded', open); };
  mBtn.addEventListener('click', () => setPop(pop.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { setPop(false); mBtn.focus(); } });
  document.addEventListener('click', e => { if (!pop.hidden && !wrapM.contains(e.target)) setPop(false); });
  bPlay.addEventListener('click', () => {
    if (audio.paused) play(); else { audio.pause(); set('bgm.playing', '0'); paint(); }
  });
  bMute.addEventListener('click', () => { audio.muted = !audio.muted; set('bgm.muted', audio.muted ? '1' : '0'); paint(); });
  vol.addEventListener('input', () => { audio.volume = +vol.value; set('bgm.vol', vol.value); });
  audio.addEventListener('timeupdate', () => set('bgm.time', audio.currentTime.toFixed(1)));
  window.addEventListener('pagehide', () => set('bgm.time', audio.currentTime.toFixed(1)));
  audio.addEventListener('error', () => { note.hidden = false; noteState = 'mus.nofile'; paint(); });
  paint();
  // Если музыка играла на прошлой странице — продолжаем при первом действии пользователя
  if (get('bgm.playing', '0') === '1') {
    audio.play().then(paint).catch(() => {
      const resume = () => { play(); };
      document.addEventListener('pointerdown', resume, { once: true });
      document.addEventListener('keydown', resume, { once: true });
    });
  }

  /* ---------- 5а. ТЁМНАЯ / СВЕТЛАЯ ТЕМА: кнопка в шапке; выбор хранится в localStorage ("theme") ---------- */
  const root = document.documentElement;
  const themeBtn = document.createElement('button');
  themeBtn.type = 'button'; themeBtn.className = 'icon-btn theme-btn';
  themeBtn.innerHTML =
    '<svg class="i-moon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' +
    '<svg class="i-sun" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const isDark = () => root.getAttribute('data-theme') === 'dark';
  const paintTheme = () => {
    const label = T(isDark() ? 'theme.toLight' : 'theme.toDark');
    themeBtn.setAttribute('aria-label', label); themeBtn.title = label;
  };
  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { /* хранилище недоступно — не страшно */ }
    paintTheme();
    window.dispatchEvent(new Event('theme:changed'));      // analytics.js перерисовывает графики
  });
  bar.insertBefore(themeBtn, bar.querySelector('.music') || bar.querySelector('.burger'));
  window.addEventListener('theme:changed', paintTheme);   // тема сменилась не кнопкой (возврат из кэша «Назад»)
  paintTheme();
  I18n.onChange(paintTheme);

  /* ---------- 6. ПЛЕЙСХОЛДЕРЫ ИЗОБРАЖЕНИЙ И ВИДЕО ---------- */
  function placeholder(img) {
    const d = document.createElement('div');
    d.className = 'ph'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', img.alt);
    d.dataset.i18n = 'ph';
    d.dataset.i18nVars = JSON.stringify({ src: img.getAttribute('src'), size: img.dataset.size || '1200×800' });
    if (img.dataset.i18nAttr) d.dataset.i18nAttr = img.dataset.i18nAttr.replace(/(^|;)\s*alt:/g, '$1aria-label:');   // alt → aria-label, переводится при смене языка
    d.textContent = T('ph', { src: img.getAttribute('src'), size: img.dataset.size || '1200×800' });
    img.replaceWith(d);
  }
  document.querySelectorAll('img[data-ph]').forEach(img => {
    if (img.complete && img.naturalWidth === 0) placeholder(img);
    else img.addEventListener('error', () => placeholder(img), { once: true });
  });
  const box = document.querySelector('.video-box');
  if (box) {
    const v = box.querySelector('video'), src = v.querySelector('source');
    const fb = () => box.classList.add('fallback');       // нет видео → показываем CSS-анимацию
    src.addEventListener('error', fb);
    if (v.networkState === 3) fb();
  }

  /* ---------- 7. ФОРМА КОНТАКТОВ ---------- */
  const form = document.getElementById('contactForm');
  if (form) {
    const rules = {
      name: v => v.trim().length >= 2 || 'val.name',
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'val.email',
      topic: v => !!v || 'val.topic',
      message: v => v.trim().length >= 10 || 'val.message'
    };   // при ошибке правило возвращает КЛЮЧ сообщения — его переводит I18n
    const check = el => {
      const r = rules[el.name]; if (!r) return true;
      const res = r(el.value), ok = res === true;
      el.classList.toggle('invalid', !ok); el.setAttribute('aria-invalid', !ok);
      const errEl = document.getElementById('err-' + el.name);
      errEl.dataset.i18n = ok ? '' : res; errEl.textContent = ok ? '' : T(res);
      return ok;
    };
    form.querySelectorAll('input[name],select[name],textarea[name]').forEach(el => el.addEventListener('blur', () => check(el)));
    form.addEventListener('submit', e => {
      e.preventDefault();                                   // реальной отправки нет
      let ok = true;
      form.querySelectorAll('input[name],select[name],textarea[name]').forEach(el => { if (!check(el)) ok = false; });
      const agree = form.querySelector('#agree'), ea = document.getElementById('err-agree');
      ea.dataset.i18n = agree.checked ? '' : 'val.agree'; ea.textContent = agree.checked ? '' : T('val.agree');
      if (!agree.checked) ok = false;
      const status = document.getElementById('formStatus');
      if (!ok) { status.className = 'msg-err'; status.dataset.i18n = 'val.fix'; status.textContent = T('val.fix'); form.querySelector('.invalid, #agree:not(:checked)').focus(); return; }
      status.className = 'msg-ok'; status.dataset.i18n = 'val.ok'; status.textContent = T('val.ok');
      form.reset();
    });
  }

  /* ---------- Видео по языку сайта: avatar-ru / avatar-en / avatar-kk ---------- */
  function paintVideo() {
    const v = document.querySelector('.video-box video'); if (!v) return;
    const src = 'assets/video/avatar-' + I18n.lang + '.mp4';
    if (!v.currentSrc.endsWith(src)) { v.querySelector('source').src = src; v.closest('.video-box').classList.remove('fallback'); v.load(); }
  }
  paintVideo();
  // Видео внизу главной: preload="none" в разметке, метаданные — только когда блок подъезжает к экрану (экономия ~2 МБ на входе)
  (function lazyVideo() {
    const v = document.querySelector('.video-box video'); if (!v) return;
    const wake = () => { if (v.preload === 'none') { v.preload = 'metadata'; if (v.readyState === 0) v.load(); } };
    if (!('IntersectionObserver' in window)) return wake();
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); wake(); } }, { rootMargin: '600px 0px' });
    io.observe(v);
  })();

  /* ---------- 8. СМЕНА ЯЗЫКА: перерисовываем то, что собрано скриптом ---------- */
  I18n.onChange(() => {
    I18n.apply(document);        // статические тексты, ошибки формы, плейсхолдеры картинок
    paintBadge(); paintHome(); paintMethod(); paintVideo(); paint();
  });
});
