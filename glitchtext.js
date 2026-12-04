/* =========================================================
   GlitchText — 글자가 지지직 깨지는 효과
   전달받은 React 컴포넌트(GlitchText.jsx)를 같은 동작의 일반 JavaScript로 옮긴 것입니다.
   사용: window.GlitchText(요소, { 옵션 }) → { destroy }
   요소 안의 글(HTML)을 그대로 복사해 위아래로 잘린 조각 2개를 겹쳐 움직입니다.
   ========================================================= */
(function () {
  'use strict';

  var MODES = ['slices', 'rgb', 'scan', 'noise'];
  var GLYPHS = '#%&@$?<>/\\=+*~^!';
  var SLICE_STOPS = [
    [20, 50], [10, 60], [15, 55], [25, 35], [30, 40], [40, 20], [10, 60],
    [15, 55], [25, 35], [30, 40], [20, 50], [10, 60], [15, 55], [25, 35],
    [30, 40], [40, 20], [20, 50], [10, 60], [15, 55], [25, 35], [30, 40]
  ];

  var DEFAULTS = {
    speed: 0.5,
    enableShadows: true,
    enableOnHover: false,
    offset: 10,
    shadowColors: ['#ff0000', '#00ffff'],
    mode: 'slices',
    intensity: 0.5,
    skew: 0,
    flicker: false,
    trigger: 'always',
    burstDuration: 0.6
  };

  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };

  var bandAt = function (u) {
    var x = clamp(u, 0, 1) * (SLICE_STOPS.length - 1);
    var i = Math.min(SLICE_STOPS.length - 2, Math.floor(x));
    var f = x - i;
    var t0 = SLICE_STOPS[i][0], b0 = SLICE_STOPS[i][1];
    var t1 = SLICE_STOPS[i + 1][0], b1 = SLICE_STOPS[i + 1][1];
    return [t0 + (t1 - t0) * f, b0 + (b1 - b0) * f];
  };

  var pingPong = function (time, period) {
    var p = (time / period) % 2;
    return p < 1 ? 1 - p : p - 1;
  };

  var fitBand = function (top, bottom) {
    var t = clamp(top, 0, 100);
    var b = clamp(bottom, 0, 100);
    return t + b >= 100 ? [0, 100] : [t, b];
  };

  var makeEvent = function (now, ms) {
    var r = Math.random;
    var sign = function () { return r() < 0.5 ? -1 : 1; };
    return {
      until: now + ms * (1 + Math.floor(r() * 3)),
      aTop: r() * 80,
      aHeight: 5 + r() * 22,
      bTop: r() * 85,
      bHeight: 3 + r() * 14,
      ax: sign() * (1.3 + r() * 1.5),
      bx: sign() * (1.1 + r() * 1.2),
      ay: (r() - 0.5) * 0.5,
      by: (r() - 0.5) * 0.5,
      skew: sign() * (0.4 + r() * 0.6),
      fresh: true
    };
  };

  var stepLength = function (speed) { return 70 * Math.sqrt(Math.max(0.05, speed) / 0.5); };

  function GlitchText(root, options) {
    if (!root) return null;
    var s = Object.assign({}, DEFAULTS, options || {});
    var safeMode = MODES.indexOf(s.mode) >= 0 ? s.mode : 'slices';
    var activeTrigger = s.trigger === 'hover' || s.trigger === 'click' ? s.trigger : s.enableOnHover ? 'hover' : 'always';

    /* ----- 구조 만들기 (React의 return 부분) ----- */
    var html = root.innerHTML;
    var plain = root.textContent;
    var isPlain = root.children.length === 0;
    var chars = safeMode === 'noise' && isPlain ? Array.from(plain) : null;

    root.classList.add('glitch', 'glitch--' + safeMode);
    root.style.setProperty('--glitch-color-a', s.enableShadows ? s.shadowColors[0] : 'currentColor');
    root.style.setProperty('--glitch-color-b', s.enableShadows ? s.shadowColors[1] : 'currentColor');
    root.innerHTML = '';

    var text = document.createElement('span');
    text.className = 'glitch__text';
    var cells = [];
    if (chars) {
      text.setAttribute('aria-hidden', 'true');
      chars.forEach(function (ch) {
        var c = document.createElement('span');
        c.className = 'glitch__char';
        c.textContent = ch;
        text.appendChild(c);
        cells.push(c);
      });
    } else {
      text.innerHTML = html;
    }
    root.appendChild(text);
    if (chars) {
      var sr = document.createElement('span');
      sr.className = 'glitch__sr';
      sr.textContent = plain;
      root.appendChild(sr);
    }
    ['b', 'a'].forEach(function (k) {
      var slice = document.createElement('span');
      slice.className = 'glitch__slice glitch__slice--' + k;
      slice.setAttribute('aria-hidden', 'true');
      slice.innerHTML = html;
      root.appendChild(slice);
    });

    /* ----- 움직임 (React의 useEffect 부분) ----- */
    var reduce = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var written = {};
    var swaps = new Map();
    var raf = 0, last = 0, clock = 0;
    var visible = true, hovering = false;
    var burstStart = 0, burstEnd = 0, nextStep = 0;
    var event = null, alpha = 1;
    var jitter = [1, 1, 0, 0];

    var write = function (name, value) {
      if (written[name] === value) return;
      written[name] = value;
      root.style.setProperty(name, value);
    };

    var rest = function () {
      write('--glitch-a-top', '0%');
      write('--glitch-a-bottom', '100%');
      write('--glitch-b-top', '0%');
      write('--glitch-b-bottom', '100%');
      write('--glitch-a-x', '0px');
      write('--glitch-a-y', '0px');
      write('--glitch-b-x', '0px');
      write('--glitch-b-y', '0px');
      write('--glitch-a-shadow', 'none');
      write('--glitch-b-shadow', 'none');
      write('--glitch-skew', '0deg');
      write('--glitch-alpha', '1');
      write('--glitch-split', '0');
      swaps.forEach(function (_, i) { cells[i].removeAttribute('data-glyph'); });
      swaps.clear();
      event = null;
    };

    var isActive = function (now) {
      return !reduce && visible && (activeTrigger === 'always' || (activeTrigger === 'hover' && hovering) || now < burstEnd);
    };

    var swap = function (i, now, ms) {
      var cell = cells[i];
      if (!cell || cell.textContent === ' ') return;
      cell.setAttribute('data-glyph', GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
      cell.style.setProperty('--glitch-glyph', s.enableShadows ? s.shadowColors[i % 2] : 'currentColor');
      swaps.set(i, now + ms * (1 + Math.floor(Math.random() * 3)));
    };

    var step = function (now, power) {
      var ms = stepLength(s.speed);
      if (event && now >= event.until) event = null;
      if (!event && Math.random() < power * power * 0.35) event = makeEvent(now, ms);
      jitter = [0.6 + Math.random() * 0.8, 0.6 + Math.random() * 0.8, Math.random() * 2 - 1, Math.random() * 2 - 1];
      alpha = s.flicker && Math.random() < 0.04 + 0.16 * power ? 0.45 + Math.random() * 0.35 : 1;

      if (cells.length) {
        swaps.forEach(function (until, i) {
          if (now < until) return;
          cells[i].removeAttribute('data-glyph');
          swaps.delete(i);
        });
        var chance = 0.01 + 0.16 * power * power;
        cells.forEach(function (_, i) {
          if (Math.random() < (swaps.has(i) ? 0.35 : chance)) swap(i, now, ms);
        });
        if (event && event.fresh) {
          var start = Math.floor(Math.random() * cells.length);
          var run = 2 + Math.floor(Math.random() * 3);
          for (var k = 0; k < run; k++) swap((start + k) % cells.length, now, ms);
        }
      }
      if (event) event.fresh = false;
      nextStep = now + ms * (0.7 + Math.random() * 0.6);
    };

    var frame = function (now) {
      raf = 0;
      if (!isActive(now)) {
        rest();
        last = 0;
        return;
      }

      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      clock += dt;

      var bursting = now < burstEnd;
      var burstLeft = bursting ? 1 - ((now - burstStart) / Math.max(1, burstEnd - burstStart)) * 0.55 : 0;
      var power = Math.max(clamp(s.intensity, 0, 1), burstLeft);
      if (now >= nextStep) step(now, power);

      var live = event && now < event.until ? event : null;
      var scale = 0.4 + 1.2 * power;
      var off = Math.max(0, s.offset);
      var pace = Math.max(0.05, s.speed);
      var a = [0, 100], b = [0, 100];
      var ax = 0, ay = 0, bx = 0, by = 0, split = 0;

      if (safeMode === 'slices') {
        a = bandAt(pingPong(clock, 3 * pace));
        b = bandAt(pingPong(clock, 2 * pace));
        ax = off * scale;
        bx = -off * scale;
        if (live) {
          a = [live.aTop, 100 - live.aTop - live.aHeight];
          b = [live.bTop, 100 - live.bTop - live.bHeight];
          ax = off * scale * live.ax;
          bx = off * scale * live.bx;
          ay = off * live.ay;
          by = off * live.by;
        }
      } else if (safeMode === 'rgb') {
        var spread = off * (0.22 + 0.45 * power);
        ax = spread * jitter[0];
        bx = -spread * jitter[1];
        ay = off * 0.06 * jitter[2];
        by = off * 0.06 * jitter[3];
        if (live) {
          ax = off * scale * Math.abs(live.ax);
          bx = -off * scale * Math.abs(live.bx);
          ay = off * live.ay;
          by = off * live.by;
        }
        split = s.enableShadows ? 0.9 : 0.4;
      } else if (safeMode === 'scan') {
        var pass = 2.4 * pace;
        var cycle = pass * (1 + (1 - power) * 1.2);
        var local = clock % cycle;
        var height = 9 + 9 * power;
        if (local < pass) {
          var dir = Math.floor(clock / cycle) % 2 ? -1 : 1;
          var center = -height + (local / pass) * (100 + 2 * height);
          var trail = center - height * 1.5;
          var thin = height * 0.35;
          a = [center - height / 2, 100 - (center + height / 2)];
          b = [trail - thin / 2, 100 - (trail + thin / 2)];
          ax = off * scale * 1.5 * dir * (0.75 + 0.25 * Math.sin(clock * 23));
          bx = -ax * 0.5;
        }
        if (live) {
          b = [live.bTop, 100 - live.bTop - live.bHeight];
          bx = off * scale * live.bx * 1.4;
        }
      }

      a = fitBand(a[0], a[1]);
      b = fitBand(b[0], b[1]);
      var shadows = s.enableShadows && safeMode !== 'rgb';

      write('--glitch-a-top', a[0].toFixed(2) + '%');
      write('--glitch-a-bottom', a[1].toFixed(2) + '%');
      write('--glitch-b-top', b[0].toFixed(2) + '%');
      write('--glitch-b-bottom', b[1].toFixed(2) + '%');
      write('--glitch-a-x', ax.toFixed(2) + 'px');
      write('--glitch-a-y', ay.toFixed(2) + 'px');
      write('--glitch-b-x', bx.toFixed(2) + 'px');
      write('--glitch-b-y', by.toFixed(2) + 'px');
      write('--glitch-a-shadow', shadows ? (-ax / 2).toFixed(2) + 'px 0 ' + s.shadowColors[0] : 'none');
      write('--glitch-b-shadow', shadows ? (-bx / 2).toFixed(2) + 'px 0 ' + s.shadowColors[1] : 'none');
      write('--glitch-skew', (live ? s.skew * live.skew : 0).toFixed(2) + 'deg');
      write('--glitch-alpha', alpha.toFixed(2));
      write('--glitch-split', String(split));

      raf = requestAnimationFrame(frame);
    };

    var wake = function () {
      if (raf || !isActive(performance.now())) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    var onEnter = function () { hovering = true; wake(); };
    var onLeave = function () { hovering = false; };
    var onClick = function () {
      var now = performance.now();
      burstStart = now;
      burstEnd = now + Math.max(0.1, s.burstDuration) * 1000;
      event = makeEvent(now, stepLength(s.speed));
      nextStep = now;
      wake();
    };

    if (activeTrigger === 'hover') {
      root.addEventListener('pointerenter', onEnter);
      root.addEventListener('pointerleave', onLeave);
    }
    if (activeTrigger === 'click') root.addEventListener('click', onClick);

    var observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) wake();
        })
      : null;
    if (observer) observer.observe(root);
    rest();
    wake();

    return {
      destroy: function () {
        cancelAnimationFrame(raf);
        if (observer) observer.disconnect();
        root.removeEventListener('pointerenter', onEnter);
        root.removeEventListener('pointerleave', onLeave);
        root.removeEventListener('click', onClick);
        rest();
      }
    };
  }

  window.GlitchText = GlitchText;
})();
