/* =====================================================================
   motion.js — общий «двигатель» движения: плавная прокрутка Lenis + синхронизация с GSAP ScrollTrigger.
   Подключается на каждой странице перед world.js. Если библиотек нет или включён prefers-reduced-motion —
   страница работает как обычно (родная прокрутка).
   Лишнее перехватывание колеса отключается атрибутом data-lenis-prevent (карточка студента, чат, всплывающие панели).
   ===================================================================== */
(function () {
  'use strict';
  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const Motion = window.Motion = { reduced, lenis: null, EASE: 'expo.out' };
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  // Появление блоков при прокрутке: элементы с data-reveal плавно выезжают (с шагом 60 мс внутри одной «волны»).
  // Без IntersectionObserver и при prefers-reduced-motion класс js-reveal не ставится — блоки видны сразу.
  if (!reduced && 'IntersectionObserver' in window) {
    const els = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (els.length) {
      document.documentElement.classList.add('js-reveal');
      const io = new IntersectionObserver(es => {
        let i = 0;
        es.forEach(e => { if (e.isIntersecting) { e.target.style.setProperty('--rd', Math.min(i++, 5)); e.target.classList.add('is-in'); io.unobserve(e.target); } });
      }, { threshold: .1, rootMargin: '0px 0px -5% 0px' });
      els.forEach(el => io.observe(el));
    }
  }
  if (reduced || !window.Lenis || !window.gsap) return;
  document.querySelectorAll('.student, .chat-log, .pop, textarea').forEach(el => el.setAttribute('data-lenis-prevent', ''));
  const lenis = Motion.lenis = new Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 1 });
  if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));       // один общий «тик» для GSAP и Lenis
  gsap.ticker.lagSmoothing(0);
})();
