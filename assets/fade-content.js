/*!
 * FadeContent —— 零依赖复刻（对应 ReactBits / FadeContent）
 * 内容进入视口时：opacity 0 → 1，可选从「出焦」的模糊状态回到清晰；
 * 缓动 power2.out，支持子元素依次错开（stagger），默认只播放一次。
 *
 * 用法：
 *   <div data-fade data-blur="10" data-duration="900" data-stagger="80">…</div>
 *
 * 可读参数：
 *   data-fade        标记（必需）
 *   data-effect      fade（默认，纯淡入+模糊） | focus（加轻微缩放） | develop（灰雾显影）
 *   data-duration    时长，数字 ≤10 按秒、>10 按毫秒，默认 1000ms
 *   data-delay       延迟，同上
 *   data-stagger     子元素依次延迟，同上
 *   data-blur        true=10px，或直接给像素值；不写则不模糊
 *   data-threshold   触发阈值 0~0.9，默认 0.1（元素顶部进入视口 10% 处开始）
 *   data-trigger     scroll（默认） | mount（加载即播，用在首屏）
 *   data-opacity     初始透明度，默认 0
 *
 * 原则：JS 未执行 / 用户开启「减少动态效果」时，内容保持完全可见。
 */
(function () {
  'use strict';

  var doc = document.documentElement;
  var nodes = [].slice.call(document.querySelectorAll('[data-fade]'));
  if (!nodes.length) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce) { doc.classList.remove('fc-js'); return; }

  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  /* GSAP 的 power2.out = 1-(1-t)^3 */
  var ease = function (t) { return 1 - Math.pow(1 - clamp01(t), 3); };

  function ms(v, d) {
    if (v == null || v === '') return d;
    var n = parseFloat(v);
    if (isNaN(n)) return d;
    return n > 10 ? n : n * 1000;
  }
  function num(v, d) {
    var n = parseFloat(v);
    return isNaN(n) ? d : n;
  }

  /* ---------- 单个目标元素的某一帧 ---------- */
  function paint(it, t, p) {
    var e = ease(p);

    if (it.effect === 'focus') {
      var opF = ease(clamp01(p / 0.6));
      t.style.opacity = String(it.op0 + (1 - it.op0) * opF);
      if (p >= 1) { t.style.filter = ''; t.style.transform = ''; }
      else {
        t.style.filter = 'blur(' + ((12 + it.blur) * (1 - e)).toFixed(2) + 'px)';
        t.style.transform = 'scale(' + (0.97 + 0.03 * e).toFixed(4) + ')';
      }
      return;
    }

    if (it.effect === 'develop') {
      var opD = ease(clamp01(p / 0.5));
      t.style.opacity = String(it.op0 + (1 - it.op0) * opD);
      t.style.filter = p >= 1 ? ''
        : 'blur(' + (it.blur * (1 - e)).toFixed(2) + 'px)' +
          ' grayscale(' + (1 - e).toFixed(3) + ')' +
          ' contrast(' + (0.55 + 0.45 * e).toFixed(3) + ')' +
          ' brightness(' + (1.3 - 0.3 * e).toFixed(3) + ')';
      return;
    }

    t.style.opacity = String(it.op0 + (1 - it.op0) * e);
    t.style.filter = (it.blur > 0 && p < 1)
      ? 'blur(' + (it.blur * (1 - e)).toFixed(2) + 'px)'
      : '';
  }

  /* ---------- 解析一个 data-fade 容器 ---------- */
  function build(el) {
    var it = {
      el: el,
      effect: el.getAttribute('data-effect') || 'fade',
      dur: Math.max(ms(el.getAttribute('data-duration'), 1000), 20),
      delay: ms(el.getAttribute('data-delay'), 0),
      stagger: Math.max(ms(el.getAttribute('data-stagger'), 0), 0),
      threshold: Math.min(Math.max(num(el.getAttribute('data-threshold'), 0.1), 0), 0.9),
      trigger: el.getAttribute('data-trigger') || 'scroll',
      op0: Math.min(Math.max(num(el.getAttribute('data-opacity'), 0), 0), 1),
      blur: 0,
      targets: [],
      start: null,
      done: false,
      triggerY: 0
    };

    var b = el.getAttribute('data-blur');
    it.blur = b == null ? 0 : (b === '' || b === 'true' ? 10 : Math.max(num(b, 0), 0));

    var targets = [el];
    if (it.stagger > 0) {
      var kids = [].slice.call(el.children).filter(function (c) {
        return c.tagName !== 'BR' && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE';
      });
      if (kids.length) targets = kids;
    }
    it.targets = targets;

    for (var i = 0; i < targets.length; i++) {
      targets[i].style.willChange = 'opacity, filter';
      paint(it, targets[i], 0);
    }
    return it;
  }

  function settle(it) {
    it.done = true;
    for (var i = 0; i < it.targets.length; i++) {
      var t = it.targets[i];
      t.style.opacity = '';
      t.style.filter = '';
      t.style.transform = '';
      t.style.willChange = '';
    }
  }

  var items = nodes.map(build);

  /* 引擎已接管，解除 CSS 兜底隐藏；此后可见性由内联样式控制 */
  doc.classList.remove('fc-js');

  /* ---------- 时间轴（自己跑一个 rAF，空闲即停） ---------- */
  var raf = 0;

  function loop(now) {
    raf = 0;
    var active = false;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.done || it.start === null) continue;

      var elapsed = now - it.start;
      if (elapsed < 0) { active = true; continue; }

      for (var j = 0; j < it.targets.length; j++) {
        paint(it, it.targets[j], (elapsed - it.stagger * j) / it.dur);
      }

      if (elapsed >= it.dur + it.stagger * (it.targets.length - 1)) { settle(it); continue; }
      active = true;
    }

    if (active) raf = requestAnimationFrame(loop);
  }

  /* ---------- 触发 ---------- */
  function scrollY() {
    return window.pageYOffset || doc.scrollTop || 0;
  }

  function measure() {
    var vh = window.innerHeight || doc.clientHeight;
    var maxY = Math.max(doc.scrollHeight - vh, 0);

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.trigger === 'mount') continue;
      var top = it.el.getBoundingClientRect().top + scrollY();
      var y = top - vh * (1 - it.threshold);
      if (y > maxY) y = Math.max(maxY - 1, 0);
      it.triggerY = y;
    }
  }

  function check() {
    var y = scrollY();
    var now = performance.now();
    var started = false;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.done || it.start !== null) continue;
      if (it.trigger === 'mount' || y >= it.triggerY) {
        it.start = now + it.delay;
        /* 兜底：若 rAF 被节流/不触发（后台标签、极端环境），到点直接落到终态，
           绝不把内容永久停留在透明状态 */
        (function (item) {
          var span = item.dur + item.stagger * (item.targets.length - 1);
          setTimeout(function () {
            if (!item.done && performance.now() - item.start > span) settle(item);
          }, item.delay + span + 420);
        })(it);
        started = true;
      }
    }
    if (started && !raf) raf = requestAnimationFrame(loop);
  }

  measure();
  check();

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; check(); });
  }, { passive: true });

  window.addEventListener('resize', function () { measure(); check(); });
  window.addEventListener('load', function () { measure(); check(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { measure(); check(); });
  }
  /* 图片撑开高度等晚到的布局变化，兜底再测一次 */
  setTimeout(function () { measure(); check(); }, 1200);
})();
