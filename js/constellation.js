/* =====================================================================
   constellation.js — галерея: 8 сценариев превращаются в созвездие (js/world.js → World.constellation).
   Звезда — обычная ссылка <a> (клавиатура, скринридер), которая следует за проекцией звезды на экран.
   Наведение/фокус подсвечивает звезду и её линии. Клик (или Enter):
     • камера подлетает к звезде,
     • рядом появляется ПОЛНАЯ карточка сценария (копия карточки из списка ниже: картинка, описание, вопрос для ИИ,
       «Спросить ИИ», «Открыть в аналитике», «Как создано изображение» с промтом),
     • кнопка «Назад» (или Esc, или прокрутка вниз) закрывает карточку и отдаляет камеру обратно.
   Карточки сценариев внизу страницы остаются как были. Без 3D страница — просто эти карточки.
   Сценарии про риск (status=risk) — тёплые звёзды, остальные — акцентные.
   ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const stage = document.getElementById('constStage'); if (!stage || !window.World) return;
  if (!(World.ready && World.mode === 'constellation')) return;
  const cards = Array.prototype.slice.call(document.querySelectorAll('.scard')); if (!cards.length) return;
  const T = (k, v) => I18n.t(k, v);
  const items = cards.map(c => { const a = c.querySelector('.tlink'), href = a ? a.getAttribute('href') : 'analytics.html'; return { card: c, href, risk: /status=risk/.test(href), h2: c.querySelector('h2') }; });
  if (!World.constellation.set(items.map(i => ({ risk: i.risk })))) return;

  /* ---------- звёзды-ссылки поверх сцены ---------- */
  const field = document.createElement('div'); field.className = 'const-field'; field.setAttribute('role', 'group'); field.setAttribute('aria-label', T('gal.const.label'));
  const nodes = items.map((it, i) => {
    const a = document.createElement('a'); a.className = 'const-node' + (it.risk ? ' is-risk' : ''); a.href = it.href;
    a.innerHTML = '<span class="n" aria-hidden="true">' + (i + 1) + '</span><span class="lbl"></span>';
    field.appendChild(a); return a;
  });
  stage.appendChild(field);
  const title = i => (items[i].h2 ? items[i].h2.textContent : '');
  const lblW = [];
  const measure = () => nodes.forEach((a, i) => { lblW[i] = a.querySelector('.lbl').offsetWidth || 200; });
  const paintLabels = () => { field.setAttribute('aria-label', T('gal.const.label')); nodes.forEach((a, i) => { a.querySelector('.lbl').textContent = title(i); a.setAttribute('aria-label', title(i)); }); };

  /* ---------- карточка рядом со звездой ---------- */
  let openIdx = -1, cardEl = null, cardW = 380, cardH = 520, ro = null;
  const narrow = () => window.innerWidth < 760;

  function makeCard(i) {
    const clone = items[i].card.cloneNode(true);                  // та же карточка, что и в списке ниже — со всеми ссылками и «промтом»
    clone.removeAttribute('data-reveal'); clone.classList.remove('is-in'); clone.style.removeProperty('--rd');
    Array.prototype.forEach.call(clone.querySelectorAll('[id]'), el => el.removeAttribute('id'));
    const wrap = document.createElement('div'); wrap.className = 'const-card' + (items[i].risk ? ' is-risk' : '');
    wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', title(i)); wrap.tabIndex = -1; wrap.setAttribute('data-lenis-prevent', '');
    const back = document.createElement('button'); back.type = 'button'; back.className = 'btn ghost small const-back';
    back.innerHTML = '<span aria-hidden="true">←</span> <span>' + T('gal.back') + '</span>';
    back.addEventListener('click', () => close(true));
    wrap.appendChild(back); wrap.appendChild(clone);
    return wrap;
  }
  function mount(i) {
    if (ro) ro.disconnect(); if (cardEl && cardEl.parentNode) cardEl.parentNode.removeChild(cardEl);
    cardEl = makeCard(i); stage.appendChild(cardEl);
    const size = () => { cardW = cardEl.offsetWidth || cardW; cardH = cardEl.offsetHeight || cardH; };
    if (window.ResizeObserver) { ro = new ResizeObserver(size); ro.observe(cardEl); }
    size();
  }
  function open(i) {
    if (openIdx === i) return;
    openIdx = i; mount(i);
    nodes.forEach((n, j) => n.classList.toggle('is-open', j === i));
    stage.classList.add('is-focus');
    World.constellation.highlight(i);
    World.constellation.fly(i, { layout: narrow() ? 'sheet' : 'side' });
    requestAnimationFrame(() => { cardEl.classList.add('is-in'); cardEl.focus({ preventScroll: true }); });
  }
  function close(returnFocus) {
    if (openIdx < 0) return;
    const i = openIdx; openIdx = -1;
    const el = cardEl; cardEl = null; if (ro) { ro.disconnect(); ro = null; }
    if (el) { el.classList.remove('is-in'); setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 320); }
    nodes.forEach(n => n.classList.remove('is-open'));
    stage.classList.remove('is-focus');
    World.constellation.back();                                   // камера отдаляется
    if (returnFocus) nodes[i].focus({ preventScroll: true });
  }

  /* ---------- проекция звёзд на экран: кнопки-звёзды и карточка следуют за камерой ---------- */
  const left = [];
  World.constellation.onFrame((i, x, y) => {
    const a = nodes[i]; a.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    const flip = x + 40 + (lblW[i] || 200) > window.innerWidth - 8; if (left[i] !== flip) { left[i] = flip; a.classList.toggle('is-left', flip); }
    if (i === openIdx && cardEl) {
      if (narrow()) { cardEl.style.transform = ''; return; }
      let cx = x + 64; if (cx + cardW > window.innerWidth - 16) cx = Math.max(16, x - 64 - cardW);
      const cy = Math.min(Math.max(y - cardH / 2, 76), Math.max(76, window.innerHeight - cardH - 16));
      cardEl.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    }
  });

  /* ---------- события ---------- */
  const hi = i => World.constellation.highlight(i < 0 ? openIdx : i);   // пока карточка открыта, её звезда остаётся подсвеченной
  nodes.forEach((a, i) => {
    a.addEventListener('click', e => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); open(i); });
    a.addEventListener('mouseenter', () => hi(i)); a.addEventListener('focus', () => hi(i));
    a.addEventListener('mouseleave', () => hi(-1)); a.addEventListener('blur', () => hi(-1));
  });
  cards.forEach((c, i) => { c.addEventListener('mouseenter', () => hi(i)); c.addEventListener('mouseleave', () => hi(-1)); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && openIdx >= 0) close(true); });
  window.addEventListener('resize', () => { measure(); if (openIdx >= 0) World.constellation.fly(openIdx, { layout: narrow() ? 'sheet' : 'side' }); });

  paintLabels(); measure();
  I18n.onChange(() => {                                          // смена языка: подписи и открытая карточка перерисовываются
    paintLabels(); measure();
    if (openIdx >= 0) { mount(openIdx); cardEl.classList.add('is-in'); }
  });

  // Прокрутка к карточкам внизу: открытая карточка закрывается, созвездие уходит на второй план и не ловит клики
  if (window.ScrollTrigger) ScrollTrigger.create({
    trigger: stage, start: 'top top', end: 'bottom 20%',
    onUpdate: self => {
      const p = self.progress; World.setIntensity(1 - .72 * p);
      field.style.setProperty('--cp', p.toFixed(3)); field.classList.toggle('is-away', p > .55);
      if (p > .25 && openIdx >= 0) close(false);
    }
  });
});
