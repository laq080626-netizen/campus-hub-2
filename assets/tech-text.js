/* ============================================================
   Tech Text —— 原生 JS 复刻版（零依赖，无外部字体/库）
   参照 https://www.reactbits.dev/text-animations/tech-text

   效果：字默认实心；指针压到哪个字，哪个字就被「挖空」成虚线
   矢量轮廓，外面套一个跟随移动的选框，周围有闪烁的小方块噪点；
   指针离开后，扫描带会自动从字上扫过一遍。点一下字母会弹起回弹。

   用法：
     <span class="tt" data-tt>校园服务中心</span>
   可选属性：
     data-reach="16"     从字到指针边缘的影响距离（越大影响越宽）
     data-stroke=".9"    轮廓线宽
     data-line="dash"    轮廓换成虚线（配 data-dash / data-gap）
     data-residual=".16" 挖空后残留的字身（0=全空）
     data-specks="8"     噪点数量，0 关闭
     data-sweep="off"    关闭自动扫描
     data-kick="off"     关闭点击回弹
   ============================================================ */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var seq = 0;

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function mk(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    return e;
  }
  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }

  function setup(host) {
    var text = (host.getAttribute('data-tt') || host.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return null;
    host.setAttribute('data-tt', text);

    var d = host.dataset || {};
    var reach = Math.max(6, num(d.reach, 16));
    var dash = num(d.dash, 6);
    var gap = num(d.gap, 8);
    var stroke = num(d.stroke, 1);
    var resid = Math.min(0.9, Math.max(0, num(d.residual, 0.2)));
    var solid = d.line !== 'dash';
    var lineAlpha = Math.min(1, Math.max(0.2, num(d.lineAlpha, 1)));
    var speckN = d.specks != null ? parseInt(d.specks, 10) : 8;
    var sweepOn = d.sweep !== 'off';
    var kickOn = d.kick !== 'off';

    var cs = getComputedStyle(host);
    var fs = parseFloat(cs.fontSize) || 16;
    if (fs < 30) return null;   /* 小字（手机断点）不启用，轮廓会糊 */

    /* ---------- 量字：canvas 与页面共用同一套字体 ---------- */
    var cv = document.createElement('canvas');
    var ctx = cv.getContext('2d');
    ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;

    var chars = Array.prototype.slice.call(text);
    var ls = parseFloat(cs.letterSpacing);
    if (!isFinite(ls)) ls = 0;

    var box = host.getBoundingClientRect();
    var W = Math.max(1, box.width);
    var H = Math.max(1, box.height);

    var xs = [], ws = [], total = 0, i;
    for (i = 0; i < chars.length; i++) {
      var cw = ctx.measureText(chars[i]).width;
      xs.push(total); ws.push(cw);
      total += cw + ls;
    }
    total -= ls;
    var k = total > 0 ? W / total : 1;
    for (i = 0; i < xs.length; i++) { xs[i] *= k; ws[i] *= k; }

    var m0 = ctx.measureText('国');
    var asc = m0.fontBoundingBoxAscent, desc = m0.fontBoundingBoxDescent;
    if (!isFinite(asc)) { asc = fs * 0.88; desc = fs * 0.12; }
    var baseY = (H - (asc + desc)) / 2 + asc;

    /* 字形墨迹的上下沿（actualBoundingBox 才是真正笔画的边界） */
    var inkA = m0.actualBoundingBoxAscent, inkD = m0.actualBoundingBoxDescent;
    if (!isFinite(inkA) || inkA <= 0) { inkA = fs * 0.74; inkD = fs * 0.08; }
    if (!isFinite(inkD)) inkD = fs * 0.08;

    /* ---------- 建 SVG ---------- */
    var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tt-svg', 'aria-hidden': 'true', focusable: 'false' });

    var typeAttrs = {
      'font-family': cs.fontFamily,
      'font-size': cs.fontSize,
      'font-weight': cs.fontWeight,
      'font-style': cs.fontStyle,
      'letter-spacing': '0',
      'font-kerning': 'none',
      'font-variant-ligatures': 'none'
    };

    var fills = [], lines = [], groups = [], i2;
    for (i2 = 0; i2 < chars.length; i2++) {
      var gWrap = mk('g');
      for (var kk in typeAttrs) gWrap.setAttribute(kk, typeAttrs[kk]);

      var gf = mk('g', { opacity: 1 });
      var tf = mk('text', { x: xs[i2].toFixed(2), y: baseY.toFixed(2), 'text-anchor': 'start', 'class': 'tt-fill' });
      tf.style.fill = 'var(--tt-ink, currentColor)';
      tf.textContent = chars[i2];
      gf.appendChild(tf);

      var gl = mk('g', { opacity: 0 });
      var tl = mk('text', { x: xs[i2].toFixed(2), y: baseY.toFixed(2), 'text-anchor': 'start', 'class': 'tt-line' });
      tl.style.fill = 'none';
      tl.style.stroke = 'var(--tt-ink, currentColor)';
      tl.style.strokeWidth = stroke;
      if (solid) tl.style.strokeWidth = stroke;
      else tl.style.strokeDasharray = dash + ' ' + gap;
      tl.style.strokeOpacity = lineAlpha;
      tl.style.strokeLinecap = 'round';
      tl.style.strokeLinejoin = 'round';
      tl.textContent = chars[i2];
      gl.appendChild(tl);

      gWrap.appendChild(gf);
      gWrap.appendChild(gl);
      svg.appendChild(gWrap);
      groups.push(gWrap); fills.push(gf); lines.push(gl);
    }

    /* ---------- 装饰层：选框 + 四角标记 + 噪点 ---------- */
    var deco = mk('g');
    var frameEl = mk('rect', { x: 0, y: 0, width: 0, height: 0, rx: 3, fill: 'none', opacity: 0 });
    frameEl.style.stroke = 'var(--tt-accent, #0ea5e9)';
    frameEl.style.strokeWidth = 1;
    var tickEl = mk('path', { d: '', fill: 'none', opacity: 0 });
    tickEl.style.stroke = 'var(--tt-accent, #0ea5e9)';
    tickEl.style.strokeWidth = 1;
    deco.appendChild(frameEl); deco.appendChild(tickEl);

    var specks = [];
    for (i2 = 0; i2 < speckN; i2++) {
      var sp = mk('rect', { x: 0, y: 0, width: 2, height: 2, 'class': 'tt-spk' });
      sp.style.fill = 'var(--tt-accent, #0ea5e9)';
      deco.appendChild(sp); specks.push(sp);
    }
    svg.appendChild(deco);

    host.appendChild(svg);
    host.classList.add('tt-on');

    /* ---------- 每字的选框（用字号推，比 getBBox 准：SVG text 的 bbox 是行框） ---------- */
    var bbox = [];
    for (i2 = 0; i2 < chars.length; i2++) {
      bbox.push({ x: xs[i2] - 4, y: baseY - inkA - 4, width: ws[i2] + 8, height: inkA + inkD + 8 });
    }

    /* ---------- 状态 ---------- */
    var st = { px: -9999, py: -9999, on: false, idle: 0, sweep: 0, idx: -1 };
    var kickY = [], kickV = [], lastTr = [], lastW = [];
    for (i2 = 0; i2 < chars.length; i2++) { kickY.push(0); kickV.push(0); lastTr.push(''); lastW.push(-1); }

    var fr = { x: 0, y: 0, w: 0, h: 0, a: 0 };
    var to = { x: 0, y: 0, w: 0, h: 0, a: 0 };
    var raf = 0, last = 0, running = false;

    function placeSpecks(idx) {
      var b = bbox[idx];
      if (!b) return;
      for (var s = 0; s < specks.length; s++) {
        var r = specks[s];
        var sz = 1.2 + Math.random() * 1.9;
        r.setAttribute('x', (b.x + Math.random() * (b.width + 20) - 10).toFixed(1));
        r.setAttribute('y', (b.y + Math.random() * (b.height + 18) - 9).toFixed(1));
        r.setAttribute('width', sz.toFixed(1));
        r.setAttribute('height', sz.toFixed(1));
        r.style.animationDuration = (0.7 + Math.random() * 1.3).toFixed(2) + 's';
        r.style.animationDelay = (-Math.random() * 1.6).toFixed(2) + 's';
      }
    }

    /* 指针到某个字水平区间的最短距离 → 0..1 权重 */
    function weightOf(idx, cx) {
      var x0 = xs[idx], x1 = xs[idx] + ws[idx];
      var dist = cx < x0 ? x0 - cx : (cx > x1 ? cx - x1 : 0);
      var w = 1 - dist / reach;
      if (w <= 0) return 0;
      if (w >= 1) return 1;
      return w * w * (3 - 2 * w);
    }

    function pick() {
      var best = 0, bd = 1e9;
      for (var n = 0; n < xs.length; n++) {
        var c = xs[n] + ws[n] / 2;
        var dd = Math.abs(st.px - c);
        if (dd < bd) { bd = dd; best = n; }
      }
      return best;
    }

    function onMove(e) {
      var r = host.getBoundingClientRect();
      st.px = e.clientX - r.left;
      st.py = e.clientY - r.top;
      st.on = true;
      st.idle = 0;
      var idx = pick();
      if (idx !== st.idx) { st.idx = idx; placeSpecks(idx); }
    }
    function onLeave() { st.on = false; st.idle = 0; st.sweep = 0; }
    function onDown(e) {
      if (!kickOn) return;
      onMove(e);
      var n = pick();
      kickV[n] -= 5.4;
      if (n > 0) kickV[n - 1] -= 1.9;
      if (n < kickV.length - 1) kickV[n + 1] -= 1.9;
    }
    function onUp(e) { if (e.pointerType === 'touch') setTimeout(onLeave, 420); }

    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerenter', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointerup', onUp);

    /* ---------- 主循环 ---------- */
    function tick(now) {
      var dt = Math.min(50, now - last || 16);
      last = now;

      var cx, alpha = 1;
      if (st.on) {
        cx = st.px; st.idle = 0;
      } else {
        st.idle += dt;
        if (sweepOn && st.idle > 700) {
          st.sweep += dt;
          var per = 5200, ph = (st.sweep % per) / per;
          cx = -reach * 2 + ph * (W + reach * 4);
          alpha = 0.85;
        } else {
          cx = -9999;
        }
      }

      for (var n2 = 0; n2 < chars.length; n2++) {
        var w = weightOf(n2, cx) * alpha;
        if (Math.abs(w - lastW[n2]) > 0.004) {
          lines[n2].setAttribute('opacity', w.toFixed(3));
          fills[n2].setAttribute('opacity', (1 - w * (1 - resid)).toFixed(3));
          lastW[n2] = w;
        }
      }

      /* 选框：套在当前字上，平滑跟随 */
      if (st.on && bbox[st.idx]) {
        var b = bbox[st.idx];
        to.x = b.x - 5; to.y = b.y - 5; to.w = b.width + 10; to.h = b.height + 10; to.a = 1;
      } else {
        to.a = 0;
      }
      /* 第一次出现时直接落位，避免从左上角飞出来 */
      if (to.a === 1 && fr.a < 0.02) { fr.x = to.x; fr.y = to.y; fr.w = to.w; fr.h = to.h; }
      var s2 = 1 - Math.exp(-dt / 60);
      fr.x += (to.x - fr.x) * s2; fr.y += (to.y - fr.y) * s2;
      fr.w += (to.w - fr.w) * s2; fr.h += (to.h - fr.h) * s2;
      fr.a += (to.a - fr.a) * s2;
      frameEl.setAttribute('x', fr.x.toFixed(2));
      frameEl.setAttribute('y', fr.y.toFixed(2));
      frameEl.setAttribute('width', Math.max(0, fr.w).toFixed(2));
      frameEl.setAttribute('height', Math.max(0, fr.h).toFixed(2));
      frameEl.setAttribute('opacity', fr.a.toFixed(3));

      var fx = fr.x.toFixed(2), fy = fr.y.toFixed(2);
      var fx2 = (fr.x + fr.w).toFixed(2), fy2 = (fr.y + fr.h).toFixed(2);
      tickEl.setAttribute('d',
        'M' + fx + ' ' + fy + 'h-5M' + fx + ' ' + fy + 'v-5' +
        'M' + fx2 + ' ' + fy + 'h5M' + fx2 + ' ' + fy + 'v-5' +
        'M' + fx + ' ' + fy2 + 'h-5M' + fx + ' ' + fy2 + 'v5' +
        'M' + fx2 + ' ' + fy2 + 'h5M' + fx2 + ' ' + fy2 + 'v5');
      tickEl.setAttribute('opacity', (fr.a * 0.75).toFixed(3));

      for (var s3 = 0; s3 < specks.length; s3++) {
        specks[s3].setAttribute('display', fr.a > 0.15 ? 'inline' : 'none');
      }

      /* 字母回弹 */
      var step = dt / 16.667;
      for (var n3 = 0; n3 < kickY.length; n3++) {
        if (kickY[n3] === 0 && kickV[n3] === 0) continue;
        kickV[n3] += (-0.17 * kickY[n3]) * step;
        kickV[n3] *= Math.pow(0.90, step);
        kickY[n3] += kickV[n3] * step;
        if (Math.abs(kickY[n3]) < 0.03 && Math.abs(kickV[n3]) < 0.03) { kickY[n3] = 0; kickV[n3] = 0; }
        var tr = kickY[n3] ? 'translate(0,' + kickY[n3].toFixed(2) + ')' : '';
        if (tr !== lastTr[n3]) {
          groups[n3].setAttribute('transform', tr);
          lastTr[n3] = tr;
        }
      }

      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (running) return;
      running = true; last = 0;
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) {
        for (var q = 0; q < es.length; q++) {
          if (es[q].isIntersecting) start(); else stop();
        }
      }, { rootMargin: '80px' });
      io.observe(host);
    } else {
      setTimeout(start, 300);
    }

    return {
      destroy: function () {
        stop();
        if (io) io.disconnect();
        host.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerenter', onMove);
        host.removeEventListener('pointerleave', onLeave);
        host.removeEventListener('pointerdown', onDown);
        host.removeEventListener('pointerup', onUp);
        if (svg.parentNode) svg.parentNode.removeChild(svg);
        host.classList.remove('tt-on');
      }
    };
  }

  /* ---------- 挂载 ---------- */
  var inst = new WeakMap();

  function run(el) {
    var old = inst.get(el);
    if (old) old.destroy();
    var it = setup(el);
    if (it) inst.set(el, it);
  }

  function init() {
    var list = document.querySelectorAll('.tt[data-tt]');
    for (var n = 0; n < list.length; n++) {
      (function (el) {
        run(el);
        var lastSize = el.getBoundingClientRect();
        var timer = 0;
        if ('ResizeObserver' in window) {
          var ro = new ResizeObserver(function () {
            var r = el.getBoundingClientRect();
            if (Math.abs(r.width - lastSize.width) < 0.5 && Math.abs(r.height - lastSize.height) < 0.5) return;
            lastSize = r;
            clearTimeout(timer);
            timer = setTimeout(function () { run(el); }, 160);
          });
          ro.observe(el);
        }
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(function () {
            var r = el.getBoundingClientRect();
            if (Math.abs(r.width - lastSize.width) > 0.5) { lastSize = r; run(el); }
          });
        }
      })(list[n]);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
