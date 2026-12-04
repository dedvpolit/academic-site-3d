/* =====================================================================
   fx.js — микро-взаимодействия (Stage 5). Отдельный слой: логику данных, Store и мир не трогает.
     1) Текстовые поля [data-fx~="type"] и поле чата: набранная буква поднимается с размытием и свечением, удалённая
        тает и рассыпается не более чем на 20 частиц. Настоящий <input> остаётся (текст прозрачный), буквы рисует зеркальный слой.
     2) Магнитные кнопки (.btn, .icon-btn, .fab) — только мышь.
     3) Мягкий курсор-кольцо — только мышь; родной курсор не скрывается (доступность, текстовый курсор в полях).
     4) Заголовки h1: появление по словам; полный текст остаётся в aria-label.
   При prefers-reduced-motion слой не включается совсем. Настройки — в CONFIG.
   ===================================================================== */
(function () {
  'use strict';
  const reduced = window.Motion ? Motion.reduced : !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduced) return;
  const fine = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  const root = document.documentElement;
  const CONFIG = {
    particles: 20,            // максимум частиц при удалении (всего на экране)
    particleMs: [420, 760],   // жизнь частицы, мс
    magnetPull: .28,          // сила притяжения кнопки к курсору (0..1)
    magnetMax: 9,             // максимальный сдвиг кнопки, px
    magnetReach: 60           // радиус притяжения за краем кнопки, px
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------------------- 1) заголовки по словам ---------------------------- */
  function split(el) {
    const text = el.textContent.replace(/\s+/g, ' ').trim(); if (!text) return;
    el._fxText = text;
    el.setAttribute('aria-label', text); el.classList.add('fx-split');
    el.innerHTML = text.split(' ').map((w, i) => '<span class="fx-w" aria-hidden="true"><span class="fx-wi" style="--i:' + i + '">' + esc(w) + '</span></span>').join(' ');
  }
  function headings() {
    const hs = Array.prototype.slice.call(document.querySelectorAll('main h1:not(.page-title):not(.kicker)'));
    hs.forEach(h => {
      split(h);
      // текст заголовка меняют извне (смена языка, расчёт на главной) — разбиваем заново и проигрываем появление
      if (window.MutationObserver) new MutationObserver(() => {
        const t = h.textContent.replace(/\s+/g, ' ').trim();
        if (t && t !== h._fxText) split(h);
      }).observe(h, { childList: true, characterData: true, subtree: true });
    });
  }

  /* ---------------------------- 2) эффекты ввода в текстовых полях ----------------------------
     Буквы рисует зеркальный слой поверх поля: у самого <input> текст прозрачный, каретка, выделение, вставка,
     автозаполнение и клавиатура остаются родными. Новая буква поднимается снизу с размытием и акцентным свечением,
     удалённая — взлетает, размывается и рассыпается на частицы (не больше CONFIG.particles на экране).
     DOM поля не переносится (никаких обёрток): зеркало — соседний элемент с position:absolute. */
  let pCanvas = null;
  function particles() {                                   // один общий канвас для частиц всех полей
    if (pCanvas) return pCanvas;
    const cv = document.createElement('canvas'); cv.className = 'fx-canvas'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    const ctx = cv.getContext('2d'); let W = 0, H = 0, parts = [], raf = 0, last = 0, color = '#b79cff';
    const size = () => { const d = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); window.addEventListener('resize', size);
    const rnd = (a, b) => a + Math.random() * (b - a);
    function frame(now) {
      const dt = Math.min(now - last, 50); last = now;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 8;
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i]; q.age += dt; const p = q.age / q.life; if (p >= 1) { parts.splice(i, 1); continue; }
        q.x += q.vx * dt / 1000; q.y += q.vy * dt / 1000; q.vy += 120 * dt / 1000; q.vx *= .985;
        ctx.globalAlpha = (1 - p) * .95; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - p * .5), 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      if (parts.length) raf = requestAnimationFrame(frame); else { raf = 0; ctx.clearRect(0, 0, W, H); }
    }
    pCanvas = {
      burst(r, n) {                                         // r — прямоугольник буквы на экране
        color = getComputedStyle(root).getPropertyValue('--accent').trim() || color;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        for (let k = 0; k < n && parts.length < CONFIG.particles; k++)
          parts.push({ x: cx + rnd(-r.width / 2, r.width / 2), y: cy + rnd(-r.height / 3, r.height / 3), vx: rnd(-60, 60), vy: rnd(-130, -30), r: rnd(1.1, 2.6), age: 0, life: rnd(CONFIG.particleMs[0], CONFIG.particleMs[1]) });
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      }
    };
    return pCanvas;
  }

  function typeFx(inp) {
    if (inp._fx || !inp.parentNode) return; inp._fx = true;
    const par = inp.parentNode;
    if (getComputedStyle(par).position === 'static') par.style.position = 'relative';
    const box = document.createElement('span'); box.className = 'fx-mirror'; box.setAttribute('aria-hidden', 'true');
    const line = document.createElement('span'); line.className = 'fx-line'; box.appendChild(line);
    inp.insertAdjacentElement('afterend', box);
    inp.classList.add('fx-typing');
    let prev = '', chars = [];                              // chars — span на каждую букву, в том же порядке, что value

    function place() {                                      // зеркало = область содержимого поля
      const cs = getComputedStyle(inp), bl = parseFloat(cs.borderLeftWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0,
            pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
      box.style.left = (inp.offsetLeft + bl + pl) + 'px'; box.style.top = (inp.offsetTop + bt) + 'px';
      box.style.width = Math.max(0, inp.clientWidth - pl - pr) + 'px'; box.style.height = inp.clientHeight + 'px';
      box.style.font = cs.font; box.style.letterSpacing = cs.letterSpacing; box.style.textTransform = cs.textTransform;
      box.style.display = inp.offsetParent === null ? 'none' : '';
    }
    const scroll = () => { line.style.transform = inp.scrollLeft ? 'translateX(' + (-inp.scrollLeft) + 'px)' : ''; };
    const mk = (ch, anim) => { const s = document.createElement('span'); s.className = anim ? 'fx-ch fx-in' : 'fx-ch'; s.textContent = ch; if (anim) s.addEventListener('animationend', () => s.classList.remove('fx-in'), { once: true }); return s; };
    function rebuild() {                                    // без анимации (программная установка, IME, рассинхрон)
      line.textContent = ''; chars = []; prev = inp.value;
      for (const ch of Array.from(prev)) { const s = mk(ch, false); chars.push(s); line.appendChild(s); }
      scroll();
    }
    function dissolve(s) {                                  // удалённая буква: остаётся «призраком» на своём месте и тает
      const r = s.getBoundingClientRect(), lr = line.getBoundingClientRect();
      s.classList.remove('fx-in'); s.classList.add('fx-out');
      s.style.left = (r.left - lr.left) + 'px';
      s.addEventListener('animationend', () => s.remove(), { once: true });
      setTimeout(() => s.remove(), 900);                    // страховка, если анимации нет
      return r;
    }
    function update(e) {
      place();
      const cur = inp.value;
      if (e && e.isComposing) { rebuild(); return; }        // IME: пока идёт композиция — просто зеркалим
      const a = Array.from(prev), b = Array.from(cur);
      if (a.length !== chars.length) { rebuild(); return; }
      const max = Math.min(a.length, b.length); let i = 0; while (i < max && a[i] === b[i]) i++;
      let j = 0; while (j < max - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
      const removed = chars.slice(i, a.length - j), added = b.slice(i, b.length - j);
      const big = added.length > 3;                          // вставка длинного текста: без побуквенной анимации, вспышка рамки
      // сначала «призраки» удалённых букв (позиции меряем до перестройки строки)
      const rects = removed.map(dissolve);
      const anchor = chars[a.length - j] || null;            // вставляем перед первой неизменной буквой хвоста
      const fresh = added.map((ch, k) => { const s = mk(ch, !big); if (!big) s.style.setProperty('--k', k); line.insertBefore(s, anchor); return s; });
      chars.splice(i, removed.length, ...fresh);
      prev = cur; scroll();
      if (big) { inp.classList.add('fx-flash'); setTimeout(() => inp.classList.remove('fx-flash'), 420); }
      if (rects.length) {
        const n = Math.min(rects.length, 6), per = Math.max(3, Math.ceil(CONFIG.particles / n)), P = particles();
        const bx = box.getBoundingClientRect();
        rects.slice(0, n).forEach(r => { if (r.right > bx.left && r.left < bx.right) P.burst(r, per); });
      }
    }
    place(); rebuild();
    inp.addEventListener('input', update);
    inp.addEventListener('compositionend', () => update());
    inp.addEventListener('scroll', scroll);
    ['keydown', 'keyup', 'select', 'click', 'focus', 'blur'].forEach(t => inp.addEventListener(t, () => requestAnimationFrame(scroll)));
    window.addEventListener('resize', () => { place(); scroll(); });
    if (window.ResizeObserver) new ResizeObserver(() => { place(); scroll(); }).observe(inp);
    // значение поля меняют программно (кнопка «Сбросить», ссылки с фильтром) — зеркалим без эффектов
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (desc && desc.set) Object.defineProperty(inp, 'value', { get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); if (desc.get.call(this) !== prev) rebuild(); }, configurable: true });
    // form.reset() не вызывает сеттер value
    if (inp.form) inp.form.addEventListener('reset', () => setTimeout(rebuild, 0));
  }
  const TYPE_SEL = '[data-fx~="type"], .chat-form input[type="text"]';

  /* ---------------------------- 3) магнитные кнопки ---------------------------- */
  function magnets() {
    const SEL = '.btn, .icon-btn, .fab';
    let list = [], lastQ = 0, raf = 0;
    const refresh = () => { list = Array.prototype.slice.call(document.querySelectorAll(SEL)).map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0 })); lastQ = performance.now(); };
    refresh();
    function loop() {
      let moving = false;
      for (let i = 0; i < list.length; i++) {
        const s = list[i]; s.x += (s.tx - s.x) * .2; s.y += (s.ty - s.y) * .2;
        if (Math.abs(s.tx - s.x) > .05 || Math.abs(s.ty - s.y) > .05) { moving = true; s.el.style.translate = s.x.toFixed(2) + 'px ' + s.y.toFixed(2) + 'px'; }
        else if (!s.tx && !s.ty && (s.x || s.y)) { s.x = s.y = 0; s.el.style.translate = ''; }     // сброс — только когда кнопка вернулась на место
      }
      raf = moving ? requestAnimationFrame(loop) : 0;
    }
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (performance.now() - lastQ > 1500) refresh();     // кнопки, появившиеся после загрузки
      let any = false;
      for (let i = 0; i < list.length; i++) {
        const s = list[i], r = s.el.getBoundingClientRect(); if (!r.width) { s.tx = s.ty = 0; continue; }
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), reach = Math.max(r.width, r.height) / 2 + CONFIG.magnetReach, d = Math.hypot(dx, dy);
        if (d < reach) { const f = CONFIG.magnetPull * (1 - d / reach * .35); s.tx = Math.max(-CONFIG.magnetMax, Math.min(CONFIG.magnetMax, dx * f)); s.ty = Math.max(-CONFIG.magnetMax, Math.min(CONFIG.magnetMax, dy * f)); any = true; }
        else if (s.tx || s.ty) { s.tx = s.ty = 0; any = true; }
      }
      if (any && !raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener('mouseleave', () => { list.forEach(s => { s.tx = s.ty = 0; }); if (!raf) raf = requestAnimationFrame(loop); });
  }

  /* ---------------------------- 4) мягкий курсор ---------------------------- */
  function cursor() {
    const c = document.createElement('div'); c.className = 'fx-cursor'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<i></i>'; document.body.appendChild(c);
    let x = -100, y = -100, tx = x, ty = y, raf = 0, shown = false;
    const loop = () => {
      x += (tx - x) * .22; y += (ty - y) * .22; c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      raf = (Math.abs(tx - x) > .1 || Math.abs(ty - y) > .1) ? requestAnimationFrame(loop) : 0;
    };
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY; if (!shown) { shown = true; x = tx; y = ty; c.classList.add('on'); }
      const t = e.target && e.target.closest ? e.target : null;
      c.classList.toggle('is-link', !!(t && t.closest('a[href], button, [role="button"], summary, label[for], select, .chip, .chip-f, .const-node')));
      c.classList.toggle('is-text', !!(t && t.closest('input[type="text"], input[type="email"], input[type="password"], textarea')));
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    root.addEventListener('mouseleave', () => c.classList.remove('on'));
    root.addEventListener('mouseenter', () => { if (shown) c.classList.add('on'); });
  }

  function init() {
    headings();
    Array.prototype.forEach.call(document.querySelectorAll(TYPE_SEL), typeFx);
    // поля, появившиеся позже (чат строится по требованию), включаются при первом фокусе
    document.addEventListener('focusin', e => { const t = e.target; if (t && t.matches && t.matches(TYPE_SEL)) typeFx(t); });
    if (fine) { magnets(); cursor(); root.classList.add('fx-fine'); }
    root.classList.add('fx-on');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();   // после main.js: заголовки уже заполнены
})();
