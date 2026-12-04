/* =====================================================================
   story.js — «Методика» как путешествие: пока шаги появляются на экране, камера мира летит к нужному объекту.
   Шаги задаются атрибутом data-step в about.html:
     risk — планета с наибольшей долей риска, вокруг неё студенты (тёплые — в зоне риска)
     star — звезда (вся выборка = шкала оценок)
     wide — общий план системы
   Без 3D или при prefers-reduced-motion шаги — обычные карточки.
   ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  if (!window.World || !World.ready || World.mode !== 'story' || !window.ScrollTrigger) return;
  const steps = Array.prototype.slice.call(document.querySelectorAll('[data-step]')); if (!steps.length) return;
  const act = {
    wide() { World.setFocus(null); },
    risk() {
      const m = World.metrics().slice().sort((a, b) => b.risk - a.risk)[0];
      if (m) World.setFocus(m.subject);
    },
    star() { World.setFocus(null); World.flyTo({ pos: [0, 2.6, 9], look: [3, 0, 0] }, { duration: 1.5 }); }   // звезда слева, карточка справа
  };
  let current = null;
  const activate = el => {
    if (current === el) return; current = el;
    steps.forEach(s => s.classList.toggle('is-active', s === el));
    const f = act[el.getAttribute('data-step')]; if (f) f();
  };
  // Шаг активен, пока его карточка в средней части экрана; при прокрутке выше первого шага — снова общий план
  steps.forEach((el, i) => ScrollTrigger.create({
    trigger: el, start: 'top 62%', end: 'bottom 38%',
    onToggle: self => { if (self.isActive) activate(el); },
    onLeaveBack: i === 0 ? () => { current = null; steps.forEach(s => s.classList.remove('is-active')); act.wide(); } : undefined
  }));
});
