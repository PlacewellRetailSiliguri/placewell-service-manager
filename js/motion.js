// Fluid motion: spring animations in the style of Framer Motion / Apple's fluid interfaces
'use strict';
/* =====================================================================
   MOTION
   Springs (not fixed-duration curves) driven by the Web Animations API, so they run
   on the GPU and stay smooth. An animation always starts from where the element is
   RIGHT NOW (so it can be interrupted), and a swipe hands its release velocity to
   the spring (so there is no seam). Honours "reduce motion". Does nothing where the
   browser has no Web Animations (the app works the same, just without movement).
   ===================================================================== */
var MO = (function () {
  var REDUCE = false;
  try {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    REDUCE = mq.matches;
    if (mq.addEventListener) mq.addEventListener('change', function (e) { REDUCE = e.matches; });
  } catch (e) {}
  var CAN = typeof Element !== 'undefined' && !!Element.prototype.animate;
  var LIN = false;
  try { LIN = !!(window.CSS && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)')); } catch (e) {}

  // Apple-style spring: response (seconds, how fast) and damping ratio (1 = no overshoot, lower = bouncier)
  var SPRING = {
    sheet: { response: 0.46, ratio: 0.86 },   // modal sheet: a touch of life
    pop:   { response: 0.38, ratio: 0.8 },    // small things appearing (toast, menu)
    page:  { response: 0.5,  ratio: 1 },      // page and list content: calm, no bounce
    exit:  { response: 0.3,  ratio: 1 },      // leaving: quick and clean
    snap:  { response: 0.34, ratio: 0.82 }    // after a flick: bounce because the finger carried momentum
  };
  var cache = {};

  // Solve the spring 0 -> 1 (v0 = starting speed as a fraction of the distance per second)
  // and sample it into a CSS linear() easing. Returns {ms, easing}.
  function solve(s, v0) {
    v0 = v0 || 0;
    var key = s.response + '|' + s.ratio + '|' + Math.round(v0 * 10);
    if (cache[key]) return cache[key];
    var w0 = 2 * Math.PI / s.response, z = s.ratio;
    function pos(t) {
      if (z < 1) {
        var wd = w0 * Math.sqrt(1 - z * z);
        return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0 - v0) / wd) * Math.sin(wd * t));
      }
      return 1 - Math.exp(-w0 * t) * (1 + (w0 - v0) * t);
    }
    var dt = 1 / 120, t = 0, pts = [], end = 0;
    for (var i = 0; i < 480; i++) {                       // up to 4 s
      t = i * dt; pts.push(pos(t));
      if (i > 6 && Math.abs(1 - pos(t)) < 0.0015 && Math.abs(pos(t + dt) - pos(t)) < 0.0004) { end = i; break; }
    }
    if (!end) end = pts.length - 1;
    var n = Math.min(end, 70), out = [];
    for (var k = 0; k <= n; k++) out.push(+pos(end * dt * k / n).toFixed(4));
    out[n] = 1;
    var r = { ms: Math.max(120, Math.round(end * dt * 1000)), easing: 'linear(' + out.join(', ') + ')' };
    cache[key] = r; return r;
  }

  // Where is the element on screen right now? (so an interrupted animation continues from there)
  function live(el) {
    var cs = getComputedStyle(el);
    return { t: cs.transform === 'none' ? '' : cs.transform, o: cs.opacity };
  }
  function tf(p, base) {
    var s = base ? base + ' ' : '';
    if (p.y != null || p.x != null) s += 'translate3d(' + (p.x || 0) + 'px,' + (p.y || 0) + 'px,0) ';
    if (p.yp != null) s += 'translate3d(0,' + p.yp + '%,0) ';
    if (p.s != null) s += 'scale(' + p.s + ') ';
    return s.trim() || 'none';
  }

  // go(el, from, to, spring, opts): from/to = { x, y, yp (percent), s (scale), o (opacity) }
  // from may be null/'live' to start from the current on-screen state.
  function go(el, from, to, spr, opts) {
    opts = opts || {};
    if (!el) return null;
    if (el._mo) { try { el._mo.cancel(); } catch (e) {} }
    if (!CAN || REDUCE) {
      if (opts.done) opts.done();
      return null;
    }
    var f;
    if (from) f = { transform: tf(from, opts.base), opacity: from.o == null ? 1 : from.o };
    else { var lv = live(el); f = { transform: lv.t || tf({}, opts.base), opacity: lv.o }; }
    var kf = [f, { transform: tf(to, opts.base), opacity: to.o == null ? 1 : to.o }];
    var sv = solve(spr || SPRING.page, opts.v0);
    var anim;
    try {
      anim = el.animate(kf, { duration: sv.ms, easing: LIN ? sv.easing : 'cubic-bezier(.22,1,.36,1)', delay: opts.delay || 0, fill: 'both' });
    } catch (e) { if (opts.done) opts.done(); return null; }
    el._mo = anim;
    anim.onfinish = function () {
      if (el._mo !== anim) return;
      el._mo = null;
      if (opts.keep) {                                    // stay at the end state
        if (to.o != null) el.style.opacity = to.o;
        el.style.transform = tf(to, opts.base);
      }
      try { anim.cancel(); } catch (e) {}
      if (opts.done) opts.done();
    };
    anim.oncancel = function () { /* superseded by a newer animation */ };
    return anim;
  }

  // Content arriving: fade up from slightly below
  function enter(el, delay) { return go(el, { y: 12, o: 0 }, { y: 0, o: 1 }, SPRING.page, { delay: delay || 0 }); }

  // Children of a page / list arriving one after another
  function stagger(parent, sel, max, step) {
    if (!parent || !CAN || REDUCE) return;
    var els = parent.querySelectorAll(sel), n = 0;
    for (var i = 0; i < els.length && n < (max || 10); i++) {
      var r = els[i].getBoundingClientRect();
      if (!r.height || r.top > window.innerHeight + 40) continue;   // only what is on screen
      go(els[i], { y: 16, o: 0 }, { y: 0, o: 1 }, SPRING.page, { delay: n * (step || 32) }); n++;
    }
  }

  var narrow = function () { return window.innerWidth < 960; };

  // Open the modal sheet: slide up (phone) or scale in (desktop), scrim fades
  function sheetIn(ov) {
    var sh = ov.firstElementChild; if (!sh) return;
    if (narrow()) go(sh, { yp: 100 }, { yp: 0 }, SPRING.sheet);
    else go(sh, { y: 18, s: 0.96, o: 0 }, { y: 0, s: 1, o: 1 }, SPRING.sheet);
    scrim(ov, 0, null, 0.26);
  }
  function scrim(el, from, to, secs) {
    if (!CAN || REDUCE) return;
    try {
      var bg = getComputedStyle(el).backgroundColor;
      el.animate([{ backgroundColor: from === 0 ? 'rgba(0,0,0,0)' : bg }, { backgroundColor: to === 0 ? 'rgba(0,0,0,0)' : bg }], { duration: secs * 1000, easing: 'ease-out' });
    } catch (e) {}
  }
  // Close the modal sheet: a copy of it leaves while the real one is already gone, so the app never waits
  function sheetOut(ov, fromDrag) {
    if (!CAN || REDUCE) return;
    var sh = ov.firstElementChild; if (!sh) return;
    var lv = live(sh);
    var ghost = ov.cloneNode(true);
    ghost.removeAttribute('id'); Array.prototype.forEach.call(ghost.querySelectorAll('[id]'), function (e) { e.removeAttribute('id'); });
    Array.prototype.forEach.call(ghost.querySelectorAll('input,textarea,select,button,a'), function (e) { e.tabIndex = -1; });
    ghost.classList.add('on', 'ghost'); ghost.setAttribute('aria-hidden', 'true'); ghost.style.pointerEvents = 'none'; ghost.style.zIndex = 199;
    document.body.appendChild(ghost);
    var gs = ghost.firstElementChild;
    var kill = function () { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); };
    var bg = getComputedStyle(ghost).backgroundColor;
    try { ghost.animate([{ backgroundColor: bg }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: 240, easing: 'ease-in', fill: 'both' }); } catch (e) {}
    if (narrow()) { gs.style.transform = lv.t || 'none'; go(gs, null, { yp: 100 }, SPRING.exit, { done: kill }); }
    else go(gs, { y: 0, s: 1, o: 1 }, { y: 10, s: 0.97, o: 0 }, SPRING.exit, { done: kill });
    setTimeout(kill, 1200);
  }

  // Swipe the phone sheet down to dismiss: it follows the finger 1:1, then a flick is projected forward
  function dragSheet(ov, canClose, doClose) {
    var sh = ov.firstElementChild, y0 = 0, dy = 0, on = false, hist = [], h = 0;
    function project(v) { return (v / 1000) * 0.998 / (1 - 0.998); }      // Apple's momentum projection
    sh.addEventListener('pointerdown', function (e) {
      if (!narrow() || !CAN || REDUCE || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (!(e.target.closest && e.target.closest('.handle'))) return;   // grab the handle at the top of the sheet
      var r = sh.getBoundingClientRect();
      on = true; y0 = e.clientY; dy = 0; hist = [{ y: e.clientY, t: performance.now() }]; h = r.height;
      if (sh._mo) { try { sh._mo.cancel(); } catch (x) {} sh._mo = null; }
      try { sh.setPointerCapture(e.pointerId); } catch (x) {}
    });
    sh.addEventListener('pointermove', function (e) {
      if (!on) return;
      dy = e.clientY - y0;
      var shown = dy > 0 ? dy : -Math.min(14, Math.sqrt(-dy) * 2);   // a little resistance when pulled up
      sh.style.transform = 'translate3d(0,' + shown + 'px,0)';
      ov.style.backgroundColor = 'rgba(0,0,0,' + (0.78 * Math.max(0, 1 - Math.max(0, dy) / (h * 1.2))).toFixed(3) + ')';
      hist.push({ y: e.clientY, t: performance.now() }); if (hist.length > 6) hist.shift();
    });
    function end() {
      if (!on) return; on = false;
      var a = hist[0], b = hist[hist.length - 1], v = (b.t - a.t) > 8 ? (b.y - a.y) / ((b.t - a.t) / 1000) : 0;   // px/s
      var cur = Math.max(0, dy);
      var landing = cur + project(v) * 0.35;
      var dismiss = dy > 0 && (landing > h * 0.45 || v > 900) && v > -300;
      ov.style.backgroundColor = '';
      if (dismiss && canClose()) {
        var dist = Math.max(1, h - cur);
        sh.style.transform = '';
        go(sh, { y: cur }, { yp: 100 }, SPRING.snap, { v0: Math.max(0, v) / dist, done: function () { doClose(true); sh.style.transform = ''; } });
        scrim(ov, null, 0, 0.3);
      } else {
        go(sh, { y: dy > 0 ? dy : 0 }, { y: 0 }, SPRING.snap, { v0: Math.max(0, -v) / Math.max(1, cur || 1), done: function () { sh.style.transform = ''; } });
        sh.style.transform = '';
      }
    }
    sh.addEventListener('pointerup', end);
    sh.addEventListener('pointercancel', end);
  }

  // Toast: springs up from below
  function toastIn(t) { go(t, { y: 22, o: 0 }, { y: 0, o: 1 }, SPRING.pop, { base: 'translateX(-50%)' }); }
  function toastOut(t, done) { go(t, null, { y: 10, o: 0 }, SPRING.exit, { base: 'translateX(-50%)', done: done }); }

  return { SPRING: SPRING, go: go, enter: enter, stagger: stagger, sheetIn: sheetIn, sheetOut: sheetOut, dragSheet: dragSheet, toastIn: toastIn, toastOut: toastOut, solve: solve, can: function () { return CAN && !REDUCE; } };
})();

// A page coming into view: the page eases in and its cards follow one after another
function pageIn(pg) {
  if (!pg || !MO.can()) return;
  MO.go(pg, { y: 8, o: 0 }, { y: 0, o: 1 }, MO.SPRING.page);
  MO.stagger(pg, '.stat,.item,.card,.bk-ent', 9, 30);
}
