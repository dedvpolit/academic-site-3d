/* =====================================================================
   world.js — общий 3D-мир «вселенная знаний» для всех страниц (Three.js r128, обычный <script>).
   Звезда в центре = вся выборка студентов, планеты = предметы:
     размер планеты = средний балл, тёплые «трещины» и тёплая атмосфера = доля студентов в зоне риска.
   API:  World.init(mode)   mode: "hero" | "ambient" | "constellation" | "calm"  (по умолчанию из <body data-world>)
         World.flyTo(target)  target: название предмета | "star" | {pos:[x,y,z], look:[x,y,z]}  → Promise
         World.setFocus(subject|null)  — камера к планете + студенты вокруг неё точками (тёплые = в зоне риска)
         World.setIntensity(0..1)      — яркость слоя (через CSS opacity)
         World.highlight(subject|null) — подсветка планеты без полёта (наведение на карточки)
         World.refresh({rebuild})      — пересчитать размеры/риск после смены данных или порога
   Камера и фаза системы запоминаются в sessionStorage → при переходе между страницами движение не рвётся.
   Без WebGL, на слабых устройствах и при prefers-reduced-motion слой выключается: остаётся статичный фон
   и обычный список предметов (его рисует paintList). ?world=off в адресе — выключить принудительно (для проверки).
   Настройки внешнего вида — в блоке CONFIG ниже.
   ===================================================================== */
(function () {
  'use strict';
  const root = document.documentElement;
  const W = window.World = { ready: false, mode: null, tier: null };

  /* ---------------------------- CONFIG ---------------------------- */
  const CONFIG = {
    stateKey: 'world.state',
    starRadius: 1.7,
    orbit0: 6.5, orbitStep: 2.8,            // радиус первой орбиты и шаг между орбитами
    sizeMin: 0.55, sizeMax: 1.5,            // радиус планеты при балле ≤45 и ≥95
    hatch: 0.35,                            // штриховка «как в атласе» на тёмной стороне планет (0 — выключить)
    speed: 0.045,                           // скорость обращения планет (рад/с на единицу)
    modes: {                                // intensity — яркость слоя, scale — доля разрешения (меньше = мягче), fps — потолок
      hero:          { intensity: 1,    scale: 1,   fps: 60 },
      ambient:       { intensity: 0.25, scale: 0.6, fps: 30 },
      constellation: { intensity: 1,    scale: 1,   fps: 60 },
      calm:          { intensity: 0.9,  scale: 1,   fps: 60 },
      story:         { intensity: 0.7,  scale: 1,   fps: 60 }      // «Методика»: камера путешествует по шагам
    },
    tiers: {                                // уровни качества; стартовый выбирается по устройству, затем по замеру FPS
      high: { stars: 2600, dpr: 2,   oct: 5, shells: true,  nebula: true,  fps: 60 },
      mid:  { stars: 1500, dpr: 1.5, oct: 4, shells: true,  nebula: true,  fps: 60 },
      low:  { stars: 700,  dpr: 1,   oct: 2, shells: false, nebula: false, fps: 30 }
    },
    fpsMin: 40,
    fpsFloor: 15,                           // на уровне low ниже этого (дважды подряд) — статичная версия без 3D
    lostWait: 3000,                         // сколько ждать восстановления WebGL-контекста, мс
    // Планеты можно схватить и потянуть (мышь, перо, палец); после отпускания пружина возвращает их на орбиту
    drag: {
      stiffness: 46,                        // жёсткость пружины: больше — быстрее возврат
      damping: .3,                          // 0..1: меньше — больше колебаний («пружинистее»), 1 — без колебаний
      reach: .38,                           // насколько далеко можно оттянуть (доля расстояния до камеры); дальше — «резинка»
      follow: 22,                           // как плотно планета идёт за курсором
      grabScale: 1.1,                       // планета чуть «вспухает», пока её держат
      spin: .012,                           // докрутка планеты при горизонтальном движении
      tether: 0                             // нить от орбиты к оттянутой планете: 0 — выключена (по просьбе), >0 — яркость
    },                             // ниже этого значения (за первые секунды) переходим на уровень проще
    // Палитры планет: холодные нейтрали и оттенки акцента; тёплый цвет в планетах бывает ТОЛЬКО как риск
    planets: [
      { type: 0, c: ['#2a2160', '#6b5bd6', '#cbbfff'], ring: false },
      { type: 1, c: ['#3a3d8f', '#8ea0ff', '#e8ecff'], ring: true },
      { type: 0, c: ['#1d2142', '#4f5a96', '#b4bdf0'], ring: false },
      { type: 1, c: ['#4a3f8f', '#b79cff', '#f1edff'], ring: false },
      { type: 0, c: ['#141a4d', '#3945c9', '#9aa6ff'], ring: false },
      { type: 1, c: ['#1a2a9a', '#2b3fd8', '#93a3ff'], ring: true },
      { type: 0, c: ['#5a5890', '#9d99d6', '#ebe9ff'], ring: false }
    ],
    // Светлая тема: разноцветные планеты в палитре иллюстраций сценариев (терракота, горчица, сланцево-бирюзовый,
    // кирпичный, тёмно-синий, шалфей, песок). Ночная сторона сохраняет цвет и прорисована штриховкой, как гравюра.
    planetsLight: [
      ['#8f3a1c', '#d9703a', '#f6c79b'],   // терракота
      ['#8a5d08', '#d9a334', '#f7e0a3'],   // горчица (с кольцами)
      ['#1a2e3b', '#3d6373', '#a9c6cb'],   // сланцево-бирюзовый
      ['#7a2019', '#c4523f', '#f2b8a8'],   // кирпичный
      ['#1f3a6e', '#4f6fa8', '#c6d4ee'],   // тёмно-синий
      ['#2c5a35', '#5f9a68', '#d0e6c8'],   // шалфей (с кольцами)
      ['#6e5a40', '#b39b75', '#efe2c6']    // песок
    ]
  };

  /* ---------------------------- состояние ---------------------------- */
  let THREE_, renderer, scene, camera, canvas;
  let tier = null, cfg = null, modeName = 'ambient', modeCfg = CONFIG.modes.ambient;
  let raf = 0, last = 0, paused = false, intensity = 1, sysTime = 0, heroP = 0, heroPs = 0;
  let dark = true, started = false, perfAcc = 0, perfN = 0, perfT = 0, perfRounds = 0, perfDone = false, lowSlow = 0, forcedTier = false;
  const planets = [];           // { group, mesh, shell, ring, glow, r, a0, w, orb, tilt, spin, u }
  let metricsCache = [];
  let star, sky, stars, students, orbitLines = [], orbitMat, glowTex, starHalo, starHalo2;
  let follow = null, staticPose = null, hiIdx = -1, calmIdx = 5, focusSubject = null;
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  // Мини-планета (виджет у фильтров): состояние мини-сцены
  // Созвездия (галерея): узлы-звёзды сценариев, линии между ними
  let constGroup = null, constNodes = [], constEdges = [], constHi = -1, constCb = null, constBase = .6, constEdgeScale = 1;
  const mini = { on: false, visible: true, canvas: null, ctx: null, scene: null, cam: null, group: null, stars: null, stu: null, stuGeo: null, subject: undefined, ids: null, planetMesh: null };

  // Общие uniform-объекты (ссылки раздаются всем материалам → обновляются один раз за кадр)
  const U = {};
  // Переиспользуемые векторы (в цикле кадра новых объектов не создаём)
  let vA, vB, vC, vPos, vTgt, bFromP, bFromT, curTgt, curveP, curveT;
  const blend = { k: 1 }, dolly = { v: 0 };

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const T = (k, v) => (window.I18n ? I18n.t(k, v) : k);
  const isDark = () => root.getAttribute('data-theme') === 'dark';

  /* ---------------------------- шейдеры ---------------------------- */
  const GLSL_NOISE = [
    'float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }',
    'float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);',
    ' return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),',
    '            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }',
    'float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ if(float(i)>=uOct) break; s+=a*n3(p); p=p*2.02+11.3; a*=.5; } return s; }'
  ].join('\n');

  const VERT_OBJ = [
    'varying vec3 vObj; varying vec3 vN; varying vec3 vW;',
    'void main(){ vObj = normalize(position); vN = normalize(mat3(modelMatrix) * normal);',
    ' vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }'
  ].join('\n');

  const FRAG_PLANET = [
    'precision highp float;',
    'uniform float uTime, uSeed, uType, uRisk, uHatch, uOct, uHi, uPx, uNightMix;',
    'uniform vec3 uLight, uCol0, uCol1, uCol2, uHot, uNight, uAtmo;',
    'varying vec3 vObj; varying vec3 vN; varying vec3 vW;',
    GLSL_NOISE,
    'void main(){',
    ' vec3 p = vObj; vec3 N = normalize(vN); vec3 L = normalize(uLight - vW); vec3 V = normalize(cameraPosition - vW);',
    ' float s = uSeed; vec3 col; float height;',
    ' if (uType > .5) {                                   // газовый гигант: полосы + турбулентность',
    '   float lat = p.y;',
    '   float warp = fbm(vec3(p.x*2.2, lat*5.0, p.z*2.2) + s + uTime*0.012);',
    '   float band = sin((lat + warp*0.35)*11.0 + s*6.0)*.5+.5;',
    '   float fine = fbm(vec3(p.x*6., lat*26., p.z*6.) + s);',
    '   col = mix(uCol0, uCol1, smoothstep(.2,.8,band));',
    '   col = mix(col, uCol2, smoothstep(.55,.95, band*.6 + fine*.5)*.75);',
    '   height = band;',
    ' } else {                                            // каменистая планета: материки и детали',
    '   float h = fbm(p*2.4 + s*3.1); float det = fbm(p*9. + s);',
    '   col = mix(uCol0, uCol1, smoothstep(.38,.62,h));',
    '   col = mix(col, uCol2, smoothstep(.62,.8,h)*.8 + (det-.5)*.25);',
    '   height = h;',
    ' }',
    ' float ndl = dot(N,L);',
    ' float lit = smoothstep(-.10, .42, ndl);                // мягкий терминатор',
    ' float soft = smoothstep(-.35, .05, ndl);',
    ' vec3 night = mix(uNight*(.5+height*.5), col*(.78+height*.3), uNightMix);',   // светлая тема: ночная сторона сохраняет цвет планеты
    ' vec3 c = col*lit*1.1 + night*(1.-lit) + col*.04;',
    ' // риск: тёплые трещины, видны на тёмной стороне',
    ' float v1 = 1. - smoothstep(0., .045, abs(fbm(p*3.6 + s*1.7 + 4.) - .5));',
    ' float v2 = 1. - smoothstep(0., .03,  abs(fbm(p*7.  + s) - .5));',
    ' c += uHot * max(v1, v2*.6) * uRisk * (1. - lit*.75) * (1.4 + uHi*.8);',
    ' float fres = pow(1. - max(dot(N,V),0.), 3.);',
    ' c += uAtmo * fres * (.25 + .75*soft) * (.5 + uHi);',
    ' float hl = sin((gl_FragCoord.x - gl_FragCoord.y) * 1.25 / uPx);   // штриховка атласа на тёмной стороне',
    ' c *= 1. - smoothstep(.2,.9,hl) * (1.-lit) * uHatch * .55;',
    ' c *= 1. + uHi*.18;',
    ' gl_FragColor = vec4(c, 1.);',
    '}'
  ].join('\n');

  const FRAG_SHELL = [
    'precision highp float;',
    'uniform vec3 uLight, uAtmo, uHot; uniform float uRisk, uAlpha, uHi;',
    'varying vec3 vObj; varying vec3 vN; varying vec3 vW;',
    'void main(){ vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW); vec3 L = normalize(uLight - vW);',
    ' float f = pow(1. - abs(dot(N,V)), 2.6); float l = .25 + .75*smoothstep(-.4,.5,dot(N,L));',
    ' vec3 col = mix(uAtmo, uHot, uRisk*.7);                  // риск → тёплая атмосфера',
    ' gl_FragColor = vec4(col, f*l*uAlpha*(1.+uHi*.9)); }'
  ].join('\n');

  const FRAG_STAR = [
    'precision highp float;',
    'uniform float uTime, uOct; uniform vec3 uA, uB;',
    'varying vec3 vObj; varying vec3 vN; varying vec3 vW;',
    GLSL_NOISE,
    'void main(){ vec3 V = normalize(cameraPosition - vW); float g = fbm(vObj*3.2 + vec3(uTime*.05, 0., uTime*.03));',
    ' float f = pow(1. - max(dot(normalize(vN),V),0.), 2.2);',
    ' vec3 c = mix(uA, uB, smoothstep(.3,.8,g)) + uB*f*.6; gl_FragColor = vec4(c, 1.); }'
  ].join('\n');

  const VERT_RING = [
    'varying vec2 vP; varying vec3 vW; void main(){ vP = position.xy; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }'
  ].join('\n');
  const FRAG_RING = [
    'precision highp float; uniform float uSeed, uAlpha; uniform vec3 uC1, uC2; varying vec2 vP; varying vec3 vW;',
    'void main(){ float rr = length(vP); float t = clamp((rr-1.35)/.75, 0., 1.);',
    ' float a = smoothstep(0.,.1,t)*smoothstep(1.,.88,t);',
    ' float bands = .5+.5*sin(rr*70.+uSeed*9.); float gap = 1. - smoothstep(.0,.05,abs(t-.55));',
    ' a *= (.25 + .75*bands) * (1. - gap*.85);',
    ' gl_FragColor = vec4(mix(uC1,uC2,bands), a*uAlpha); }'
  ].join('\n');

  const VERT_STARS = [
    'attribute float aSize; attribute float aPhase; attribute float aTint; uniform float uTime, uPx, uScale; varying float vA; varying float vT;',
    'void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;',
    ' float tw = .65 + .35*sin(uTime*(.5+aPhase) + aPhase*40.); vA = tw; vT = aTint; gl_PointSize = aSize*uPx*uScale*(.8+.4*tw); }'
  ].join('\n');
  const FRAG_STARS = [
    'precision mediump float; uniform vec3 uCol, uWarm; uniform float uAlpha; varying float vA; varying float vT;',
    'void main(){ vec2 d = gl_PointCoord-.5; float r = length(d); if(r>.5) discard; float a = smoothstep(.5,.0,r);',
    ' gl_FragColor = vec4(mix(uCol,uWarm,vT*.35), a*a*vA*uAlpha); }'
  ].join('\n');

  const VERT_SKY = 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const FRAG_SKY = [
    'precision mediump float; uniform float uTime, uOct, uK; uniform vec3 uA, uB, uBase; varying vec3 vD;',
    GLSL_NOISE,
    'void main(){ float n = fbm(vD*2.3 + vec3(uTime*.004,0.,0.)); float m = fbm(vD*4.1 - 3.7);',
    ' float d = smoothstep(.38,.85,n) * uK;',
    ' float band = exp(-pow(vD.y*3.2 + .35*sin(vD.x*2.4), 2.)) * .35;',         // слабая «полоса Галактики»
    ' vec3 c = mix(uBase, mix(uA, uB, m), clamp(d + band*n, 0., 1.)); gl_FragColor = vec4(c, 1.); }'
  ].join('\n');

  const VERT_STUD = [
    'attribute float aRad; attribute float aSpeed; attribute float aPhase; attribute float aTilt; attribute float aRisk;',
    'uniform vec3 uCenter; uniform float uR, uTime, uOn, uPx; varying float vRisk;',
    'void main(){ float ang = aPhase + uTime*aSpeed; float rad = uR*aRad;',
    ' vec3 loc = vec3(cos(ang)*rad, sin(ang)*sin(aTilt)*rad*.55, sin(ang)*cos(aTilt)*rad);',
    ' gl_Position = projectionMatrix*viewMatrix*vec4(uCenter+loc,1.); vRisk = max(aRisk, 0.);',
    ' gl_PointSize = aRisk < -.5 ? 0. : (2.6 + aRisk*1.6)*uPx*uOn; }'      // aRisk = -1 → студент вне текущих фильтров, точка скрыта
  ].join('\n');
  const FRAG_STUD = [
    'precision highp float; uniform vec3 uColor, uHot; uniform float uOn; varying float vRisk;',
    'void main(){ vec2 d = gl_PointCoord-.5; float r = length(d); if(r>.5) discard;',
    ' gl_FragColor = vec4(mix(uColor,uHot,vRisk), smoothstep(.5,.1,r)*uOn); }'
  ].join('\n');

  /* ---------------------------- палитра по теме ---------------------------- */
  function palette() {
    return dark ? {
      clear: 0x020309, star: [.78, .80, 1.0], warm: [1., .93, .85], additive: true, night: [.008, .01, .04],
      atmo: [.58, .64, 1.0], hot: [1., .54, .40], halo: [.58, .64, 1.0], haloA: .7, orbit: 0x93a3ff, orbitA: .14,
      starA: [.35, .42, 1.0], starB: [.85, .88, 1.0], nebA: [.028, .018, .09], nebB: [.01, .026, .095], stud: [.72, .78, 1.0],
      nebK: 1, nightMix: 0, hatch: CONFIG.hatch, starScale: 1, starAlpha: 1, constCore: [.88, .92, 1], constLine: 0x93a3ff, lineK: 1
    } : {
      // цвета исходного проекта и иллюстраций: бумага, тёмно-синие чернила, тёплое «солнце», риск — красный
      clear: 0xf8f4e9, star: [.12, .23, .43], warm: [.85, .45, .12], additive: false, night: [.93, .88, .78],
      atmo: [.12, .23, .43], hot: [.71, .14, .09], halo: [.95, .60, .25], haloA: .35, orbit: 0x1f3a6e, orbitA: .3,
      starA: [.88, .42, .10], starB: [1.0, .82, .45], nebA: [.99, .86, .68], nebB: [.78, .87, .88], stud: [.12, .23, .43],
      nebK: .9, nightMix: .62, hatch: .55, starScale: 1.75, starAlpha: 1, constCore: [.12, .23, .43], constLine: 0x1f3a6e, lineK: 2.6
    };
  }

  function applyPalette() {
    dark = isDark();
    const P = palette();
    renderer.setClearColor(P.clear, 1);
    const blend = P.additive ? THREE_.AdditiveBlending : THREE_.NormalBlending;
    U.night.value.set(P.night[0], P.night[1], P.night[2]);
    U.atmo.value.set(P.atmo[0], P.atmo[1], P.atmo[2]);
    U.hot.value.set(P.hot[0], P.hot[1], P.hot[2]);
    U.starCol.value.set(P.star[0], P.star[1], P.star[2]);
    U.starWarm.value.set(P.warm[0], P.warm[1], P.warm[2]);
    U.starA.value.set(P.starA[0], P.starA[1], P.starA[2]);
    U.starB.value.set(P.starB[0], P.starB[1], P.starB[2]);
    U.nebA.value.set(P.nebA[0], P.nebA[1], P.nebA[2]);
    U.nebB.value.set(P.nebB[0], P.nebB[1], P.nebB[2]);
    U.studCol.value.set(P.stud[0], P.stud[1], P.stud[2]);
    U.hatch.value = P.hatch; U.nebK.value = P.nebK; U.nightMix.value = P.nightMix;
    const cc = new THREE_.Color(P.clear); U.base.value.set(cc.r, cc.g, cc.b);
    stars.material.uniforms.uScale.value = P.starScale; stars.material.uniforms.uAlpha.value = P.starAlpha;
    planets.forEach((p, i) => {                            // цвета планет: своя палитра для каждой темы
      const c = dark ? CONFIG.planets[i % CONFIG.planets.length].c : CONFIG.planetsLight[i % CONFIG.planetsLight.length];
      [p.u.uCol0, p.u.uCol1, p.u.uCol2].forEach((u, k) => { const x = new THREE_.Color(c[k]); u.value.set(x.r, x.g, x.b); });
      p.shell.material.uniforms.uAlpha.value = dark ? 1.15 : .45;   // светлая тема: тонкий ободок вместо серого кольца
    });
    [stars.material, starHalo.material, starHalo2.material].forEach(m => { m.blending = blend; m.needsUpdate = true; });
    planets.forEach(p => { p.shell.material.blending = blend; p.shell.material.needsUpdate = true; p.glow.material.blending = blend; p.glow.material.needsUpdate = true; });
    starHalo.material.color.setRGB(P.halo[0], P.halo[1], P.halo[2]); starHalo.material.opacity = P.haloA;
    starHalo2.material.color.setRGB(P.halo[0], P.halo[1], P.halo[2]); starHalo2.material.opacity = P.haloA * .35;
    orbitMat.color.setHex(P.orbit); orbitMat.opacity = P.orbitA;
    sky.visible = cfg.nebula;
    paintConst();
    if (ny.objs) nyBlend(ny.objs);
    if (ny.on && ny.painted && ny.phase !== 'stop') nyPaint();   // смена темы во время праздника: шары остаются шарами
  }

  /* ---------------------------- сцена ---------------------------- */
  let dotTex = null;
  function makeDotTexture() {                // плотный диск с мягким краем (звёзды созвездия на светлом фоне)
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,1)'); gr.addColorStop(.42, 'rgba(255,255,255,.35)'); gr.addColorStop(.6, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE_.CanvasTexture(c);
  }
  function makeGlowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.45)'); gr.addColorStop(.6, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE_.CanvasTexture(c);
  }

  function metrics() {
    if (!window.Data) return [];
    return Data.subjects.map(s => {
      let sum = 0, n = 0, risk = 0;
      Data.students.forEach(st => { const sc = Data.scores(st, { subject: s }); if (sc.length) { const a = Data.avg(sc); sum += a; n++; if (a < Data.RISK) risk++; } });
      return { subject: s, avg: n ? sum / n : 0, risk: n ? risk / n : 0, n };
    });
  }
  const sizeOf = avg => CONFIG.sizeMin + clamp((avg - 45) / 50, 0, 1) * (CONFIG.sizeMax - CONFIG.sizeMin);
  const hex3 = h => { const c = new THREE_.Color(h); return new THREE_.Vector3(c.r, c.g, c.b); };

  let sphereGeo, sphereLo, ringGeo;
  const sphereFor = () => (tier === 'low' ? sphereLo : sphereGeo);   // нижний уровень: вдвое меньше сегментов
  function buildPlanets() {
    planets.forEach(p => { scene.remove(p.group); p.mesh.material.dispose(); p.shell.material.dispose(); p.glow.material.dispose(); if (p.ring) p.ring.material.dispose(); });
    planets.length = 0;
    drag.p = null; drag.hover = -1; root.classList.remove('world-dragging', 'world-grab');
    orbitLines.forEach(l => scene.remove(l)); orbitLines.length = 0;
    metricsCache = metrics();
    metricsCache.forEach((m, i) => {
      const def = CONFIG.planets[i % CONFIG.planets.length];
      const orb = CONFIG.orbit0 + i * CONFIG.orbitStep, r = sizeOf(m.avg);
      const group = new THREE_.Group();
      const u = {
        uTime: U.time, uLight: U.light, uOct: U.oct, uHatch: U.hatch, uPx: U.px, uNight: U.night, uNightMix: U.nightMix, uAtmo: U.atmo, uHot: U.hot,
        uSeed: { value: i * 1.713 + 0.37 }, uType: { value: def.type }, uRisk: { value: m.risk }, uHi: { value: 0 },
        uCol0: { value: hex3(def.c[0]) }, uCol1: { value: hex3(def.c[1]) }, uCol2: { value: hex3(def.c[2]) }
      };
      const mesh = new THREE_.Mesh(sphereFor(), new THREE_.ShaderMaterial({ vertexShader: VERT_OBJ, fragmentShader: FRAG_PLANET, uniforms: u }));
      mesh.scale.setScalar(r);
      const shell = new THREE_.Mesh(sphereFor(), new THREE_.ShaderMaterial({
        vertexShader: VERT_OBJ, fragmentShader: FRAG_SHELL, transparent: true, depthWrite: false,
        uniforms: { uLight: U.light, uAtmo: U.atmo, uHot: U.hot, uRisk: u.uRisk, uHi: u.uHi, uAlpha: { value: 1.15 } } }));
      shell.scale.setScalar(r * 1.09);
      const glow = new THREE_.Sprite(new THREE_.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: .2 + m.risk * .5 }));
      glow.scale.setScalar(r * 4.2);
      group.add(mesh, shell, glow);
      let ring = null;
      if (def.ring) {
        ring = new THREE_.Mesh(ringGeo, new THREE_.ShaderMaterial({ vertexShader: VERT_RING, fragmentShader: FRAG_RING, transparent: true, depthWrite: false, side: THREE_.DoubleSide,
          uniforms: { uSeed: u.uSeed, uAlpha: { value: .75 }, uC1: u.uCol1, uC2: u.uCol2 } }));
        ring.scale.setScalar(r); ring.rotation.x = Math.PI / 2 + .35; ring.rotation.y = .2;
        group.add(ring);
      }
      const tilt = (i % 3 - 1) * .06;
      const line = new THREE_.LineLoop(orbitGeo, orbitMat); line.scale.set(orb, 1, orb); line.rotation.x = tilt;
      scene.add(line); orbitLines.push(line);
      scene.add(group);
      planets.push({ group, mesh, shell, ring, glow, r, a0: i * 2.4 + .6, w: CONFIG.speed * 6 / Math.sqrt(orb), orb, tilt, spin: .05 + (i % 4) * .02, u, subject: m.subject,
        base: new THREE_.Vector3(), off: new THREE_.Vector3(), vel: new THREE_.Vector3(), spinV: 0, gs: 1, gsV: 0 });
    });
    buildStudents();
    if (mini.on) rebuildMini(false);
    applyModeVisibility();
    if (started) applyPalette();
  }

  let orbitGeo;
  function makeStuMaterial() {
    return new THREE_.ShaderMaterial({ vertexShader: VERT_STUD, fragmentShader: FRAG_STUD, transparent: true, depthWrite: false,
      uniforms: { uCenter: { value: new THREE_.Vector3() }, uR: { value: 1 }, uTime: U.time, uOn: { value: 0 }, uPx: U.px, uColor: U.studCol, uHot: U.hot } });
  }
  function buildStudents() {
    if (students) { scene.remove(students); students.geometry.dispose(); }
    const n = Math.max(1, window.Data ? Data.students.length : 48);
    const g = new THREE_.BufferGeometry();
    const arr = k => new Float32Array(n * k);
    const aRad = arr(1), aSpeed = arr(1), aPhase = arr(1), aTilt = arr(1), aRisk = arr(1);
    for (let i = 0; i < n; i++) {
      const rnd = ((Math.sin(i * 91.7) * 43758.5453) % 1 + 1) % 1, rnd2 = ((Math.sin(i * 12.9 + 4.1) * 24634.6345) % 1 + 1) % 1;
      aRad[i] = 1.55 + rnd * 1.15; aSpeed[i] = (.35 + rnd2 * .5) / Math.sqrt(aRad[i]) * (i % 2 ? 1 : -1);
      aPhase[i] = rnd2 * 6.283; aTilt[i] = (rnd - .5) * 1.4;
    }
    g.setAttribute('position', new THREE_.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aRad', new THREE_.BufferAttribute(aRad, 1)); g.setAttribute('aSpeed', new THREE_.BufferAttribute(aSpeed, 1));
    g.setAttribute('aPhase', new THREE_.BufferAttribute(aPhase, 1)); g.setAttribute('aTilt', new THREE_.BufferAttribute(aTilt, 1));
    g.setAttribute('aRisk', new THREE_.BufferAttribute(aRisk, 1));
    students = new THREE_.Points(g, makeStuMaterial());
    students.frustumCulled = false; students.visible = false;
    scene.add(students);
  }

  function buildScene() {
    sphereGeo = new THREE_.SphereGeometry(1, 64, 48); sphereLo = new THREE_.SphereGeometry(1, 32, 24);
    ringGeo = new THREE_.RingGeometry(1.35, 2.1, 96, 1);
    const pts = []; for (let i = 0; i < 128; i++) { const a = i / 128 * Math.PI * 2; pts.push(new THREE_.Vector3(Math.cos(a), 0, Math.sin(a))); }
    orbitGeo = new THREE_.BufferGeometry().setFromPoints(pts);
    orbitMat = new THREE_.LineBasicMaterial({ transparent: true, depthWrite: false });
    glowTex = makeGlowTexture();

    // uniform-объекты, общие для всех материалов
    U.time = { value: 0 }; U.px = { value: 1 }; U.oct = { value: cfg.oct }; U.hatch = { value: CONFIG.hatch };
    U.light = { value: new THREE_.Vector3(0, 0, 0) };
    ['night', 'atmo', 'hot', 'starCol', 'starWarm', 'starA', 'starB', 'nebA', 'nebB', 'studCol'].forEach(k => { U[k] = { value: new THREE_.Vector3() }; });
    U.scale = { value: 1 }; U.base = { value: new THREE_.Vector3() }; U.nebK = { value: 1 }; U.nightMix = { value: 0 };

    // небо: туманность (только тёмная тема)
    sky = new THREE_.Mesh(new THREE_.SphereGeometry(600, 32, 16), new THREE_.ShaderMaterial({ vertexShader: VERT_SKY, fragmentShader: FRAG_SKY, side: THREE_.BackSide, depthWrite: false, depthTest: false,
      uniforms: { uTime: U.time, uOct: { value: 3 }, uA: U.nebA, uB: U.nebB, uBase: U.base, uK: U.nebK } }));
    sky.renderOrder = -10; scene.add(sky);

    // звёзды: один буфер, число видимых задаёт уровень качества (drawRange)
    const MAX = CONFIG.tiers.high.stars, pos = new Float32Array(MAX * 3), size = new Float32Array(MAX), ph = new Float32Array(MAX), tint = new Float32Array(MAX);
    for (let i = 0; i < MAX; i++) {
      const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, r = 140 + Math.random() * 360, s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(t) * s * r; pos[i * 3 + 1] = u * r; pos[i * 3 + 2] = Math.sin(t) * s * r;
      size[i] = 1 + Math.pow(Math.random(), 4) * 2.6; ph[i] = Math.random(); tint[i] = Math.random();
    }
    const sg = new THREE_.BufferGeometry();
    sg.setAttribute('position', new THREE_.BufferAttribute(pos, 3)); sg.setAttribute('aSize', new THREE_.BufferAttribute(size, 1));
    sg.setAttribute('aPhase', new THREE_.BufferAttribute(ph, 1)); sg.setAttribute('aTint', new THREE_.BufferAttribute(tint, 1));
    stars = new THREE_.Points(sg, new THREE_.ShaderMaterial({ vertexShader: VERT_STARS, fragmentShader: FRAG_STARS, transparent: true, depthWrite: false,
      uniforms: { uTime: U.time, uPx: U.px, uScale: { value: 1 }, uCol: U.starCol, uWarm: U.starWarm, uAlpha: { value: 1 } } }));
    stars.frustumCulled = false; scene.add(stars);

    // центральная звезда
    star = new THREE_.Mesh(sphereGeo, new THREE_.ShaderMaterial({ vertexShader: VERT_OBJ, fragmentShader: FRAG_STAR, uniforms: { uTime: U.time, uOct: U.oct, uA: U.starA, uB: U.starB } }));
    star.scale.setScalar(CONFIG.starRadius); scene.add(star);
    starHalo = new THREE_.Sprite(new THREE_.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false })); starHalo.scale.setScalar(11);
    starHalo2 = new THREE_.Sprite(new THREE_.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false })); starHalo2.scale.setScalar(34);
    scene.add(starHalo, starHalo2);

    buildPlanets();
  }

  /* ---------------------------- камера ---------------------------- */
  function initCurves() {
    const V = (x, y, z) => new THREE_.Vector3(x, y, z);
    // Хореография главной: общий план → к звезде → пролёт мимо планет → высокий обзорный план
    curveP = new THREE_.CatmullRomCurve3([V(4, 6, 34), V(3, 3.5, 22), V(1, 2, 13), V(-3, 3.5, 15), V(3, 15, 26)]);
    curveT = new THREE_.CatmullRomCurve3([V(-8, -1, 0), V(-6, 0, 0), V(-4.2, 0, 0), V(-7.5, 0, 2), V(-6, 0, 0)]);
  }

  // Желаемая поза камеры для текущего режима → vPos, vTgt (без выделения памяти)
  function desiredPose() {
    if (follow) {
      const p = follow.planet.base;                      // камера следит за орбитой, а не за оттянутой планетой
      vA.copy(p).normalize();                              // направление от звезды к планете
      if (follow.orbit) {                                  // «облёт»: камера медленно кружит вокруг планеты, пока та идёт по орбите
        const c = Math.cos(follow.ang), s = Math.sin(follow.ang), x = vA.x, z = vA.z;
        vA.x = x * c - z * s; vA.z = x * s + z * c;
      }
      const d = follow.planet.r * follow.dist;
      vPos.copy(p).addScaledVector(vA, -d); vPos.y += follow.planet.r * 1.1;
      vB.set(-vA.z, 0, vA.x); vPos.addScaledVector(vB, follow.planet.r * .9);   // чуть сбоку: видна дуга терминатора
      vTgt.copy(p);
      if (follow.frame) {                                  // клик по планете: на широком экране планета слева от карточки, на узком — над нижней панелью
        if (camera.aspect > 1) vTgt.addScaledVector(vB, follow.planet.r * 1.5); else vTgt.y -= follow.planet.r * 1.25;
      } else if (modeName === 'story' && camera.aspect > 1.2) vTgt.addScaledVector(vB, -follow.planet.r * 1.9);   // «Методика»: планета справа от текстовой карточки
      return;
    }
    if (staticPose) { vPos.copy(staticPose.pos); vTgt.copy(staticPose.look); return; }
    if (modeName === 'hero') {
      curveP.getPoint(clamp(heroPs, 0, 1), vPos); curveT.getPoint(clamp(heroPs, 0, 1), vTgt);
      vPos.x += mx * .7; vPos.y += my * .4;
      if (camera.aspect < .8) { vTgt.y -= 4.2; vTgt.x *= .35; }        // телефон: вселенная в верхней части экрана, текст внизу
      return;
    }
    if (modeName === 'constellation') {
      const dist = Math.max(24, 15.5 / (Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
      vPos.set(mx * 1.4, my * .9 + 1, dist); if (camera.aspect > 1.2) vTgt.set(-4.5, 0, 0); else vTgt.set(0, 10, 0);   // телефон: созвездие ниже текста
      return;
    }
    if (modeName === 'calm' && planets.length) {               // одна планета; на широком экране — справа внизу, форма слева
      const pl = planets[Math.min(calmIdx, planets.length - 1)], p = pl.base, wide = camera.aspect > 1.2;
      vA.copy(p).normalize(); vPos.copy(p).addScaledVector(vA, -pl.r * 7); vPos.y += pl.r * 1.1; vB.set(-vA.z, 0, vA.x); vPos.addScaledVector(vB, pl.r * 1.3);
      vPos.x += mx * .25; vPos.y += my * .18;
      vTgt.copy(p); if (wide) { vTgt.addScaledVector(vB, -pl.r * 2.3); vTgt.y += pl.r * 1.1; } else vTgt.y -= pl.r * 1.2; return;
    }
    // ambient / constellation (пока): медленный дрейф вокруг системы
    const a = sysTime * .05 + .6;
    vPos.set(Math.cos(a) * 36, 11 + Math.sin(sysTime * .03) * 2, Math.sin(a) * 36); vTgt.set(0, 0, 0);
    vPos.x += mx * .8; vPos.y += my * .5;
  }

  function startBlend(dur, ease) {
    bFromP.copy(camera.position); bFromT.copy(curTgt);
    blend.k = 0;
    if (window.gsap) gsap.to(blend, { k: 1, duration: dur == null ? 1.2 : dur, ease: ease || 'power3.inOut', overwrite: true });
    else blend.k = 1;
  }

  /* ---------------------------- публичный API ---------------------------- */
  function planetBy(subject) { return planets.find(p => p.subject === subject) || null; }

  W.flyTo = function (target, opts) {
    opts = opts || {}; const dur = opts.duration == null ? 1.1 : opts.duration;
    if (!W.ready) return Promise.resolve();
    follow = null; staticPose = null;
    if (typeof target === 'string' && target !== 'star') { const pl = planetBy(target); if (pl) follow = { planet: pl, dist: opts.dist || 4.4 }; }
    else if (target === 'star') staticPose = { pos: new THREE_.Vector3(0, 2.2, 7.5), look: new THREE_.Vector3(0, 0, 0) };
    else if (target && target.pos) staticPose = { pos: new THREE_.Vector3().fromArray(target.pos), look: new THREE_.Vector3().fromArray(target.look || [0, 0, 0]) };
    startBlend(dur, 'power3.inOut');
    return new Promise(res => { if (window.gsap) gsap.delayedCall(dur, res); else res(); });
  };
  // Клик по планете: камера подлетает к ней и кружит вокруг, пока планета идёт по орбите.
  // W.unfocus() возвращает ту позу камеры, что была до клика (главная — сцену прокрутки, «Методика» — свой шаг).
  let pfocus = null;
  W.focusPlanet = function (subject) {
    if (!W.ready) return false;
    const pl = planetBy(subject); if (!pl) return false;
    if (!pfocus) pfocus = { follow, staticPose };
    const same = follow && follow.planet === pl && follow.orbit;
    follow = { planet: pl, dist: 4.6, orbit: true, frame: true, ang: same ? follow.ang : 0 }; staticPose = null;
    root.classList.add('world-focus');
    if (!same) startBlend(1.5, 'power3.inOut');
    return true;
  };
  W.unfocus = function () {
    if (!pfocus) return;
    follow = pfocus.follow; staticPose = pfocus.staticPose; pfocus = null;
    root.classList.remove('world-focus');
    if (W.ready) startBlend(1.3, 'power3.inOut');
  };
  W.focused = () => !!pfocus;
  W.release = function () { if (!follow && !staticPose) return; follow = null; staticPose = null; startBlend(1.0); };

  W.setFocus = function (subject) {
    if (!W.ready) return Promise.resolve();
    if (!subject || subject === 'all') {
      focusSubject = null; if (window.gsap) gsap.to(students.material.uniforms.uOn, { value: 0, duration: .4, onComplete: () => { students.visible = false; } }); else students.visible = false;
      W.release(); return Promise.resolve();
    }
    const pl = planetBy(subject); if (!pl) return Promise.resolve();
    focusSubject = subject;
    const risk = students.geometry.attributes.aRisk, n = risk.count;
    for (let i = 0; i < n; i++) { const st = Data.students[i]; let v = 0; if (st) { const sc = Data.scores(st, { subject }); v = sc.length && Data.avg(sc) < Data.RISK ? 1 : 0; } risk.array[i] = v; }
    risk.needsUpdate = true;
    students.material.uniforms.uR.value = pl.r; students.visible = true;
    if (window.gsap) gsap.to(students.material.uniforms.uOn, { value: 1, duration: .8, delay: .5 }); else students.material.uniforms.uOn.value = 1;
    return W.flyTo(subject);
  };

  W.setIntensity = function (v) {
    intensity = clamp(v, 0, 1);
    if (canvas) canvas.style.opacity = intensity;
    updatePause();
  };
  W.highlight = function (subject) { hiIdx = subject ? planets.findIndex(p => p.subject === subject) : -1; };
  W.refresh = function (o) {
    if (!W.ready) return;
    if ((o && o.rebuild) || (window.Data && Data.subjects.length !== planets.length)) { buildPlanets(); paintList(); return; }
    metricsCache = metrics();
    metricsCache.forEach((m, i) => { const p = planets[i]; if (!p) return; p.u.uRisk.value = m.risk; p.r = sizeOf(m.avg); p.mesh.scale.setScalar(p.r); p.shell.scale.setScalar(p.r * 1.09); p.glow.scale.setScalar(p.r * 4.2); p.glow.material.opacity = .2 + m.risk * .5; });
    if (mini.on) rebuildMini(false);
    paintList();
  };
  W.metrics = () => metricsCache;
  W.setMode = function (m) {
    if (!CONFIG.modes[m]) m = 'ambient';
    if (m === modeName && started) return;
    modeName = m; modeCfg = CONFIG.modes[m]; W.mode = m; root.setAttribute('data-world-mode', m);
    follow = null; staticPose = null; pfocus = null; root.classList.remove('world-focus'); nyReset(); applyModeVisibility();
    if (started) startBlend(1.2);
    W.setIntensity(modeCfg.intensity); applySize(); applyTier();
  };
  // Для переходов между страницами: «нырок» камеры вперёд, пока играет «лезвие»
  W.transitionOut = function () {
    if (!W.ready || !window.gsap) return Promise.resolve();
    return new Promise(res => gsap.to(dolly, { v: .3, duration: .7, ease: 'power2.in', onComplete: res }));
  };
  W.save = function () {
    if (!W.ready) return;
    try { sessionStorage.setItem(CONFIG.stateKey, JSON.stringify({ p: camera.position.toArray(), t: curTgt.toArray(), sys: sysTime, ts: Date.now() })); } catch (e) { /* хранилище недоступно */ }
  };



  /* ---------------------------- режимы: видимость объектов, созвездия ---------------------------- */
  // constellation — только созвездие; calm — одна планета; остальные режимы — вся система
  function applyModeVisibility() {
    if (!star) return;
    const cons = modeName === 'constellation', calm = modeName === 'calm', ci = Math.min(calmIdx, planets.length - 1);
    star.visible = starHalo.visible = starHalo2.visible = !cons;
    orbitLines.forEach(l => { l.visible = !cons && !calm; });
    planets.forEach((p, i) => { p.group.visible = !cons && (!calm || i === ci); });
    if (constGroup) constGroup.visible = cons;
  }
  // Узлы расставлены вручную: получается «рисунок» созвездия, а не сетка. Линии — пары индексов.
  const CONST_POS = [[-13, 2.5, 0], [-8.5, -3, 2], [-4.5, 4.6, -1], [-.5, -1.4, 1.5], [4, 3.8, -.5], [8, -2.8, 1], [12, 2.2, -1.5], [1.5, -6.6, .5]];
  const CONST_EDGES = [[0, 1], [1, 2], [2, 4], [2, 3], [3, 4], [4, 5], [5, 6], [3, 7], [7, 5]];
  function buildConstellation(items) {
    if (constGroup) { scene.remove(constGroup); constNodes.forEach(n => { n.core.material.dispose(); n.halo.material.dispose(); }); constEdges.forEach(e => { e.line.geometry.dispose(); e.line.material.dispose(); }); }
    constNodes = []; constEdges = []; constGroup = new THREE_.Group(); scene.add(constGroup);
    items.forEach((it, i) => {
      const b = CONST_POS[i] || [Math.cos(i * 2.1) * 12, Math.sin(i * 1.7) * 6, 0], c = [b[0] * .82 + 1.5, b[1], b[2]];   // чуть сжато и вправо: слева остаётся место под заголовок
      const core = new THREE_.Sprite(new THREE_.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
      const halo = new THREE_.Sprite(new THREE_.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
      core.position.set(c[0], c[1], c[2]); halo.position.copy(core.position); constGroup.add(halo, core);
      constNodes.push({ core, halo, pos: core.position, hi: 0, risk: !!it.risk });
    });
    CONST_EDGES.forEach(e => {
      if (e[0] >= items.length || e[1] >= items.length) return;
      const g = new THREE_.BufferGeometry().setFromPoints([constNodes[e[0]].pos, constNodes[e[1]].pos]);
      const line = new THREE_.Line(g, new THREE_.LineBasicMaterial({ transparent: true, depthWrite: false, opacity: .3 }));
      constGroup.add(line); constEdges.push({ line, a: e[0], b: e[1], op: .3 });
    });
    paintConst(); applyModeVisibility();
  }
  function paintConst() {
    if (!constGroup) return;
    const P = palette(), bl = P.additive ? THREE_.AdditiveBlending : THREE_.NormalBlending;
    constBase = P.additive ? .6 : .45;
    constEdgeScale = P.lineK;
    if (!dotTex) dotTex = makeDotTexture();
    // светлая тема: звёзды разных «холодных» цветов из палитры карточек; тёплый (красный) — только риск
    const LIGHT_CONST = [[.12, .23, .43], [.24, .39, .45], [.23, .47, .27], [.31, .44, .66]];
    constNodes.forEach((n, i) => {
      const cc = n.risk ? P.hot : (dark ? P.constCore : LIGHT_CONST[i % LIGHT_CONST.length]), hc = n.risk ? P.hot : (dark ? P.halo : cc);
      n.core.material.map = dark ? glowTex : dotTex;       // светлая тема: чёткая точка вместо размытого свечения
      n.core.material.color.setRGB(cc[0], cc[1], cc[2]); n.halo.material.color.setRGB(hc[0], hc[1], hc[2]);
      n.core.material.blending = n.halo.material.blending = bl; n.core.material.needsUpdate = n.halo.material.needsUpdate = true;
    });
    constEdges.forEach(e => e.line.material.color.setHex(P.constLine));
  }
  function updateConst(dt, t) {
    if (!constGroup || !constGroup.visible) return;
    const k = Math.min(1, dt * 9);
    for (let i = 0; i < constNodes.length; i++) {
      const n = constNodes[i]; n.hi += ((i === constHi ? 1 : 0) - n.hi) * k;
      const tw = 1 + .07 * Math.sin(t * 1.3 + i * 1.7);
      n.core.scale.setScalar((1.1 + n.hi * 1) * tw); n.halo.scale.setScalar((3.8 + n.hi * 3) * tw);
      n.halo.material.opacity = constBase * (.5 + n.hi * .5);
    }
    for (let j = 0; j < constEdges.length; j++) {
      const e = constEdges[j], tg = constHi < 0 ? .3 : (e.a === constHi || e.b === constHi ? .95 : .14);
      e.op += (tg - e.op) * k; e.line.material.opacity = Math.min(1, e.op * constEdgeScale);
    }
  }
  function projectConst() {              // экранные координаты узлов → HTML-кнопки поверх сцены (доступность и клики)
    if (!constCb || !constGroup || !constGroup.visible) return;
    camera.updateMatrixWorld();
    for (let i = 0; i < constNodes.length; i++) {
      vC.copy(constNodes[i].pos).project(camera);
      constCb(i, (vC.x * .5 + .5) * window.innerWidth, (-vC.y * .5 + .5) * window.innerHeight, vC.z < 1);
    }
  }
  W.constellation = {
    set(items) { if (W.ready) buildConstellation(items); return W.ready; },
    highlight(i) { constHi = i == null ? -1 : i; },
    onFrame(fn) { constCb = fn; },
    // Камера подлетает к звезде. layout: 'side' — звезда слева, справа место под карточку; 'sheet' — звезда вверху (карточка снизу, телефон)
    fly(i, opts) {
      const n = constNodes[i]; if (!n) return Promise.resolve();
      opts = opts || {}; constHi = i;
      const d = 7, t = Math.tan(camera.fov * Math.PI / 360), hw = t * d * camera.aspect, hh = t * d;
      const dx = opts.layout === 'side' ? hw * .46 : 0, dy = opts.layout === 'sheet' ? hh * .42 : 0;
      return W.flyTo({ pos: [n.pos.x + dx, n.pos.y + .5 - dy, n.pos.z + d], look: [n.pos.x + dx, n.pos.y - dy, n.pos.z] }, { duration: 1.1 });
    },
    // Назад: камера плавно отдаляется к общему виду созвездия
    back() { constHi = -1; follow = null; staticPose = null; startBlend(1.3); }
  };
  // Единая точка для переходов: "star:3" — звезда созвездия, иначе — название предмета
  W.go = function (t) { return (typeof t === 'string' && t.indexOf('star:') === 0) ? W.constellation.fly(+t.slice(5)) : W.setFocus(t); };

  /* ---------------------------- мини-планета (виджет у фильтров) ----------------------------
     Один рендерер на всё: мини-сцена рисуется в углу общего канваса, затем кадр копируется (drawImage) в 2D-канвас виджета.
     Материалы планеты, атмосферы и колец — те же, что в большой сцене (шейдеры не компилируются повторно).
     W.mini.update({subject, ids}) — предмет и множество id студентов, прошедших текущие фильтры (null = все). */
  function rebuildMiniGeo() {
    const src = students.geometry, n = src.attributes.aRad.count;
    if (mini.stuGeo) mini.stuGeo.dispose();
    const g = new THREE_.BufferGeometry();
    ['position', 'aRad', 'aSpeed', 'aPhase', 'aTilt'].forEach(k => g.setAttribute(k, src.attributes[k]));
    g.setAttribute('aRisk', new THREE_.BufferAttribute(new Float32Array(n).fill(-1), 1));
    mini.stuGeo = g; mini.stu.geometry = g;
  }
  function fillMiniStudents() {
    if (!mini.subject || !mini.stuGeo) return;
    const attr = mini.stuGeo.attributes.aRisk, n = attr.count;
    for (let i = 0; i < n; i++) {
      const st = window.Data && Data.students[i]; if (!st) { attr.array[i] = -1; continue; }
      const sc = Data.scores(st, { subject: mini.subject }), inList = !mini.ids || mini.ids.has(st.id);
      attr.array[i] = !inList || !sc.length ? -1 : (Data.avg(sc) < Data.RISK ? 1 : 0);
    }
    attr.needsUpdate = true;
  }
  function rebuildMini(pop) {
    if (!mini.on) return;
    const g = mini.group; while (g.children.length) g.remove(g.children[0]);
    mini.planetMesh = null; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1);
    rebuildMiniGeo();
    const pl = mini.subject ? planetBy(mini.subject) : null, uOn = mini.stu.material.uniforms.uOn;
    if (!pl) {                                            // «все предметы»: звезда и вся система в миниатюре
      const s = new THREE_.Mesh(sphereGeo, star.material); s.scale.setScalar(1.25); g.add(s);
      const h = new THREE_.Sprite(starHalo.material); h.scale.setScalar(8); g.add(h);
      planets.forEach((p, i) => { const m = new THREE_.Mesh(sphereGeo, p.mesh.material); m.scale.setScalar(p.r * .4);
        m.position.set(Math.cos(p.a0) * (2.7 + i * .72), 0, Math.sin(p.a0) * (2.7 + i * .72)); g.add(m); });
      mini.cam.position.set(0, 8, 19.5); mini.cam.lookAt(0, -.3, 0);
      mini.stu.visible = false; uOn.value = 0;
    } else {                                              // выбран предмет: его планета, свет — от звезды в начале координат
      const P = new THREE_.Vector3(7, 0, 0); g.position.copy(P);
      const m = new THREE_.Mesh(sphereGeo, pl.mesh.material); m.scale.setScalar(pl.r); g.add(m); mini.planetMesh = m;
      const sh = new THREE_.Mesh(sphereGeo, pl.shell.material); sh.scale.setScalar(pl.r * 1.09); sh.visible = cfg.shells; g.add(sh);
      if (pl.ring) { const rg = new THREE_.Mesh(ringGeo, pl.ring.material); rg.scale.setScalar(pl.r); rg.rotation.copy(pl.ring.rotation); g.add(rg); }
      const d = pl.r * 7.2; // камера чуть сбоку от линии «звезда—планета»: виден мягкий терминатор
      mini.cam.position.set(P.x - .52 * d, .2 * d, .83 * d); mini.cam.lookAt(P);
      mini.stu.material.uniforms.uCenter.value.copy(P); mini.stu.material.uniforms.uR.value = pl.r;
      fillMiniStudents(); mini.stu.visible = true;
      if (window.gsap) gsap.to(uOn, { value: 1, duration: .8, delay: .25, overwrite: true }); else uOn.value = 1;
    }
    if (pop !== false && window.gsap) gsap.fromTo(g.scale, { x: .82, y: .82, z: .82 }, { x: 1, y: 1, z: 1, duration: .7, ease: 'back.out(1.7)' });
  }
  function renderMini(dt) {
    if (!mini.canvas.width) return;
    const pr = renderer.getPixelRatio(), vp = Math.max(64, Math.min(Math.floor(mini.canvas.width / pr), window.innerWidth, window.innerHeight));
    const dpx = Math.floor(vp * pr);
    if (mini.planetMesh) mini.planetMesh.rotation.y += dt * .35; else mini.group.rotation.y += dt * .22;
    mini.stars.position.copy(mini.cam.position).multiplyScalar(.85);
    renderer.setScissorTest(true); renderer.setViewport(0, 0, vp, vp); renderer.setScissor(0, 0, vp, vp);
    renderer.clear(); renderer.render(mini.scene, mini.cam);
    mini.ctx.drawImage(renderer.domElement, 0, renderer.domElement.height - dpx, dpx, dpx, 0, 0, mini.canvas.width, mini.canvas.height);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
  }
  W.mini = {
    attach(canvas) {
      if (!W.ready || !canvas.getContext) return false;
      const ctx = canvas.getContext('2d'); if (!ctx) return false;
      mini.canvas = canvas; mini.ctx = ctx;
      mini.scene = new THREE_.Scene(); mini.cam = new THREE_.PerspectiveCamera(32, 1, .1, 300);
      mini.group = new THREE_.Group(); mini.scene.add(mini.group);
      mini.stars = new THREE_.Points(stars.geometry, stars.material); mini.stars.frustumCulled = false; mini.scene.add(mini.stars);
      mini.stu = new THREE_.Points(new THREE_.BufferGeometry(), makeStuMaterial()); mini.stu.frustumCulled = false; mini.scene.add(mini.stu);
      mini.subject = undefined; mini.on = true; rebuildMiniGeo();
      return true;
    },
    update(o) {
      if (!mini.on) return; o = o || {};
      const s = !o.subject || o.subject === 'all' ? null : o.subject, changed = s !== mini.subject;
      mini.subject = s; mini.ids = o.ids || null;
      if (changed) rebuildMini(true); else fillMiniStudents();
    },
    setVisible(v) { mini.visible = !!v; },
    detach() { mini.on = false; }
  };

  /* ---------------------------- перетаскивание планет ----------------------------
     Планету можно схватить там, где под указателем «пустое» место страницы (нет текста, ссылок, полей, стеклянных
     панелей). Пока её держат — она идёт за указателем (дальше CONFIG.drag.reach — с «резинкой»); после отпускания
     затухающая пружина возвращает её в своё место на орбите, сохраняя скорость броска. Короткий клик без сдвига —
     событие world:planet (карточка случайного предмета, js/planetcard.js).
     Чисто декоративно: никаких данных через перетаскивание не показывается, поэтому отдельной клавиатурной версии нет. */
  const drag = { p: null, id: null, x: 0, y: 0, lx: 0, hover: -1, hx: 0, hy: 0, hEl: null, need: false, touch: false };
  let passCache = new WeakMap(), tether = null, tetherMat = null;
  const BLOCK = 'a, button, input, select, textarea, label, summary, option, video, audio, iframe, img, svg, canvas:not(.world-canvas), table, ' +
    '[role="button"], [role="tab"], [role="link"], [role="slider"], [role="dialog"], [role="log"], [contenteditable], [tabindex]:not([tabindex="-1"]), .const-node';
  function passes(el) {                    // под указателем фон страницы, а не интерфейс?
    if (!el || el === root || el === document.body || el === canvas) return true;
    if (el.nodeType !== 1) return false;
    if (passCache.has(el)) return passCache.get(el);
    let ok = !el.closest(BLOCK);
    if (ok) for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.textContent.trim()) { ok = false; break; }   // свой текст — оставляем выделение текста
    for (let e = el; ok && e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e), bf = cs.backdropFilter || cs.webkitBackdropFilter;
      if ((bf && bf !== 'none') || cs.backgroundImage !== 'none') ok = false;
      else { const m = /rgba?\(([^)]*)\)/.exec(cs.backgroundColor), a = m ? m[1].split(/[\s,/]+/).filter(Boolean)[3] : '0'; if (m && (a === undefined || parseFloat(a) > .15)) ok = false; }
    }
    passCache.set(el, ok); return ok;
  }
  function rayAt(x, y) {
    camera.updateMatrixWorld();
    drag.rd.set(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1, .5).unproject(camera).sub(camera.position).normalize();
  }
  function pick(x, y) {                    // ближайшая планета под точкой экрана (луч — сфера, без выделения памяти)
    if (!W.ready || !started || intensity < .12 || modeName === 'constellation') return null;
    rayAt(x, y); let best = null, bt = Infinity;
    for (let i = 0; i < planets.length; i++) {
      const p = planets[i]; if (!p.group.visible) continue;
      drag.v1.copy(p.group.position).sub(camera.position);
      const tc = drag.v1.dot(drag.rd); if (tc <= 0) continue;
      const d2 = drag.v1.lengthSq() - tc * tc, R = p.r * p.gs * 1.15; if (d2 > R * R) continue;
      const th = tc - Math.sqrt(R * R - d2); if (th < bt) { bt = th; best = p; }
    }
    if (best) drag.t = bt;
    return best;
  }
  function dragStart(e) {
    if (drag.p || ny.on || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!passes(e.target)) return;
    const p = pick(e.clientX, e.clientY), pt = p ? drag.t : Infinity;
    const st = sunHit(e.clientX, e.clientY);
    if (st < pt) {                                                                          // солнце ближе планет: это не перетаскивание, а «нажатие на солнце»
      ny.sunDown = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      if (e.pointerType === 'mouse') e.preventDefault();
      return;
    }
    if (!p) return;
    drag.p = p; drag.id = e.pointerId; drag.x = drag.lx = e.clientX; drag.y = e.clientY; drag.touch = e.pointerType === 'touch';
    drag.sx = e.clientX; drag.sy = e.clientY; drag.st = performance.now();
    drag.gr.copy(camera.position).addScaledVector(drag.rd, drag.t).sub(p.group.position);   // точка захвата относительно центра планеты
    drag.des.copy(p.off); p.vel.set(0, 0, 0);
    root.classList.add('world-dragging');
    if (!drag.touch) e.preventDefault();                                                    // без выделения текста и смены фокуса
  }
  function dragEnd(e) {
    if (!drag.p || (e && e.pointerId != null && e.pointerId !== drag.id)) return;
    const v = drag.p.vel, L = v.length(), M = 40; if (L > M) v.multiplyScalar(M / L);      // бросок, но без «улёта»
    const clicked = e && e.type === 'pointerup' && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6 && performance.now() - drag.st < 450;
    const subj = drag.p.subject;
    drag.p = null; drag.id = null; root.classList.remove('world-dragging');
    // короткое нажатие без сдвига — «клик по планете»: карточку показывает js/planetcard.js
    if (clicked) try { window.dispatchEvent(new CustomEvent('world:planet', { detail: { x: e.clientX, y: e.clientY, subject: subj } })); } catch (er) { /* старый браузер */ }
  }
  function dragFrame() {                    // каждый кадр: куда тянуть планету / что под мышью
    const p = drag.p;
    if (p) {
      rayAt(drag.x, drag.y);
      drag.v1.copy(p.group.position).add(drag.gr);                                          // плоскость захвата смотрит на камеру
      drag.n.copy(drag.v1).sub(camera.position).normalize();
      const den = drag.n.dot(drag.rd);
      if (den > 1e-4) {
        const t = drag.v2.copy(drag.v1).sub(camera.position).dot(drag.n) / den;
        drag.des.copy(camera.position).addScaledVector(drag.rd, t).sub(drag.gr).sub(p.base);
        const L = drag.des.length(), R = CONFIG.drag.reach * camera.position.distanceTo(p.base);
        if (L > 1e-6) drag.des.multiplyScalar(R * (1 - Math.exp(-L / R)) / L);           // «резинка»
      }
      return;
    }
    if (!drag.need) return; drag.need = false;
    const ok = passes(drag.hEl) && !ny.on;
    let h = ok ? pick(drag.hx, drag.hy) : null; const ht = h ? drag.t : Infinity;
    const sh = ok && sunHit(drag.hx, drag.hy) < ht; if (sh) h = null;
    drag.hover = h ? planets.indexOf(h) : -1;
    root.classList.toggle('world-grab', !!h);
    root.classList.toggle('world-sun', sh); ny.sunHover = sh;
  }
  function dragStep(p, dt) {                // пружина: держат — следует за указателем, отпустили — затухающие колебания к орбите
    const D = CONFIG.drag;
    if (p === drag.p) {
      drag.v1.copy(p.off); p.off.lerp(drag.des, 1 - Math.exp(-dt * D.follow));
      if (dt > 0) { drag.v2.copy(p.off).sub(drag.v1).divideScalar(dt); p.vel.lerp(drag.v2, .35); }
    } else if (p.off.lengthSq() > 1e-7 || p.vel.lengthSq() > 1e-6) {
      const k = D.stiffness, c = 2 * D.damping * Math.sqrt(k);
      for (let t = dt; t > 0; t -= 1 / 120) {
        const h = Math.min(t, 1 / 120);
        p.vel.x += (-k * p.off.x - c * p.vel.x) * h; p.vel.y += (-k * p.off.y - c * p.vel.y) * h; p.vel.z += (-k * p.off.z - c * p.vel.z) * h;
        p.off.addScaledVector(p.vel, h);
      }
      if (p.off.lengthSq() < 1e-7 && p.vel.lengthSq() < 1e-6) { p.off.set(0, 0, 0); p.vel.set(0, 0, 0); }
    }
    const gt = p === drag.p ? D.grabScale : 1;
    if (Math.abs(gt - p.gs) > 1e-4 || Math.abs(p.gsV) > 1e-4) {
      for (let t = dt; t > 0; t -= 1 / 120) { const h = Math.min(t, 1 / 120); p.gsV += ((gt - p.gs) * 260 - 9 * p.gsV) * h; p.gs += p.gsV * h; }
      p.group.scale.setScalar(p.gs);
    }
    p.spinV *= Math.exp(-dt * 1.4);
  }
  function updateTether() {                 // тонкая нить от места на орбите к оттянутой планете
    if (!CONFIG.drag.tether) return;
    let best = null, bl = .04;
    for (let i = 0; i < planets.length; i++) { const p = planets[i], l = p.off.length(); if (l > bl && p.group.visible) { bl = l; best = p; } }
    if (!tether) {
      if (!best) return;
      tetherMat = new THREE_.LineBasicMaterial({ transparent: true, depthWrite: false });
      const g = new THREE_.BufferGeometry(); g.setAttribute('position', new THREE_.BufferAttribute(new Float32Array(6), 3));
      tether = new THREE_.Line(g, tetherMat); tether.frustumCulled = false; scene.add(tether);
    }
    tether.visible = !!best; if (!best) return;
    const a = tether.geometry.attributes.position.array;
    a[0] = best.base.x; a[1] = best.base.y; a[2] = best.base.z; a[3] = best.group.position.x; a[4] = best.group.position.y; a[5] = best.group.position.z;
    tether.geometry.attributes.position.needsUpdate = true;
    tetherMat.color.copy(orbitMat.color); tetherMat.opacity = CONFIG.drag.tether * Math.min(1, bl / 2.5);
  }
  function dragInit() {
    drag.rd = new THREE_.Vector3(); drag.v1 = new THREE_.Vector3(); drag.v2 = new THREE_.Vector3();
    drag.gr = new THREE_.Vector3(); drag.n = new THREE_.Vector3(); drag.des = new THREE_.Vector3();
    window.addEventListener('pointerdown', dragStart);
    window.addEventListener('pointermove', e => {
      if (drag.p) { if (e.pointerId !== drag.id) return; drag.p.spinV += (e.clientX - drag.lx) * CONFIG.drag.spin; drag.lx = drag.x = e.clientX; drag.y = e.clientY; return; }
      if (e.pointerType === 'mouse') { drag.hx = e.clientX; drag.hy = e.clientY; drag.hEl = e.target; drag.need = true; }
    }, { passive: true });
    window.addEventListener('pointerup', dragEnd); window.addEventListener('pointercancel', dragEnd);
    window.addEventListener('pointerup', sunUp); window.addEventListener('pointercancel', () => { ny.sunDown = null; });
    window.addEventListener('blur', () => dragEnd());
    // палец на планете: не даём странице прокручиваться, пока планету тянут
    window.addEventListener('touchstart', e => { if (drag.p && drag.touch && e.cancelable) e.preventDefault(); }, { passive: false });
    window.addEventListener('touchmove', e => { if (drag.p && drag.touch && e.cancelable) e.preventDefault(); }, { passive: false });
    // прокрутка колесом меняет то, что под мышью
    window.addEventListener('scroll', () => { if (drag.hEl) drag.need = true; }, { passive: true });
    window.addEventListener('theme:changed', () => { passCache = new WeakMap(); });
  }
  /* ===================== Пасхалка: клик по солнцу на главной — «Год за 10 секунд» =====================
     Отсчёт 3-2-1 (орбиты ускоряются) → вспышка и ударная волна → планеты строят ёлку, солнце — звезда на верхушке,
     планеты — ёлочные шары с гирляндой → цифры года из звёзд, салют, снег. W.newYear.stop() — всё возвращается на места.
     Интерфейс (цифры отсчёта, карточка, звук) — js/newyear.js; сюда приходят только команды start/stop. */
  const NY = {
    count: 3,                                // секунд отсчёта
    spdMax: 26,                              // во сколько раз быстрее идут орбиты к концу отсчёта
    treeIn: 1.8,                             // за сколько секунд планеты собираются в ёлку
    sunTop: 8.6,                             // высота звезды-верхушки
    rows: [[5.2, [0]], [1.2, [-3.4, 3.4]], [-3.2, [-6.6, -2.2, 2.2, 6.6]]],   // ряды шаров: высота и смещения по ширине
    ornaments: [['#5a0b10', '#d62839', '#ffb3b8'], ['#6b4a00', '#f2b705', '#fff1b8'], ['#0b3d1e', '#1fa34a', '#c8f5d2'],
                ['#3a4250', '#b8c2d6', '#ffffff'], ['#0a2a6b', '#2f6fe0', '#cfe0ff'], ['#4a0f5c', '#b03ad6', '#f0c8ff'], ['#6b2a00', '#f2701b', '#ffd9b8']],
    fw: ['#ff4d4d', '#ffd23f', '#3ddc84', '#4da3ff', '#ff7ad9', '#ffffff', '#ff9f1c'],
    fwLight: ['#d62839', '#e0a100', '#1f9d55', '#2f6fe0', '#c2368f', '#f2701b', '#6a4ce2']
  };
  const ny = { on: false, phase: 'off', t: 0, k: 0, spd: 0, sunS: 1, flash: 0, stopT: 0, saved: null, ang: 0, cb: null,
               objs: null, fwNext: 0, sunDown: null, sunHover: false, sunHov: 0 };
  const nySun = { x: 0, y: 0, z: 0 };

  function nyTreePos(i, out) {               // место i-го шара на ёлке (с медленным вращением ёлки вокруг оси)
    let n = i, y = 0, x = 0, z = 0;
    for (const [ry, xs] of NY.rows) { if (n < xs.length) { y = ry; x = xs[n]; z = (n % 2 ? 1 : -1) * 1.2; break; } n -= xs.length; }
    if (i >= 7) { y = -6 - (i - 7) * 2; x = ((i % 4) - 1.5) * 4; }
    const c = Math.cos(ny.ang), s = Math.sin(ny.ang);
    out.set(x * c - z * s, y + Math.sin(ny.t * 1.6 + i) * .12, x * s + z * c);
    return out;
  }

  function nyHex(h) { const c = new THREE_.Color(h); return [c.r, c.g, c.b]; }
  // Точки праздника (гирлянда, салют, снег, цифры): свой цвет и прозрачность у каждой точки, размер — в единицах сцены
  const VERT_NY = ['attribute vec3 color; attribute float aA; uniform float uSize, uVH; varying vec3 vC; varying float vA;',
    'void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; vC = color; vA = aA;',
    ' gl_PointSize = aA <= 0. ? 0. : uSize*projectionMatrix[1][1]*uVH*.5/max(.1,-mv.z); }'].join('\n');
  const FRAG_NY = ['precision mediump float; uniform float uOp, uSoft; varying vec3 vC; varying float vA;',
    'void main(){ float r = length(gl_PointCoord-.5); if(r>.5) discard; float a = mix(smoothstep(.5,.32,r), smoothstep(.5,0.,r), uSoft);',
    ' gl_FragColor = vec4(vC, a*vA*uOp); }'].join('\n');
  const nyVH = { value: 800 };
  function nyPoints(N, size, soft) {
    const g = new THREE_.BufferGeometry();
    g.setAttribute('position', new THREE_.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('color', new THREE_.BufferAttribute(new Float32Array(N * 3).fill(1), 3));
    g.setAttribute('aA', new THREE_.BufferAttribute(new Float32Array(N), 1));
    const m = new THREE_.ShaderMaterial({ vertexShader: VERT_NY, fragmentShader: FRAG_NY, transparent: true, depthWrite: false,
      uniforms: { uSize: { value: size }, uVH: nyVH, uOp: { value: 1 }, uSoft: { value: soft } } });
    const pts = new THREE_.Points(g, m); pts.frustumCulled = false; return pts;
  }
  function nyBlend(o) {                      // тёмная тема — свечение (сложение цветов), светлая — обычные краски
    const b = dark ? THREE_.AdditiveBlending : THREE_.NormalBlending;
    [o.garland, o.fw, o.snow, o.digits].forEach(m => { if (m) { m.material.blending = b; m.material.uniforms.uSoft.value = dark ? 1 : (m === o.snow ? .6 : .25); m.material.needsUpdate = true; } });
  }

  function nyBuild() {                       // объекты сцены создаются при первом запуске
    if (ny.objs) return ny.objs;
    const o = {};
    // гирлянда: огоньки по спирали вокруг конуса ёлки
    const GN = 240; o.gN = GN; o.gBase = new Float32Array(GN * 3);
    for (let i = 0; i < GN; i++) {
      const k = i / (GN - 1), y = NY.sunTop - 1.6 - k * 13.6, r = .6 + k * 8.2, a = k * Math.PI * 2 * 5.5;
      o.gBase[i * 3] = Math.cos(a) * r; o.gBase[i * 3 + 1] = y; o.gBase[i * 3 + 2] = Math.sin(a) * r;
    }
    o.garland = nyPoints(GN, .5, 1); o.garland.material.uniforms.uOp.value = 0;
    // ударная волна
    o.wave = new THREE_.Mesh(new THREE_.RingGeometry(.92, 1, 96), new THREE_.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE_.DoubleSide, depthWrite: false }));
    o.wave.rotation.x = Math.PI / 2;
    // салют: общий пул частиц
    const FN = 1400;
    o.fw = nyPoints(FN, .38, 1);
    o.fwN = FN; o.fwV = new Float32Array(FN * 3); o.fwL = new Float32Array(FN); o.fwI = 0;
    // снег
    const SN = 520; o.snow = nyPoints(SN, .26, 1); o.snowN = SN; o.snow.material.uniforms.uOp.value = 0;
    const sp = o.snow.geometry.attributes.position.array, sa = o.snow.geometry.attributes.aA.array;
    for (let i = 0; i < SN; i++) { sp[i * 3] = (Math.random() - .5) * 64; sp[i * 3 + 1] = Math.random() * 44 - 16; sp[i * 3 + 2] = (Math.random() - .5) * 30 + 4; sa[i] = .5 + Math.random() * .5; }
    // цифры года из «звёзд»
    o.digits = null;
    [o.garland, o.wave, o.fw, o.snow].forEach(m => { m.frustumCulled = false; m.visible = false; scene.add(m); });
    for (let i = 0; i < o.gN; i++) o.garland.geometry.attributes.aA.array[i] = 1;
    ny.objs = o; return o;
  }

  function nyDigits(text) {                  // точки по форме текста (рисуем на 2D-холсте и берём закрашенные пиксели)
    const o = ny.objs;
    if (o.digits) { scene.remove(o.digits); o.digits.geometry.dispose(); o.digits.material.dispose(); o.digits = null; }
    const c = document.createElement('canvas'), w = 320, h = 110; c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '800 96px "Onest", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
    const d = g.getImageData(0, 0, w, h).data, pts = [];
    for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) if (d[(y * w + x) * 4 + 3] > 128) pts.push(x, y);
    const N = pts.length / 2, tgt = new Float32Array(N * 3), from = new Float32Array(N * 3), pos = new Float32Array(N * 3);
    const S = 30 / w;                                     // ширина надписи ≈ 30 единиц сцены
    for (let i = 0; i < N; i++) {
      tgt[i * 3] = (pts[i * 2] - w / 2) * S; tgt[i * 3 + 1] = 13.6 - (pts[i * 2 + 1] - h / 2) * S; tgt[i * 3 + 2] = -6;
      const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), R = 60 + Math.random() * 40;   // прилетают с «неба»
      from[i * 3] = Math.cos(a) * Math.sin(b) * R; from[i * 3 + 1] = Math.cos(b) * R * .6 + 10; from[i * 3 + 2] = Math.sin(a) * Math.sin(b) * R - 20;
      pos[i * 3] = from[i * 3]; pos[i * 3 + 1] = from[i * 3 + 1]; pos[i * 3 + 2] = from[i * 3 + 2];
    }
    o.digits = nyPoints(N, .34, 1);
    o.digits.geometry.attributes.position.array.set(pos);
    const C = o.digits.geometry.attributes.color.array, A = o.digits.geometry.attributes.aA.array;
    for (let i = 0; i < N; i++) {
      const warm = dark ? [1, .9 - Math.random() * .15, .6 + Math.random() * .2] : (Math.random() < .5 ? [.12, .23, .43] : [.85, .45, .12]);
      C[i * 3] = warm[0]; C[i * 3 + 1] = warm[1]; C[i * 3 + 2] = warm[2]; A[i] = .7 + Math.random() * .3;
    }
    o.digits.material.uniforms.uOp.value = 0; o.dTgt = tgt; o.dFrom = from; o.dN = N; o.dK = 0;
    scene.add(o.digits); nyBlend(o);
  }

  function nyBurst(x, y, z, n) {             // один залп салюта
    const o = ny.objs, P = o.fw.geometry.attributes.position.array, C = o.fw.geometry.attributes.color.array, A = o.fw.geometry.attributes.aA.array;
    const pal = dark ? NY.fw : NY.fwLight, c1 = nyHex(pal[(Math.random() * pal.length) | 0]), c2 = nyHex(pal[(Math.random() * pal.length) | 0]);
    const sp = 6 + Math.random() * 4;
    for (let j = 0; j < n; j++) {
      const i = o.fwI; o.fwI = (o.fwI + 1) % o.fwN;
      const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), v = sp * (.75 + Math.random() * .25);
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      o.fwV[i * 3] = Math.cos(a) * Math.sin(b) * v; o.fwV[i * 3 + 1] = Math.cos(b) * v + 1.5; o.fwV[i * 3 + 2] = Math.sin(a) * Math.sin(b) * v;
      const cc = j % 3 ? c1 : c2; C[i * 3] = cc[0]; C[i * 3 + 1] = cc[1]; C[i * 3 + 2] = cc[2];
      o.fwL[i] = 1.2 + Math.random() * .7; A[i] = 1;
    }
  }

  function nyPaint() {                      // планеты — ёлочные шары (родные цвета вернёт applyPalette при остановке)
    planets.forEach((p, i) => { const c = NY.ornaments[i % NY.ornaments.length]; [p.u.uCol0, p.u.uCol1, p.u.uCol2].forEach((u, k) => { const x = nyHex(c[k]); u.value.set(x[0], x[1], x[2]); }); p.u.uRisk.value = 0; });
  }
  function nyEmit(name, d) { try { window.dispatchEvent(new CustomEvent('world:newyear', { detail: Object.assign({ phase: name }, d || {}) })); } catch (e) { /* ок */ } }

  function nyFramePose() {                   // камера на время праздника: ёлка целиком, цифры над ней
    const asp = camera.aspect, tanH = Math.tan(camera.fov * Math.PI / 360);
    const needH = asp < .8 ? 40 : 31, needW = asp < .8 ? 31 : 34;
    const dist = Math.max(needH / 2 / tanH, needW / 2 / (tanH * asp)) * 1.02;
    const ly = asp < .8 ? -4.5 : 4.2;        // телефон: сцена выше — внизу экрана карточка
    return { pos: new THREE_.Vector3(0, ly + 2.5, dist), look: new THREE_.Vector3(0, ly, 0) };
  }

  W.newYear = {
    get on() { return ny.on; },
    start(year) {
      if (!W.ready || !started || modeName !== 'hero' || ny.on) return false;
      if (pfocus) W.unfocus();
      drag.p = null; root.classList.remove('world-dragging', 'world-grab', 'world-sun');
      nyBuild(); nyBlend(ny.objs);
      ny.on = true; ny.painted = false; ny.lastN = 0; ny.phase = 'count'; ny.t = 0; ny.k = 0; ny.spd = 0; ny.flash = 0; ny.ang = 0; ny.fwNext = 0; ny.year = String(year || '');
      ny.saved = { follow, staticPose, risk: planets.map(p => p.u.uRisk.value) };
      follow = null; staticPose = null;
      const f = nyFramePose(); staticPose = f; startBlend(2.2, 'power2.inOut');
      root.classList.add('world-newyear');
      nyEmit('count', { n: NY.count });
      return true;
    },
    stop() {
      if (!ny.on || ny.phase === 'stop') return;
      // планеты отпускаем там, где они сейчас: пружина сама вернёт их на орбиты
      planets.forEach((p, i) => { p.off.copy(p.group.position).sub(p.base); p.vel.set(0, 0, 0); });
      ny.k = 0; ny.phase = 'stop'; ny.stopT = 0;
      follow = ny.saved ? ny.saved.follow : null; staticPose = ny.saved ? ny.saved.staticPose : null; startBlend(1.8, 'power3.inOut');
      planets.forEach((p, i) => { if (ny.saved) p.u.uRisk.value = ny.saved.risk[i] || 0; });
      applyPalette();                                        // родные цвета планет
      root.classList.remove('world-newyear');
      nyEmit('stop');
    },
    reframe() { if (ny.on && ny.phase !== 'stop') { staticPose = nyFramePose(); startBlend(.6); } }
  };

  function nyPlanet(p, i, dt) {              // положение и вид планеты во время праздника (после пружины)
    if (ny.k > 0) {
      nyTreePos(i, drag.v2);
      p.group.position.lerp(drag.v2, ease(ny.k));
    }
    if (ny.phase === 'tree' || ny.phase === 'party') {
      p.u.uHi.value = .25 + .75 * Math.max(0, Math.sin(ny.t * 3.2 + i * 1.9));   // мигают, как гирлянда
      p.mesh.rotation.y += dt * .6;
    }
  }

  function nyStep(dt) {                      // каждый кадр праздника
    if (!ny.on || !ny.objs) return;
    const o = ny.objs; ny.t += dt; nyVH.value = renderer.domElement.height || 800;
    const R = CONFIG.starRadius;
    if (ny.phase === 'count') {
      const k = Math.min(1, ny.t / NY.count);
      ny.spd = NY.spdMax * k * k;
      ny.sunS = 1 - .22 * k + .06 * Math.sin(ny.t * Math.PI * 2);          // «вдох» с пульсом раз в секунду
      const n = NY.count - Math.floor(ny.t); if (n !== ny.lastN && n > 0) { ny.lastN = n; nyEmit('tick', { n }); }
      if (ny.t >= NY.count) {                                           // «0»: вспышка, волна, разлёт
        ny.phase = 'boom'; ny.t = 0; ny.flash = 1; ny.lastN = 0;
        planets.forEach(p => { drag.v1.copy(p.group.position).normalize(); p.off.copy(p.group.position).sub(p.base); p.vel.copy(drag.v1).multiplyScalar(26); p.vel.y += 6; });
        o.wave.visible = true; o.wave.scale.setScalar(1);
        nyEmit('boom');
      }
    } else if (ny.phase === 'boom') {
      ny.spd *= Math.exp(-dt * 3);
      ny.sunS = 1 + .7 * Math.exp(-ny.t * 4);
      if (ny.t > .45) { ny.phase = 'tree'; ny.t = 0; nyEmit('tree'); }
    } else if (ny.phase === 'tree' || ny.phase === 'party') {
      ny.spd *= Math.exp(-dt * 3);
      ny.k = Math.min(1, ny.k + dt / NY.treeIn);
      ny.ang += dt * .22;
      ny.sunS += (.72 - ny.sunS) * Math.min(1, dt * 3);
      if (ny.phase === 'tree' && ny.t > NY.treeIn + .4) {
        ny.phase = 'party'; ny.t = 0; nyDigits(ny.year); nyEmit('party');
      }
      if (ny.phase === 'tree' && ny.t > .5 && !ny.painted) { ny.painted = true; nyPaint(); }
    } else if (ny.phase === 'stop') {
      ny.stopT += dt; ny.spd *= Math.exp(-dt * 4);
      ny.sunS += (1 - ny.sunS) * Math.min(1, dt * 4);
    }
    sysTime += dt * ny.spd;                                             // ускоренные орбиты

    // солнце: верхушка ёлки
    const top = (ny.phase === 'tree' || ny.phase === 'party') ? ease(ny.k) : (ny.phase === 'stop' ? Math.max(0, 1 - ny.stopT / 1.2) : 0);
    nySun.y = NY.sunTop * top;
    star.position.set(0, nySun.y, 0); starHalo.position.copy(star.position); starHalo2.position.copy(star.position);
    U.light.value.copy(star.position);
    ny.flash *= Math.exp(-dt * 2.2);
    star.scale.setScalar(R * ny.sunS);
    starHalo.scale.setScalar(11 * (1 + ny.flash * 2.2)); starHalo2.scale.setScalar(34 * (1 + ny.flash * 1.4));

    // ударная волна
    if (o.wave.visible) {
      const s = o.wave.scale.x + dt * 60; o.wave.scale.setScalar(s);
      o.wave.material.opacity = Math.max(0, .8 * (1 - s / 45)); o.wave.material.color.setRGB(dark ? 1 : .85, dark ? .93 : .45, dark ? .8 : .12);
      o.wave.material.blending = dark ? THREE_.AdditiveBlending : THREE_.NormalBlending;
      if (s > 45) o.wave.visible = false;
    }
    // орбиты гаснут, пока стоит ёлка
    const showTree = ny.phase === 'tree' || ny.phase === 'party';
    orbitLines.forEach(l => { l.visible = !showTree || ny.k < .6; });

    // гирлянда
    const gOn = showTree ? Math.min(1, ny.k * 1.4) : 0;
    const gu = o.garland.material.uniforms.uOp;
    gu.value += (gOn - gu.value) * Math.min(1, dt * 4);
    o.garland.visible = gOn > .01 || gu.value > .01;
    if (o.garland.visible) {
      const P = o.garland.geometry.attributes.position.array, C = o.garland.geometry.attributes.color.array, c = Math.cos(ny.ang), s = Math.sin(ny.ang);
      const pal = [[1, .25, .25], [1, .82, .25], [.3, .95, .5], [.35, .65, 1]];
      for (let i = 0; i < o.gN; i++) {
        const x = o.gBase[i * 3], z = o.gBase[i * 3 + 2];
        P[i * 3] = x * c - z * s; P[i * 3 + 1] = o.gBase[i * 3 + 1] + nySun.y - NY.sunTop; P[i * 3 + 2] = x * s + z * c;
        const tw = .35 + .65 * Math.max(0, Math.sin(ny.t * 4 + i * .7)), q = pal[i % 4];
        C[i * 3] = q[0] * tw; C[i * 3 + 1] = q[1] * tw; C[i * 3 + 2] = q[2] * tw;
        if (!dark) { C[i * 3] = q[0] * .8; C[i * 3 + 1] = q[1] * .62; C[i * 3 + 2] = q[2] * .62; o.garland.geometry.attributes.aA.array[i] = tw; }
      }
      o.garland.geometry.attributes.position.needsUpdate = true; o.garland.geometry.attributes.color.needsUpdate = true; o.garland.geometry.attributes.aA.needsUpdate = true;
    }
    // цифры года: слетаются, держатся, при остановке разлетаются
    if (o.digits) {
      const dP = o.digits.geometry.attributes.position.array;
      if (ny.phase === 'party') o.dK = Math.min(1, o.dK + dt / 1.6); else o.dK = Math.max(0, o.dK - dt / 1.1);
      const kk = ease(o.dK);
      for (let i = 0; i < o.dN; i++) {
        const j = i * 3, wob = Math.sin(ny.t * 2 + i) * .04;
        dP[j] = o.dFrom[j] + (o.dTgt[j] - o.dFrom[j]) * kk; dP[j + 1] = o.dFrom[j + 1] + (o.dTgt[j + 1] - o.dFrom[j + 1]) * kk + wob; dP[j + 2] = o.dFrom[j + 2] + (o.dTgt[j + 2] - o.dFrom[j + 2]) * kk;
      }
      o.digits.geometry.attributes.position.needsUpdate = true;
      o.digits.material.uniforms.uOp.value = Math.min(1, o.dK * 1.5);
      if (ny.phase === 'stop' && o.dK <= 0) { scene.remove(o.digits); o.digits.geometry.dispose(); o.digits.material.dispose(); o.digits = null; }
    }
    // салют: залпы из шаров-планет и над ёлкой
    if (ny.phase === 'party') {
      ny.fwNext -= dt;
      if (ny.fwNext <= 0) {
        ny.fwNext = .32 + Math.random() * .35;
        const p = planets[(Math.random() * planets.length) | 0];
        if (Math.random() < .55 && p) nyBurst(p.group.position.x, p.group.position.y + 1, p.group.position.z, 70);
        else nyBurst((Math.random() - .5) * 28, 6 + Math.random() * 10, -4 + Math.random() * 4, 90);
      }
    }
    o.fw.visible = true;
    {
      const P = o.fw.geometry.attributes.position.array, A = o.fw.geometry.attributes.aA.array; let alive = 0;
      const dr = Math.exp(-dt * 1.6);
      for (let i = 0; i < o.fwN; i++) {
        if (o.fwL[i] <= 0) { A[i] = 0; continue; }
        alive++; o.fwL[i] -= dt;
        const j = i * 3;
        o.fwV[j] *= dr; o.fwV[j + 1] = o.fwV[j + 1] * dr - 5.5 * dt; o.fwV[j + 2] *= dr;
        P[j] += o.fwV[j] * dt; P[j + 1] += o.fwV[j + 1] * dt; P[j + 2] += o.fwV[j + 2] * dt;
        A[i] = Math.max(0, Math.min(1, o.fwL[i] / .8));
      }
      if (alive || o.fwAlive) { o.fw.geometry.attributes.position.needsUpdate = true; o.fw.geometry.attributes.aA.needsUpdate = true; o.fw.geometry.attributes.color.needsUpdate = true; }
      o.fwAlive = alive;
    }
    // снег
    const snowOn = (ny.phase === 'party' || ny.phase === 'tree') ? 1 : 0;
    const su = o.snow.material.uniforms.uOp;
    su.value += ((dark ? .85 : .75) * snowOn - su.value) * Math.min(1, dt * 1.5);
    o.snow.visible = su.value > .01;
    if (o.snow.visible) {
      const SC = o.snow.geometry.attributes.color.array, sc = dark ? [1, 1, 1] : [.45, .56, .72];
      if (SC[0] !== sc[0]) { for (let i = 0; i < o.snowN; i++) { SC[i * 3] = sc[0]; SC[i * 3 + 1] = sc[1]; SC[i * 3 + 2] = sc[2]; } o.snow.geometry.attributes.color.needsUpdate = true; }
      const P = o.snow.geometry.attributes.position.array;
      for (let i = 0; i < o.snowN; i++) {
        const j = i * 3; P[j + 1] -= dt * (1.4 + (i % 7) * .18); P[j] += Math.sin(ny.t * .8 + i) * dt * .5;
        if (P[j + 1] < -16) P[j + 1] += 40;
      }
      o.snow.geometry.attributes.position.needsUpdate = true;
    }
    // конец остановки: всё убрано — праздник окончен
    if (ny.phase === 'stop' && ny.stopT > 1.6 && !o.digits && !o.snow.visible && o.garland.material.uniforms.uOp.value < .02 && !(o.fwAlive > 0)) {
      ny.on = false; ny.phase = 'off'; ny.painted = false; o.garland.visible = false; o.fw.visible = false;
      orbitLines.forEach(l => { l.visible = true; }); applyModeVisibility();
      star.position.set(0, 0, 0); starHalo.position.set(0, 0, 0); starHalo2.position.set(0, 0, 0); U.light.value.set(0, 0, 0);
      star.scale.setScalar(R); starHalo.scale.setScalar(11); starHalo2.scale.setScalar(34);
      nyEmit('off');
    }
  }

  function sunHit(x, y) {                    // луч попадает в солнце? (только главная)
    if (!W.ready || !started || modeName !== 'hero' || intensity < .12 || ny.on) return Infinity;
    rayAt(x, y);
    drag.v1.copy(star.position).sub(camera.position);
    const tc = drag.v1.dot(drag.rd); if (tc <= 0) return Infinity;
    const R = CONFIG.starRadius * 1.25, d2 = drag.v1.lengthSq() - tc * tc; if (d2 > R * R) return Infinity;
    return tc - Math.sqrt(R * R - d2);
  }

  function nyIdle(dt, t) {                   // намёк: солнце под мышью чуть мерцает (пока праздника нет)
    if (ny.on) return;
    ny.sunHov += ((ny.sunHover ? 1 : 0) - ny.sunHov) * Math.min(1, dt * 6);
    if (ny.sunHov < .002 && !ny.sunWas) return;
    ny.sunWas = ny.sunHov > .002;
    const R = CONFIG.starRadius;
    star.scale.setScalar(R * (1 + ny.sunHov * (.04 + .03 * Math.sin(t * 7))));
    starHalo.scale.setScalar(11 * (1 + .22 * ny.sunHov)); starHalo2.scale.setScalar(34 * (1 + .1 * ny.sunHov));
  }
  function nyReset() {                       // мгновенно убрать праздник (смена режима, сбой 3D)
    if (!ny.objs) { ny.on = false; return; }
    const o = ny.objs;
    [o.garland, o.wave, o.fw, o.snow].forEach(m => { m.visible = false; });
    o.garland.material.uniforms.uOp.value = 0; o.snow.material.uniforms.uOp.value = 0; o.fwL.fill(0); o.fwAlive = 0;
    if (o.digits) { scene.remove(o.digits); o.digits.geometry.dispose(); o.digits.material.dispose(); o.digits = null; }
    if (ny.on) {
      ny.on = false; ny.phase = 'off'; ny.k = 0; ny.spd = 0; ny.painted = false;
      star.position.set(0, 0, 0); starHalo.position.set(0, 0, 0); starHalo2.position.set(0, 0, 0); U.light.value.set(0, 0, 0);
      star.scale.setScalar(CONFIG.starRadius); starHalo.scale.setScalar(11); starHalo2.scale.setScalar(34);
      orbitLines.forEach(l => { l.visible = true; });
      if (ny.saved) planets.forEach((p, i) => { p.u.uRisk.value = ny.saved.risk[i] || 0; });
      root.classList.remove('world-newyear');
      nyEmit('off');
    }
  }
  function sunUp(e) {                        // короткое нажатие на солнце без сдвига → пасхалка (js/newyear.js)
    const d = ny.sunDown; ny.sunDown = null;
    if (!d || e.pointerId !== d.id) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 && performance.now() - d.t < 600) {
      try { window.dispatchEvent(new CustomEvent('world:sun', { detail: { x: e.clientX, y: e.clientY } })); } catch (er) { /* ок */ }
    }
  }

  // цвета планеты предмета в текущей теме (для карточки предмета): ['#rrggbb' ×3]
  W.planetColors = function (subject) {
    const i = planets.findIndex(p => p.subject === subject); if (i < 0) return null;
    const c = dark ? CONFIG.planets[i % CONFIG.planets.length].c : CONFIG.planetsLight[i % CONFIG.planetsLight.length];
    return c.slice();
  };
  // для проверок: где солнце на экране и идёт ли праздник
  W.debugSun = function () {
    if (!W.ready) return null;
    drag.v1.copy(star.position).project(camera);
    return { x: (drag.v1.x + 1) / 2 * innerWidth, y: (1 - drag.v1.y) / 2 * innerHeight, ny: ny.phase };
  };
  // для проверок: экранные координаты и смещение планет
  W.debugPlanets = function () {
    if (!W.ready) return [];
    return planets.map(p => { drag.v1.copy(p.group.position).project(camera);
      return { subject: p.subject, x: (drag.v1.x + 1) / 2 * window.innerWidth, y: (1 - drag.v1.y) / 2 * window.innerHeight, visible: p.group.visible, off: +p.off.length().toFixed(3) }; });
  };

  /* ---------------------------- размеры, качество, цикл ---------------------------- */
  function applySize() {
    if (!renderer) return;
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.dpr) * modeCfg.scale;
    renderer.setPixelRatio(Math.max(.5, dpr));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    // на узком экране отдаляем камеру через FOV, чтобы система целиком помещалась по ширине
    camera.fov = camera.aspect < 0.8 ? 66 : 48;
    camera.updateProjectionMatrix();
    U.px.value = renderer.getPixelRatio();
  }
  function applyTier() {
    cfg = Object.assign({}, CONFIG.tiers[tier]); W.tier = tier;
    cfg.fps = Math.min(cfg.fps, modeCfg.fps);
    if (U.oct) U.oct.value = cfg.oct;
    if (stars) stars.geometry.setDrawRange(0, cfg.stars);
    const sg = sphereFor();
    planets.forEach(p => { p.shell.visible = cfg.shells; p.mesh.geometry = sg; p.shell.geometry = sg; });
    if (star) star.geometry = sg;
    if (sky) sky.visible = cfg.nebula;
    if (renderer) applySizeOnly();
  }
  function applySizeOnly() {
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.dpr) * modeCfg.scale;
    renderer.setPixelRatio(Math.max(.5, dpr)); renderer.setSize(window.innerWidth, window.innerHeight, false); U.px.value = renderer.getPixelRatio();
  }
  function startTier() {
    const q = /[?&]tier=(high|mid|low)\b/.exec(location.search); if (q) { forcedTier = true; return q[1]; }     // ?tier=low|mid|high — принудительно (для проверки)
    const nav = navigator, mem = nav.deviceMemory || 8, cores = nav.hardwareConcurrency || 8;
    const mobile = /Android|iPhone|iPad|Mobile/i.test(nav.userAgent);
    if (cores <= 2 || mem <= 2) return 'low';
    if (cores <= 4 || mem <= 4 || mobile) return 'mid';
    return 'high';
  }
  function downgrade() {
    const order = ['high', 'mid', 'low'], i = order.indexOf(tier);
    if (i < order.length - 1) { tier = order[i + 1]; cfg = null; applyTierSafe(); }
  }
  function applyTierSafe() { cfg = Object.assign({}, CONFIG.tiers[tier]); applyTier(); }

  // Замер FPS в первые секунды: если мало — уровень проще (high → mid → low). Порог учитывает потолок FPS режима
  // (фон «Аналитики» ограничен 30 кадрами). Если даже на low меньше CONFIG.fpsFloor дважды подряд — статичная версия.
  // Уровень, заданный в адресе (?tier=), не меняется: так замеры повторяемы. Обратно уровень не повышается (нет «качелей»).
  function perf(dt) {
    if (forcedTier || perfDone) return;
    perfT += dt; if (perfT < .8) return;     // прогрев
    perfAcc += dt; perfN++;
    if (perfAcc < 2.5) return;
    const fps = perfN / perfAcc; perfAcc = 0; perfN = 0; perfRounds++; W.fps = Math.round(fps);
    if (tier !== 'low') {
      if (fps < Math.min(CONFIG.fpsMin, cfg.fps * .8)) { downgrade(); perfT = 0; } else perfDone = true;
    } else if (fps < CONFIG.fpsFloor) { if (++lowSlow >= 2) fallback('slow-device'); }
    else perfDone = true;
  }

  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function update(dt, t) {
    sysTime += dt; U.time.value = t;
    for (let i = 0; i < planets.length; i++) {
      const p = planets[i], a = p.a0 + sysTime * p.w, c = Math.cos(a) * p.orb, s = Math.sin(a) * p.orb;
      p.base.set(c, -s * Math.sin(p.tilt), s * Math.cos(p.tilt));
      dragStep(p, dt);
      p.group.position.copy(p.base).add(p.off);
      p.mesh.rotation.y += dt * (p.spin + p.spinV);
      const tgt = i === hiIdx || i === drag.hover || p === drag.p ? 1 : 0; p.u.uHi.value += (tgt - p.u.uHi.value) * Math.min(1, dt * 8);
      if (ny.on) nyPlanet(p, i, dt);
    }
    nyStep(dt); nyIdle(dt, t);
    if (students.visible) { const pl = planetBy(focusSubject); if (pl) students.material.uniforms.uCenter.value.copy(pl.group.position); }
    mx += (tmx - mx) * Math.min(1, dt * 3); my += (tmy - my) * Math.min(1, dt * 3);
    heroPs += (heroP - heroPs) * (1 - Math.exp(-dt * 6));
    if (follow && follow.orbit) follow.ang += dt * .16;
    desiredPose();
    const k = blend.k;
    camera.position.lerpVectors(bFromP, vPos, k); curTgt.lerpVectors(bFromT, vTgt, k);
    if (dolly.v > 0) camera.position.lerp(curTgt, dolly.v);
    camera.lookAt(curTgt);
    updateConst(dt, t); projectConst(); dragFrame(); updateTether();
    stars.position.copy(camera.position).multiplyScalar(.85);     // лёгкий параллакс: звёзды «ближе к бесконечности»
    sky.position.copy(camera.position);
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const minDt = 1000 / cfg.fps;
    if (now - last < minDt - 2) return;
    const dt = Math.min((now - last) / 1000, .1); last = now;
    try {
      if (W._fail) throw new Error('test failure');      // для проверки запасного варианта: World._fail = true в консоли
      update(dt, now / 1000);
      if (mini.on && mini.visible && !document.hidden) renderMini(dt);
      renderer.render(scene, camera);
    } catch (err) {                          // ошибка во время работы: не оставляем «замёрзший» канвас — переходим на статичную версию
      if (window.console) console.warn('[world] runtime error, switching to static version:', err);
      fallback('runtime-error'); return;
    }
    perf(dt); if (hud) hudFrame(now, dt);
    if (!root.classList.contains('world-ready')) root.classList.add('world-ready');
  }
  function updatePause() {
    const should = document.hidden || intensity < .02 || !started;
    if (should && raf) { cancelAnimationFrame(raf); raf = 0; paused = true; }
    else if (!should && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); paused = false; }
  }

  /* ---------------------------- главная: прокрутка управляет камерой ---------------------------- */
  function initHeroScroll() {
    const stage = document.getElementById('stage');
    if (!stage || !window.gsap || !window.ScrollTrigger) return false;
    gsap.registerPlugin(ScrollTrigger);
    const after = document.getElementById('afterStage');
    ScrollTrigger.create({
      trigger: stage, start: 'top top', end: 'bottom bottom',
      onUpdate: self => {
        heroP = self.progress; stage.style.setProperty('--p', heroP.toFixed(4));
        const ph = heroP < .3 ? 'a' : 'b'; if (stage.getAttribute('data-phase') !== ph) stage.setAttribute('data-phase', ph);
      }
    });
    stage.setAttribute('data-phase', 'a');
    if (after) ScrollTrigger.create({
      trigger: after, start: 'top bottom', end: 'top 25%',
      onUpdate: self => W.setIntensity(1 - .65 * self.progress)        // за пределами сцены вселенная уходит на второй план
    });
    return true;
  }

  /* ---------------------------- список предметов (он же запасной вариант без 3D) ---------------------------- */
  function paintList() {
    const ul = document.getElementById('subjectList'); if (!ul || !window.Data) return;
    const ms = metricsCache.length ? metricsCache : metrics();
    ul.innerHTML = ms.map(m => {
      const avg = m.avg.toFixed(1).replace('.', I18n.lang === 'en' ? '.' : ',');
      const risk = Math.round(m.risk * 100), s = clamp((m.avg - 45) / 50, 0, 1);
      const name = I18n.subject(m.subject);
      return '<li><a href="analytics.html?subject=' + encodeURIComponent(m.subject) + '" data-world-target="' + m.subject.replace(/"/g, '&quot;') + '" aria-label="' +
        T('world.subjects.item', { s: name, avg: avg, risk: risk }).replace(/"/g, '&quot;') + '">' +
        '<i class="dot" style="--s:' + s.toFixed(2) + ';--r:' + m.risk.toFixed(2) + '" aria-hidden="true"></i>' +
        '<span class="nm">' + name + '</span><span class="avg">' + avg + '</span><span class="rk">' + risk + '%</span></a></li>';
    }).join('');
  }
  function wireList() {
    const ul = document.getElementById('subjectList'); if (!ul) return;
    const subj = e => { const a = e.target.closest && e.target.closest('a[data-world-target]'); return a ? a.getAttribute('data-world-target') : null; };
    ul.addEventListener('mouseover', e => { const s = subj(e); if (s) W.highlight(s); });
    ul.addEventListener('focusin', e => { const s = subj(e); if (s) W.highlight(s); });
    ul.addEventListener('mouseout', () => W.highlight(null));
    ul.addEventListener('focusout', () => W.highlight(null));
  }

  /* ---------------------------- запуск ---------------------------- */
  function fallback(reason) {
    const wasReady = W.ready;
    root.classList.remove('has-world', 'world-ready', 'world-grab', 'world-dragging'); root.classList.add('no-world'); root.setAttribute('data-world-off', reason);
    root.removeAttribute('data-world-mode');
    W.ready = false; W.mode = null; W.off = reason; started = false; drag.p = null; root.classList.remove('world-focus', 'world-newyear', 'world-sun');
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    if (hud && hud.parentNode) hud.parentNode.removeChild(hud);
    if (wasReady) {                          // сбой после запуска: раскладка страниц возвращается к варианту без 3D
      if (window.ScrollTrigger) try { ScrollTrigger.refresh(); } catch (e) { /* ок */ }
      try { window.dispatchEvent(new CustomEvent('world:off', { detail: { reason } })); } catch (e) { /* старый браузер */ }
    }
  }

  /* ---------------------------- потеря WebGL-контекста ----------------------------
     Драйвер может «отобрать» контекст (сон ноутбука, сброс GPU, слишком много вкладок с WebGL). Ждём восстановления
     до CONFIG.lostWait мс; three.js сам перезагружает шейдеры и буферы. Не восстановился — статичная версия. */
  let lostTimer = 0;
  function watchContext() {
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();                    // без этого браузер не попытается восстановить контекст
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      started = false; root.classList.remove('world-ready');
      clearTimeout(lostTimer); lostTimer = setTimeout(() => fallback('context-lost'), CONFIG.lostWait);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(lostTimer); if (!W.ready) return;
      try { applyPalette(); applySize(); } catch (e) { return fallback('context-lost'); }
      started = true; updatePause();
    });
  }

  /* ---------------------------- отладочная панель (?perf=1) ---------------------------- */
  let hud = null, hudT = 0, hudN = 0, hudAcc = 0, hudMax = 0;
  function hudInit() {
    if (!/[?&]perf=1\b/.test(location.search)) return;
    hud = document.createElement('pre'); hud.className = 'world-hud'; hud.setAttribute('aria-hidden', 'true');
    document.body.appendChild(hud);
  }
  function hudFrame(now, dt) {
    hudN++; hudAcc += dt; hudMax = Math.max(hudMax, dt);
    if (now - hudT < 500) return; hudT = now;
    const info = renderer.info, fps = hudAcc ? hudN / hudAcc : 0;
    hud.textContent = 'fps   ' + fps.toFixed(0) + ' / cap ' + cfg.fps + '\nframe ' + (hudAcc / Math.max(1, hudN) * 1000).toFixed(1) + ' ms (max ' + (hudMax * 1000).toFixed(0) + ')' +
      '\ntier  ' + tier + '   mode ' + modeName + '\ndpr   ' + renderer.getPixelRatio().toFixed(2) + '   ' + renderer.domElement.width + '×' + renderer.domElement.height +
      '\ncalls ' + info.render.calls + '   tris ' + info.render.triangles + '\npts   ' + info.render.points + '   geo ' + info.memory.geometries + '   tex ' + info.memory.textures +
      '\nprog  ' + (info.programs ? info.programs.length : '?');
    W.stats = { fps: Math.round(fps), frameMs: +(hudAcc / Math.max(1, hudN) * 1000).toFixed(2), tier, mode: modeName, calls: info.render.calls, tris: info.render.triangles, points: info.render.points,
      geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs ? info.programs.length : 0, dpr: renderer.getPixelRatio() };
    hudN = 0; hudAcc = 0; hudMax = 0;
  }

  W.init = function (mode) {
    if (W.ready || root.classList.contains('no-world')) return;
    if (!CONFIG.modes[mode]) mode = 'ambient';
    wireList(); paintList();
    const off = /[?&]world=off\b/.test(location.search);
    const reduced = window.Motion ? Motion.reduced : (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (off) return fallback('param');
    if (reduced) return fallback('reduced-motion');
    if (!window.THREE) return fallback('no-three');
    THREE_ = window.THREE;

    tier = startTier(); modeName = mode; modeCfg = CONFIG.modes[mode]; cfg = Object.assign({}, CONFIG.tiers[tier]); cfg.fps = Math.min(cfg.fps, modeCfg.fps);
    // WebGL нет совсем — тихо переходим на статичную версию (без ошибки three.js в консоли)
    try { const t = document.createElement('canvas'); if (!(t.getContext('webgl2') || t.getContext('webgl') || t.getContext('experimental-webgl'))) return fallback('no-webgl'); }
    catch (e) { return fallback('no-webgl'); }
    try {
      canvas = document.createElement('canvas'); canvas.id = 'world'; canvas.className = 'world-canvas';
      canvas.setAttribute('aria-hidden', 'true');   // декоративный слой: те же сведения — в списке предметов и на страницах
      renderer = new THREE_.WebGLRenderer({ canvas, antialias: tier !== 'low', alpha: false, powerPreference: 'high-performance' });
      if (!renderer.getContext()) throw new Error('no context');
    } catch (e) { return fallback('no-webgl'); }
    document.body.insertBefore(canvas, document.body.firstChild);
    watchContext(); hudInit();

    scene = new THREE_.Scene(); camera = new THREE_.PerspectiveCamera(48, 1, .1, 2000);
    vA = new THREE_.Vector3(); vB = new THREE_.Vector3(); vC = new THREE_.Vector3(); vPos = new THREE_.Vector3(); vTgt = new THREE_.Vector3();
    bFromP = new THREE_.Vector3(); bFromT = new THREE_.Vector3(); curTgt = new THREE_.Vector3();
    initCurves(); buildScene(); dragInit(); started = false;
    applySize(); applyTier(); applyPalette();

    // стартовая поза: из сохранённой (переход между страницами) или издалека (первый визит)
    let saved = null; try { saved = JSON.parse(sessionStorage.getItem(CONFIG.stateKey) || 'null'); } catch (e) { saved = null; }
    if (saved && Date.now() - saved.ts < 600000) { sysTime = saved.sys || 0; bFromP.fromArray(saved.p); bFromT.fromArray(saved.t); }
    else { bFromP.set(2, 26, 90); bFromT.set(0, 0, 0); }
    if (mode === 'hero') heroPs = heroP = 0;
    curTgt.copy(bFromT); camera.position.copy(bFromP);
    blend.k = 0; started = true;
    if (window.gsap) gsap.to(blend, { k: 1, duration: saved ? 1.2 : 2.4, ease: 'power3.inOut' }); else blend.k = 1;

    W.ready = true; W.mode = mode;
    root.classList.add('has-world'); root.setAttribute('data-world-mode', mode);
    if (mode === 'hero' && !initHeroScroll()) { modeName = 'ambient'; modeCfg = CONFIG.modes.ambient; W.mode = 'ambient'; root.setAttribute('data-world-mode', 'ambient'); applyTier(); applySize(); }
    W.setIntensity(modeCfg.intensity);
    canvas.style.opacity = intensity;

    window.addEventListener('resize', () => { clearTimeout(W._rt); W._rt = setTimeout(applySize, 120); });
    document.addEventListener('visibilitychange', () => { updatePause(); if (document.hidden) W.save(); });
    window.addEventListener('pagehide', W.save);
    window.addEventListener('pageshow', e => { if (e.persisted) updatePause(); });
    window.addEventListener('theme:changed', applyPalette);
    window.addEventListener('data:replaced', () => W.refresh({ rebuild: true }));
    if (window.I18n) I18n.onChange(paintList);
    if (window.matchMedia && matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', e => { tmx = (e.clientX / window.innerWidth - .5) * 2; tmy = -(e.clientY / window.innerHeight - .5) * 2; }, { passive: true });
    }
    updatePause();
  };

  function boot() { W.init((document.body.getAttribute('data-world')) || 'ambient'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
