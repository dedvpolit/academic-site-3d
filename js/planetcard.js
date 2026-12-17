/* =====================================================================
   planetcard.js — короткий клик по планете открывает небольшую карточку
   со СЛУЧАЙНЫМ предметом и самыми общими цифрами (в стиле карточек «Сценариев»).

   • Событие world:planet посылает js/world.js (нажатие без сдвига, короче 450 мс).
   • Предмет выбирается случайно из Data.subjects — не зависит от того, по какой
     планете нажали; два раза подряд один и тот же предмет не выпадает.
   • Цифры — только из Data.summary / Data.groupAverages (расчёты data.js не меняются).
   • Камера подлетает к нажатой планете и кружит вокруг неё (World.focusPlanet).
   • «Назад»: кнопка в карточке, Esc или кнопка «Назад» браузера — камера возвращается. Данные никуда не отправляются.
   ===================================================================== */
(function () {
  'use strict';
  if (!window.Data || !window.I18n) return;

  let card = null, last = null, cur = null, at = null, opener = null;

  function pick() {
    const list = Data.subjects || []; if (!list.length) return null;
    if (list.length === 1) return list[0];
    let s; do { s = list[Math.floor(Math.random() * list.length)]; } while (s === last);
    return s;
  }

  function colors(s) {
    const c = window.World && World.planetColors ? World.planetColors(s) : null;
    return c || ['#1f3a6e', '#4f6fa8', '#c6d4ee'];
  }

  function esc(v) { return String(v).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]); }

  function html(s) {
    const t = I18n.t, f = { subject: s };
    const sum = Data.summary(Data.students, f);
    const groups = Data.groupAverages(Data.students, f).sort((a, b) => b.avg - a.avg);
    const best = groups[0];
    const key = Data.statusKey(sum.avg);
    const c = colors(s);
    const stat = (k, v) => '<div class="pc-stat"><dt>' + esc(t(k)) + '</dt><dd>' + v + '</dd></div>';
    return '' +
      '<div class="pc-top" style="--pc-a:' + c[0] + ';--pc-b:' + c[1] + ';--pc-c:' + c[2] + '">' +
        '<span class="pc-orb" aria-hidden="true"></span>' +
        '<button type="button" class="btn ghost small pc-back" data-pc="close"><span aria-hidden="true">←</span> <span>' + esc(t('gal.back')) + '</span></button>' +
      '</div>' +
      '<div class="sbody pc-body">' +
        '<h2 id="pc-title">' + esc(I18n.subject(s)) + '</h2>' +
        '<p><span class="badge b-' + key + '">' + esc(t('st.' + key)) + '</span></p>' +
        '<dl class="pc-stats">' +
          stat('pc.avg', esc(I18n.num(sum.avg, 1)) + ' <small>(' + esc(Data.letter(sum.avg)) + ')</small>') +
          stat('pc.students', esc(sum.n)) +
          stat('pc.risk', esc(I18n.num(sum.riskShare, 0)) + ' %') +
          (best ? stat('pc.best', esc(best.group)) : '') +
        '</dl>' +
        '<div class="pc-actions">' +
          '<a class="btn" href="analytics.html?subject=' + encodeURIComponent(s) + '">' + esc(t('pc.open')) + '</a>' +
          '<button type="button" class="btn ghost" data-pc="again">' + esc(t('pc.again')) + '</button>' +
        '</div>' +
      '</div>';
  }

  function place() {
    if (!card || !at) return;
    if (matchMedia('(max-width: 600px)').matches || innerWidth < innerHeight) { card.style.left = ''; card.style.top = ''; card.classList.add('pc-sheet'); return; }
    card.classList.remove('pc-sheet');
    const w = card.offsetWidth, h = card.offsetHeight, m = 12, vw = innerWidth, vh = innerHeight;
    let x = at.x + 18, y = at.y - h / 2;
    if (zoomed) { x = vw - w - Math.max(24, vw * .07); y = (vh - h) / 2 + 30; }   // камера у планеты: планета слева, карточка справа
    if (x + w > vw - m) x = at.x - w - 18;                 // не помещается справа — слева от планеты
    x = Math.max(m, Math.min(vw - w - m, x));
    y = Math.max(m + 64, Math.min(vh - h - m, y));         // 64 — шапка сайта
    card.style.left = x + 'px'; card.style.top = y + 'px';
  }

  function render(s, focus) {
    cur = last = s;
    card.innerHTML = html(s);
    card.classList.remove('pc-in'); void card.offsetWidth; card.classList.add('pc-in');
    place();
    if (focus === 'again') { const b = card.querySelector('[data-pc="again"]'); if (b) b.focus({ preventScroll: true }); }
    else if (focus) card.focus({ preventScroll: true });       // фокус в карточку: Tab ведёт к её кнопкам, Esc закрывает
  }

  /* ---- полёт камеры к планете + «Назад» (кнопка, Esc, кнопка «Назад» браузера) ---- */
  let zoomed = false, pushed = false;
  const lenis = () => window.Motion && Motion.lenis;
  function zoomIn(subject) {
    if (!subject || !window.World || !World.focusPlanet || !World.focusPlanet(subject)) return;
    if (!zoomed) {
      zoomed = true;
      const l = lenis(); if (l) try { l.stop(); } catch (e) { /* ок */ }
      document.documentElement.classList.add('pc-lock');
      if (!pushed) try { history.pushState({ planetCard: 1 }, ''); pushed = true; } catch (e) { pushed = false; }   // «Назад» браузера закроет вид планеты
    }
  }
  function zoomOut() {
    if (!zoomed) return; zoomed = false;
    if (window.World && World.unfocus) World.unfocus();
    document.documentElement.classList.remove('pc-lock');
    const l = lenis(); if (l) try { l.start(); } catch (e) { /* ок */ }
  }
  window.addEventListener('popstate', () => { if (pushed) { pushed = false; close(true, true); } });

  function open(d) {
    const s = pick(); if (!s) return;
    zoomIn(d.subject);
    if (card && !card.hidden) { at = { x: d.x, y: d.y }; render(s, false); return; }   // уже у планеты: просто другая планета и новый предмет
    opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    if (!card) {
      card = document.createElement('div');
      card.className = 'scard planet-card';
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-labelledby', 'pc-title');
      card.tabIndex = -1;
      card.addEventListener('click', e => {
        const b = e.target.closest('[data-pc]'); if (!b) return;
        if (b.dataset.pc === 'close') close(true);
        else render(pick(), 'again');
      });
      document.body.appendChild(card);
    }
    at = { x: d.x, y: d.y };
    card.hidden = false;
    render(s, true);
  }

  function close(restore, fromHistory) {
    if (!card || card.hidden) return;
    card.hidden = true; cur = null;
    zoomOut();
    if (pushed && !fromHistory) { pushed = false; try { history.back(); } catch (e) { /* ок */ } }   // убираем свою запись из истории
    if (restore && opener && document.contains(opener)) try { opener.focus({ preventScroll: true }); } catch (e) { /* ок */ }
    opener = null;
  }

  window.addEventListener('world:planet', e => open(e.detail || { x: innerWidth / 2, y: innerHeight / 2 }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && card && !card.hidden) close(true); });
  window.addEventListener('resize', place);
  window.addEventListener('world:off', () => close(false));
  window.addEventListener('world:newyear', e => { if (e.detail && e.detail.phase === 'count') close(false); });   // пасхалка с солнцем (js/newyear.js)
  window.addEventListener('pagehide', () => { if (card && !card.hidden) { pushed = false; close(false, true); } });
  window.addEventListener('theme:changed', () => { if (cur) render(cur, false); });
  I18n.onChange(() => { if (cur) render(cur, false); });
})();
