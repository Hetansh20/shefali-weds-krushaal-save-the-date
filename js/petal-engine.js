/* Procedural rose-petal sprites, interactive floral heart (SVG + Canvas + Pointer Events) and ambient floaters. */
(function () {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Symmetrical romantic heart with shallower upper cleft and fuller interior safe zone
  function heartPt(t) {
    const sx = Math.sin(t);
    const hx = 16 * (sx >= 0 ? 1 : -1) * Math.pow(Math.abs(sx), 1.65);
    const hy = 1.18 * (13.5 * Math.cos(t) - 3.0 * Math.cos(2 * t) - 1.0 * Math.cos(3 * t) - 0.4 * Math.cos(4 * t));
    return [hx, hy];
  }

  function makeSprite(tone, px) {
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
    const k1 = rnd(-.12, .12), k2 = rnd(-.1, .1), w = rnd(.5, .64), curl = rnd(.5, .66);
    g.translate(px / 2, px / 2); g.scale(px * .78, px * .78);
    g.shadowColor = 'rgba(72, 10, 32, .25)'; g.shadowBlur = px * .045; g.shadowOffsetY = px * .014;
    g.beginPath(); g.moveTo(0, .5);
    g.bezierCurveTo(-w, .38, -w - .06 + k1, -.2, -.17 + k2, -.5);
    g.quadraticCurveTo(k2 * 2, -curl, .17 + k2, -.5);
    g.bezierCurveTo(w + .06 + k1, -.2, w, .38, 0, .5); g.closePath();
    const pink = tone === 'pink', ivory = Math.random() < .45;
    const gr = g.createRadialGradient(k1, .12, .02, 0, 0, .62);
    if (pink) {
      gr.addColorStop(0, '#fff7fa');
      gr.addColorStop(.55, '#F8C6D6');
      gr.addColorStop(1, '#F3A6BC');
    } else {
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(.6, ivory ? '#FFFDF5' : '#fbf8ef');
      gr.addColorStop(1, '#e8dfd0');
    }
    g.fillStyle = gr; g.fill();
    g.shadowColor = 'transparent'; g.lineWidth = .004;
    g.strokeStyle = pink ? 'rgba(180,61,105,.20)' : 'rgba(120,105,90,.14)';
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, .46); g.quadraticCurveTo(i * .04, 0, i * .075 + k2, -.42); g.stroke(); }
    const hl = g.createLinearGradient(-.3, -.5, .2, .2); hl.addColorStop(0, 'rgba(255,255,255,.78)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.beginPath(); g.ellipse(-.08 + k1, -.2, .22, .3, .3, 0, TAU); g.fill();
    return c;
  }

  const spriteSet = (tone, n) => Array.from({ length: n }, () => makeSprite(tone, 96 * Math.min(2, devicePixelRatio || 1)));
  function inPoly(poly, x, y) {
    let o = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) o = !o;
    }
    return o;
  }

  function sampleHeartUniform(count) {
    const dense = [], cum = [0];
    for (let i = 0; i <= 720; i++) {
      const p = heartPt(i / 720 * TAU);
      dense.push(p);
      if (i > 0) cum.push(cum[i - 1] + Math.hypot(p[0] - dense[i - 1][0], p[1] - dense[i - 1][1]));
    }
    const totalLen = cum[cum.length - 1], out = [];
    for (let k = 0; k < count; k++) {
      const target = (k / count) * totalLen;
      let lo = 0, hi = cum.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < target) lo = mid + 1; else hi = mid; }
      const i0 = Math.max(0, lo - 1), d0 = cum[i0], d1 = cum[lo], f = d1 > d0 ? (target - d0) / (d1 - d0) : 0;
      out.push([dense[i0][0] + (dense[lo][0] - dense[i0][0]) * f, dense[i0][1] + (dense[lo][1] - dense[i0][1]) * f]);
    }
    return out;
  }

  function HeartEngine(wrap, cfg, hooks) {
    const sc = wrap.querySelector('.sparkle-canvas');
    const brc = wrap.querySelector('.border-canvas');
    const pc = wrap.querySelector('.petal-canvas');
    const sx = sc.getContext('2d'), brx = brc.getContext('2d'), px = pc.getContext('2d');
    const heartPathEl = wrap.querySelector('#heartPath');

    // Mix realistic white/ivory rose petals with subtle lily-pink petals
    const sprites = [...spriteSet('ivory', 14), ...spriteSet('pink', 3)];
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4;

    // Precompute vertical bounds of heart curve so SVG & Canvas align identically
    let lobeY = -Infinity, tipY = Infinity;
    for (let i = 0; i < 360; i++) { const [, hy] = heartPt(i / 360 * TAU); if (hy > lobeY) lobeY = hy; if (hy < tipY) tipY = hy; }

    let W, CW, CH, dpr, poly = [], petals = [], stars = [], total = 0, gone = 0, revealed = false, dirty = true, last = null, lastW = 0, R;

    function build() {
      W = wrap.clientWidth; if (!W) return;
      lastW = W; dpr = Math.min(2, devicePixelRatio || 1);
      // Canvases are 150% of W, offset by -25% on both axes
      CW = W * 1.5; CH = W * 1.5;
      [sc, brc, pc].forEach(c => { c.width = CW * dpr; c.height = CH * dpr; });
      R = cfg.brushRadius * (W / 380);

      const s = W * 0.86 / 32;
      const heartH = (lobeY - tipY) * s;
      const yTop = (W - heartH) / 2;
      const toCanvas = (hx, hy) => [0.25 * W + W / 2 + hx * s, 0.25 * W + yTop + (lobeY - hy) * s];

      // Sync SVG path in 400x400 viewBox
      if (heartPathEl) {
        const svgS = 400 * 0.86 / 32, svgH = (lobeY - tipY) * svgS, svgYTop = (400 - svgH) / 2;
        const dPts = [];
        for (let i = 0; i < 120; i++) {
          const [hx, hy] = heartPt(i / 120 * TAU);
          dPts.push((200 + hx * svgS).toFixed(1) + ',' + (svgYTop + (lobeY - hy) * svgS).toFixed(1));
        }
        heartPathEl.setAttribute('d', 'M' + dPts.join('L') + 'Z');
      }

      poly = [];
      for (let i = 0; i < 240; i++) poly.push(toCanvas(...heartPt(i / 240 * TAU)));

      // Layer 5: Permanent floral border strictly along the outer perimeter
      brx.setTransform(1, 0, 0, 1, 0, 0);
      brx.clearRect(0, 0, brc.width, brc.height);
      const cx = CW / 2, cy = CH / 2;
      const rings = [
        [108, 0.020, 0.068], // outer lush perimeter
        [96,  0.009, 0.060], // main rim
        [84,  0.002, 0.050]  // delicate inner-edge trim (never enters text safe zone)
      ];
      for (const [n, offRatio, szRatio] of rings) {
        const ringPts = sampleHeartUniform(n);
        for (let i = 0; i < n; i++) {
          const p0 = ringPts[i], p1 = ringPts[(i + 1) % n];
          const [x, y] = toCanvas(p0[0], p0[1]);
          const [x2, y2] = toCanvas(p1[0], p1[1]);
          let nx = y2 - y, ny = -(x2 - x);
          const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
          // Ensure normal points strictly outward from heart center
          if (nx * (x - cx) + ny * (y - cy) < 0) { nx = -nx; ny = -ny; }
          // Keep the upper cleft crisp and shallow by keeping petals slightly further outward there
          const nearCleft = Math.abs(p0[0]) < 2.8 && p0[1] > 4;
          const o = (offRatio + (nearCleft ? 0.006 : 0)) * W + rnd(-0.004, 0.005) * W;
          const size = W * szRatio * (nearCleft ? 0.85 : 1) * rnd(0.88, 1.16);
          const angle = Math.atan2(ny, nx) + Math.PI / 2 + rnd(-0.55, 0.55);
          drawSprite(brx, sprites[(Math.random() * sprites.length) | 0], x + nx * o, y + ny * o, angle, size, rnd(0.82, 1.12), 1);
        }
      }

      // Layer 4: Subtle champagne-gold sparkling particles placed inside the heart, outside the text safe zone
      const safeLeft = 0.25 * W + 0.14 * W;
      const safeRight = 0.25 * W + 0.86 * W;
      const safeTop = 0.25 * W + 0.16 * W;
      const safeBottom = 0.25 * W + 0.66 * W;
      const innerClip = poly.map(q => [cx + (q[0] - cx) * 0.88, cy + (q[1] - cy) * 0.88]);
      stars = [];
      let guard = 0;
      while (stars.length < 28 && guard < 1200) {
        guard++;
        const x = rnd(CW * 0.22, CW * 0.78), y = rnd(CH * 0.22, CH * 0.78);
        if (!inPoly(innerClip, x, y)) continue;
        // Exclude central text safe zone so sparkles never interfere with text readability
        if (x > safeLeft && x < safeRight && y > safeTop && y < safeBottom) continue;
        stars.push({ x, y, r: rnd(1.3, 3.0), ph: rnd(0, TAU), sp: rnd(0.9, 2.1), gold: Math.random() < 0.78 });
      }

      // Layer 6: Interactive movable petals covering the invitation before revelation
      petals = []; gone = 0;
      if (!revealed) {
        const n = Math.round(Math.max(cfg.count, 580) * (lowEnd ? cfg.lowEndScale : 1));
        const coverPoly = poly.map(q => [cx + (q[0] - cx) * 1.02, cy + (q[1] - cy) * 1.02]);
        const mkPetal = (x, y) => ({
          x, y, vx: 0, vy: 0, rot: rnd(0, TAU), va: 0, fr: rnd(.93, .965),
          size: W * rnd(.078, .128), ay: rnd(.9, 1.28), op: rnd(.95, 1),
          sp: sprites[(Math.random() * sprites.length) | 0], out: false, ph: rnd(0, TAU), delay: 0
        });
        // Stratified jittered grid first so 100% of text is covered with no peeking gaps
        const cols = 18, rows = 16, gx0 = CW * 0.20, gy0 = CH * 0.20, gw = CW * 0.60, gh = CH * 0.60;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = gx0 + (c + rnd(0.15, 0.85)) * (gw / cols);
            const y = gy0 + (r + rnd(0.15, 0.85)) * (gh / rows);
            if (inPoly(coverPoly, x, y)) petals.push(mkPetal(x, y));
          }
        }
        while (petals.length < n) {
          const x = rnd(CW * 0.18, CW * 0.82), y = rnd(CH * 0.18, CH * 0.82);
          if (!inPoly(coverPoly, x, y)) continue;
          petals.push(mkPetal(x, y));
        }
        total = petals.length;
      } else {
        total = 0;
      }
      dirty = true;
    }

    function drawSprite(c, spr, x, y, rot, size, ay, op) {
      const co = Math.cos(rot), si = Math.sin(rot);
      c.globalAlpha = op;
      c.setTransform(co * dpr, si * dpr, -si * dpr, co * dpr, x * dpr, y * dpr);
      c.drawImage(spr, -size / 2, -size * ay / 2, size, size * ay);
    }

    function brushAt(x, y, dx, dy, sp) {
      const g = Math.hypot(dx, dy) || 1, gx = dx / g, gy = dy / g;
      for (const p of petals) {
        if (p.op <= 0) continue;
        const ex = p.x - x, ey = p.y - y, d = Math.hypot(ex, ey);
        if (d < R + p.size * .22) {
          const f = 1 - d / (R + p.size * .22), nx = ex / (d || 1), ny = ey / (d || 1);
          const v = (2.1 + f * 4.2 + Math.min(sp, 40) * .12) * rnd(.7, 1.2);
          p.vx += (nx * .55 + gx * .9) * v;
          p.vy += (ny * .55 + gy * .9) * v;
          p.va += rnd(-.18, .18) * v * .5;
          if (!p.out) { p.out = true; gone++; }
        }
      }
      dirty = true;
      if (!revealed && gone / total >= cfg.revealThreshold) burst();
    }

    function burst() {
      if (revealed) return;
      revealed = true; wrap.classList.add('revealed');
      for (const p of petals) {
        if (!p.out || p.op > 0) {
          const ex = p.x - CW / 2, ey = p.y - CH / 2, d = Math.hypot(ex, ey) || 1;
          p.out = true; p.delay = Math.floor(rnd(0, 32) + d * .1);
          const v = rnd(2.8, 6.4);
          p.vx += ex / d * v + rnd(-1, 1);
          p.vy += ey / d * v - rnd(0, 1.5);
          p.va += rnd(-.12, .12);
        }
      }
      hooks.onReveal && hooks.onReveal();
    }

    function update(t) {
      let live = false;
      for (const p of petals) {
        if (p.op <= 0) continue;
        live = true;
        if (!p.out) continue;
        if (p.delay > 0) { p.delay--; continue; }
        p.x += p.vx; p.y += p.vy; p.vx *= p.fr; p.vy *= p.fr;
        p.rot += p.va; p.va *= .97;
        p.vx += Math.sin(t / 400 + p.ph) * .02; p.vy += .012;
        p.op -= (Math.hypot(p.vx, p.vy) < 1.4 ? .028 : .012) + (revealed ? .012 : 0);
      }
      return live && petals.some(p => p.out && p.op > 0);
    }

    function renderSparkles(t) {
      sx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sx.clearRect(0, 0, CW, CH);
      sx.save();
      sx.beginPath();
      poly.forEach((q, i) => i ? sx.lineTo(q[0], q[1]) : sx.moveTo(q[0], q[1]));
      sx.closePath();
      sx.clip();
      for (const st of stars) {
        const a = revealed || reduce ? .28 + .72 * Math.abs(Math.sin(t / 1000 * st.sp + st.ph)) : .14;
        const r = st.r;
        sx.globalAlpha = a;
        sx.fillStyle = st.gold ? '#D6B66D' : '#FFFDF5';
        sx.beginPath();
        sx.moveTo(st.x, st.y - r * 2);
        sx.quadraticCurveTo(st.x, st.y, st.x + r * 2, st.y);
        sx.quadraticCurveTo(st.x, st.y, st.x, st.y + r * 2);
        sx.quadraticCurveTo(st.x, st.y, st.x - r * 2, st.y);
        sx.quadraticCurveTo(st.x, st.y, st.x, st.y - r * 2);
        sx.fill();
      }
      sx.restore();
      sx.globalAlpha = 1;
    }

    function renderPetals() {
      px.setTransform(1, 0, 0, 1, 0, 0);
      px.clearRect(0, 0, pc.width, pc.height);
      for (const p of petals) {
        if (p.op > 0) drawSprite(px, p.sp, p.x, p.y, p.rot, p.size, p.ay, p.op);
      }
    }

    function loop(t) {
      if (!document.hidden) {
        const moving = update(t);
        if (moving || dirty) {
          renderPetals();
          dirty = moving;
        }
        if (dirty || revealed || reduce) renderSparkles(t);
      }
      requestAnimationFrame(loop);
    }

    const local = e => { const r = pc.getBoundingClientRect(); return [(e.clientX - r.left) * CW / r.width, (e.clientY - r.top) * CH / r.height]; };
    function move(e) {
      const [x, y] = local(e); if (!last) { last = { x, y }; return; }
      const dx = x - last.x, dy = y - last.y, dist = Math.hypot(dx, dy), steps = Math.max(1, Math.ceil(dist / (R * .35)));
      for (let i = 1; i <= steps; i++) brushAt(last.x + dx * i / steps, last.y + dy * i / steps, dx, dy, dist);
      last = { x, y };
    }
    wrap.addEventListener('pointerdown', e => { if (revealed) return; wrap.setPointerCapture(e.pointerId); last = null; move(e); wrap.classList.add('touched'); hooks.onTouch && hooks.onTouch(); });
    wrap.addEventListener('pointermove', e => { if (revealed) return; if (wrap.hasPointerCapture(e.pointerId) || e.pointerType === 'mouse') move(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => wrap.addEventListener(n, () => { last = null; }));
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (wrap.clientWidth !== lastW) build(); }, 150); });
    build(); renderSparkles(0); renderPetals(); requestAnimationFrame(loop);

    return {
      reveal() {
        if (reduce) {
          revealed = true; petals = []; wrap.classList.add('revealed'); dirty = true;
          renderPetals(); renderSparkles(0);
          hooks.onReveal && hooks.onReveal();
        } else {
          petals.forEach(p => { if (!p.out) { p.out = true; } });
          burst();
        }
      }
    };
  }

  function Floaters(canvas, count) {
    const g = canvas.getContext('2d'), sp = [...spriteSet('ivory', 7), ...spriteSet('pink', 4)], list = []; let w, h, dpr, want = count;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = innerWidth; h = innerHeight; canvas.width = w * dpr; canvas.height = h * dpr; };
    const mk = y => ({ x: rnd(0, w), y: y ?? rnd(-h, h), s: rnd(10, 20), vy: rnd(.25, .72), ph: rnd(0, TAU), rot: rnd(0, TAU), va: rnd(-.02, .02), op: rnd(.32, .62), sp: sp[(Math.random() * sp.length) | 0], ay: rnd(.9, 1.2) });
    size(); addEventListener('resize', size);
    (function loop(t) {
      if (!document.hidden && !reduce) {
        while (list.length < want) list.push(mk(-20));
        if (list.length > want) list.length = want;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of list) {
          p.y += p.vy; p.x += Math.sin(t / 1500 + p.ph) * .5; p.rot += p.va;
          if (p.y > h + 30) { p.y = -30; p.x = rnd(0, w); }
          const co = Math.cos(p.rot), si = Math.sin(p.rot);
          g.globalAlpha = p.op;
          g.setTransform(co * dpr, si * dpr, -si * dpr, co * dpr, p.x * dpr, p.y * dpr);
          g.drawImage(p.sp, -p.s / 2, -p.s * p.ay / 2, p.s, p.s * p.ay);
        }
      }
      requestAnimationFrame(loop);
    })(0);
    return { setCount(n) { want = n; } };
  }
  window.PetalEngine = { HeartEngine, Floaters };
})();
