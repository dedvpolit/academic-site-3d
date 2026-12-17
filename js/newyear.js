/* =====================================================================
   newyear.js — пасхалка главной: нажмите на солнце.
   3D-часть (ускорение орбит, вспышка, ёлка из планет, гирлянда, цифры года, салют, снег) — World.newYear в js/world.js.
   Здесь: цифры отсчёта поверх сцены, карточка с поздравлением, звук (колокольчики синтезируются в браузере,
   без файлов) и управление: «Ещё раз», «Закрыть», Esc, нажатие мимо карточки.
   Ничего не отправляется в сеть; учебные данные не используются.
   ===================================================================== */
(function () {
  'use strict';
  if (!window.I18n) return;
  const T = (k, v) => I18n.t(k, v);
  const root = document.documentElement;

  // Год поздравления: с октября — уже следующий (в декабре 2026 — 2027)
  const now = new Date(), YEAR = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();

  let count = null, card = null, active = false, again = false, opener = null, cardTimer = 0;
  const lenis = () => window.Motion && Motion.lenis;

  /* ---------- звук: короткие колокольчики (Web Audio) ---------- */
  let ac = null, master = null;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    try { ac = new A(); master = ac.createGain(); master.gain.value = .22; master.connect(ac.destination); } catch (e) { ac = null; }
    return ac;
  }
  function bell(freq, at, dur, vol) {        // колокольчик: несколько негармоничных обертонов с затуханием
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + (at || 0);
    [[1, 1], [2.76, .45], [5.4, .22], [8.93, .1]].forEach(([m, g]) => {
      const o = a.createOscillator(), v = a.createGain();
      o.type = 'sine'; o.frequency.value = freq * m;
      v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime((vol || .5) * g, t0 + .008);
      v.gain.exponentialRampToValueAtTime(.0001, t0 + (dur || 1.6) / (m > 2 ? 1.6 : 1));
      o.connect(v); v.connect(master); o.start(t0); o.stop(t0 + (dur || 1.6) + .1);
    });
  }
  function tick() { bell(1320, 0, .35, .25); }
  function chime() {                          // «0»: аккорд + короткая мелодия «динь-динь-динь»
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * .02, 2.4, .42));
    [1318.5, 1318.5, 1318.5, 1318.5, 1318.5, 1318.5, 1318.5, 1568, 1046.5, 1174.7, 1318.5]
      .forEach((f, i) => bell(f, .9 + [0, .22, .44, .9, 1.12, 1.34, 1.8, 2.02, 2.24, 2.46, 2.68][i], .9, .26));
  }

  /* ---------- интерфейс ---------- */
  function ensure() {
    if (count) return;
    count = document.createElement('div'); count.className = 'ny-count'; count.setAttribute('aria-live', 'polite');
    document.body.appendChild(count);
    card = document.createElement('div'); card.className = 'ny-card'; card.hidden = true;
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'ny-title'); card.tabIndex = -1;
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-ny]'); if (!b) return;
      if (b.dataset.ny === 'again') { again = true; stop(); } else stop(true);
    });
    document.body.appendChild(card);
  }
  function paintCard() {
    if (!card) return;
    card.innerHTML =
      '<p class="ny-year" aria-hidden="true">' + YEAR + '</p>' +
      '<h2 id="ny-title">' + T('ny.title', { y: YEAR }) + '</h2>' +
      '<p>' + T('ny.wish') + '</p>' +
      '<div class="ny-actions"><button type="button" class="btn" data-ny="again">' + T('ny.again') + '</button>' +
      '<button type="button" class="btn ghost" data-ny="close">' + T('ny.close') + '</button></div>';
  }
  function showCount(text) {
    count.textContent = text; count.classList.remove('is-on'); void count.offsetWidth; count.classList.add('is-on');
  }

  function start() {
    if (active || !window.World || !World.newYear) return;
    ensure(); audio();                                   // звук разрешён: запуск по нажатию пользователя
    if (!World.newYear.start(YEAR)) return;
    active = true;
    if (!again) opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    again = false;
    const l = lenis(); if (l) try { l.stop(); } catch (e) { /* ок */ }
    root.classList.add('pc-lock');
  }
  function stop(restore) {
    if (!active) return;
    clearTimeout(cardTimer);
    card.hidden = true; count.classList.remove('is-on'); count.textContent = '';
    if (window.World && World.newYear) World.newYear.stop();
    if (restore && opener && document.contains(opener)) try { opener.focus({ preventScroll: true }); } catch (e) { /* ок */ }
  }
  function finish() {                                    // праздник закончился (3D всё убрало)
    active = false;
    if (again) { start(); return; }
    root.classList.remove('pc-lock');
    const l = lenis(); if (l) try { l.start(); } catch (e) { /* ок */ }
  }

  window.addEventListener('world:sun', start);
  window.addEventListener('world:newyear', e => {
    const d = e.detail || {}; if (!count) return;
    if (d.phase === 'tick') { showCount(String(d.n)); tick(); }
    else if (d.phase === 'boom') { count.classList.remove('is-on'); chime(); }
    else if (d.phase === 'party') {
      clearTimeout(cardTimer);
      cardTimer = setTimeout(() => { if (!active) return; paintCard(); card.hidden = false; card.focus({ preventScroll: true }); }, 1400);
    }
    else if (d.phase === 'off') finish();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && active) stop(true); });
  // нажатие мимо карточки, когда она уже открыта, — закрыть
  document.addEventListener('pointerdown', e => { if (active && card && !card.hidden && !card.contains(e.target) && !e.target.closest('.site-header')) stop(false); }, true);
  window.addEventListener('resize', () => { if (active && window.World && World.newYear) World.newYear.reframe(); });
  window.addEventListener('world:off', () => { if (active) { clearTimeout(cardTimer); if (card) card.hidden = true; active = false; again = false; root.classList.remove('pc-lock'); const l = lenis(); if (l) try { l.start(); } catch (er) { /* ок */ } } });
  window.addEventListener('pagehide', () => { if (active) stop(false); });
  I18n.onChange(() => { if (card && !card.hidden) paintCard(); });
})();
