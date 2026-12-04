/* =====================================================================
   transitions.js — переход между страницами.
   1) Если браузер умеет CSS cross-document view transitions (Chrome/Safari по http/https) — всё делает CSS
      (@view-transition в css/world.css): новая страница «проявляется» диагональным срезом.
   2) Иначе (Firefox, file://) — запасной вариант на GSAP: два наклонных «лезвия» (акцент → фон) закрывают экран,
      камера мира «ныряет» вперёд, затем на новой странице лезвия уходят. Состояние камеры хранится в sessionStorage.
   Карточки предметов с data-world-target перед переходом ведут камеру к планете (в любом браузере).
   Без GSAP, при prefers-reduced-motion — обычные переходы по ссылкам.
   ===================================================================== */
(function () {
  'use strict';
  const root = document.documentElement, KEY = 'world.arrive';
  const reduced = window.Motion ? Motion.reduced : false;
  const nativeVT = location.protocol !== 'file:' && ('PageSwapEvent' in window);
  let busy = false, blade = null;

  function build() {
    blade = document.createElement('div'); blade.className = 'blade'; blade.setAttribute('aria-hidden', 'true');
    blade.innerHTML = '<i class="b1"></i><i class="b2"></i>';
    document.body.appendChild(blade);
  }
  const set = (el, a, b) => { el.style.setProperty('--a', a); el.style.setProperty('--b', b); };

  // Приход: если на прошлой странице закрыли экран лезвиями — открываем
  function arrive() {
    let came = false; try { came = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY); } catch (e) { came = false; }
    if (!blade) return root.classList.remove('is-arriving');
    const b1 = blade.querySelector('.b1'), b2 = blade.querySelector('.b2');
    if (!came || !window.gsap) { set(b1, -60, -30); set(b2, -60, -30); root.classList.remove('is-arriving'); return; }
    set(b1, -60, 150); set(b2, -60, 150);              // оба закрывают экран
    blade.classList.add('on'); root.classList.remove('is-arriving');
    const tl = gsap.timeline({ onComplete: () => blade.classList.remove('on') });
    tl.to(b2, { '--a': 160, duration: .65, ease: 'expo.inOut' }, .12)
      .to(b1, { '--a': 160, duration: .65, ease: 'expo.inOut' }, .22);
  }

  function leave(url, target) {
    if (busy) return; busy = true;
    const go = () => { try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* ок */ } if (window.World) World.save(); location.href = url; };
    const fly = (target && window.World && World.ready) ? (World.go ? World.go(target) : World.setFocus(target)) : Promise.resolve();
    if (nativeVT || !blade || !window.gsap) {            // CSS сам нарисует переход (или анимаций нет)
      Promise.race([fly, new Promise(r => setTimeout(r, 1300))]).then(() => { try { sessionStorage.removeItem(KEY); } catch (e) {} if (window.World) World.save(); location.href = url; });
      return;
    }
    const b1 = blade.querySelector('.b1'), b2 = blade.querySelector('.b2');
    set(b1, -60, -30); set(b2, -60, -30); blade.classList.add('on');
    if (window.World && World.ready) World.transitionOut();
    const delay = target ? .55 : 0;                       // у карточки предмета сначала полёт к планете
    gsap.timeline({ delay, onComplete: go })
      .to(b1, { '--b': 150, duration: .6, ease: 'expo.inOut' }, 0)
      .to(b2, { '--b': 150, duration: .6, ease: 'expo.inOut' }, .1);
    window.addEventListener('pagehide', () => { busy = false; }, { once: true });
  }

  function onClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (a.target && a.target !== '_self' || a.hasAttribute('download') || a.hasAttribute('data-no-transition')) return;
    if (a.protocol !== location.protocol || a.host !== location.host) return;
    if (a.pathname === location.pathname && a.search === location.search) return;     // якорь на этой же странице
    const target = a.getAttribute('data-world-target');
    if (nativeVT && !target) return;                                                  // обычная ссылка + CSS-переход
    e.preventDefault(); leave(a.href, target);
  }

  if (reduced) { root.classList.remove('is-arriving'); return; }
  build(); arrive();
  document.addEventListener('click', onClick);
  window.addEventListener('pageshow', e => { if (e.persisted) { busy = false; if (blade) blade.classList.remove('on'); root.classList.remove('is-arriving'); } });
})();
