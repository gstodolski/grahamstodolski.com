function init() {
  const cv = document.getElementById('wall'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OLIVE = [[96, 128, 74], [82, 114, 66], [112, 142, 86]], CLAY = [[176, 118, 56], [164, 106, 48], [186, 130, 66], [170, 112, 50]], SPECK = [[148, 148, 86], [160, 158, 98], [136, 140, 78], [150, 150, 90], [142, 116, 62], [62, 104, 70]], GREEN = [[15, 64, 48], [12, 54, 41], [20, 76, 57], [10, 46, 36], [17, 68, 58]], SAGE = [[132, 172, 142], [118, 160, 130], [148, 186, 156], [108, 150, 124]], CREAM = [[247, 238, 212], [240, 229, 198], [252, 245, 224], [234, 221, 188]];
  const WALL = [[238, 237, 230], [15, 74, 55], [176, 118, 56], [132, 172, 142]];
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, css = (c, k = 1) => `rgb(${c.map((v) => Math.min(255, v * k) | 0).join()})`;
  let W, H, R, wide, tw, th, base, letters, cream, gems, tiles, bits, box, raf = 0, sweep = calm ? 1 : 0, last = 0;
  let clean; const glow = [...Array(9)].map(() => []);
  const light = { x: 0, y: 0 }, rest = { x: 0, y: 0 }; let goal = rest;
  const layer = () => { const c = document.createElement('canvas'); c.width = Math.round(W * R); c.height = Math.round(H * R); const q = c.getContext('2d'); q.scale(R, R); return q; };

  // Hand-cut mosaic: courses of glazed strip, broken into uneven pieces
  function course(q, x, y, w, h, set, size, down, keep, long = 1) {
    const n = Math.max(1, Math.round((down ? w : h) / size)), s = (down ? w : h) / n, len = down ? h : w;
    for (let i = 0; i < n; i++) for (let a = -rnd() * size; a < len;) {
      const l = size * (1.1 + rnd() * 1.1) * long, a0 = Math.max(0, a), a1 = Math.min(len, a + l); a += l; if (a1 - a0 < 1.5) continue;
      const j = () => (rnd() - .5) * size * .14, m = size * .075, [px, py, pw, ph] = down ? [x + i * s, y + a0, s, a1 - a0] : [x + a0, y + i * s, a1 - a0, s];
      q.fillStyle = css(set[rnd() * set.length | 0], .93 + rnd() * .14); q.beginPath(); q.moveTo(px + m + j() * .5, py + m + j() * .5); q.lineTo(px + pw - m + j(), py + m); q.lineTo(px + pw - m + j() * .5, py + ph - m); q.lineTo(px + m + j(), py + ph - m + j() * .5); q.fill();
      if (keep) bits.push([px + m, py + m, pw - m * 2, ph - m * 2, (rnd() - .5) * 190, (rnd() - .5) * 150]);
    }
  }
  function frame(q, x, y, w, h, t, set, size) { course(q, x, y, w, t, set, size, false, true); course(q, x, y + h - t, w, t, set, size, false, true); course(q, x, y + t, t, h - t * 2, set, size, true, true); course(q, x + w - t, y + t, t, h - t * 2, set, size, true, true); }
  function squares(q, x, y, w, h, t, ends = true) { const run = (x0, y0, l, down) => { const n = Math.round(l / t), s = l / n; for (let i = 0; i < n; i++) { q.fillStyle = css(CLAY[rnd() * CLAY.length | 0], .95 + rnd() * .1); const a = down ? [x0, y0 + i * s, t, s] : [x0 + i * s, y0, s, t]; q.fillRect(a[0] + .6, a[1] + .6, a[2] - 1.2, a[3] - 1.2); bits.push([a[0] + .6, a[1] + .6, a[2] - 1.2, a[3] - 1.2, (rnd() - .5) * 190, (rnd() - .5) * 150]); } }; run(x, y, w); run(x, y + h - t, w); if (ends) { run(x, y + t, h - t * 2, true); run(x + w - t, y + t, h - t * 2, true); } }
  const grout = (q, x, y, w, h, c) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
  // Station lettering: every stroke is laid as its own rows of tile, the way the setters did it. Units are cap heights.
  const T = .1, K = .168, SF = .074;
  const line = (x0, y0, w0, x1, y1, w1 = w0) => [[x0, y0, w0], [x1, y1, w1]];
  const post = (x, a = 0, b = 1, w = K) => { const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24, e = Math.min(a === 0 ? t : 1, b === 1 ? 1 - t : 1) * (b - a), f = Math.max(0, 1 - e / .17); p.push([x, a + (b - a) * t, w * (1 + .42 * f * f)]); } return p; };
  const foot = (x, l, y = 1) => line(x - l / 2, y ? y - SF / 2 : SF / 2, SF, x + l / 2, y ? y - SF / 2 : SF / 2);
  const curve = (x, y, w, ...seg) => { const p = [[x, y, w]]; for (const [x1, y1, x2, y2, x3, y3, w3] of seg) { const [ax, ay, aw] = p[p.length - 1]; for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t, m = t * t * (3 - 2 * t); p.push([u * u * u * ax + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * ay + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3, aw + (w3 - aw) * m]); } } return p; };
  const round = (cx, from, to) => { const p = []; for (let i = 0; i <= 64; i++) { const a = (from + (to - from) * i / 64) * Math.PI / 180, c = Math.cos(a), w = T + (K - T) * c * c; p.push([cx + (.5 - w / 2) * c, .5 + (.515 - w / 2) * Math.sin(a), w]); } return p; };
  const ABC = {
    G: [1, round(.5, -40, -322), line(.875, .02, .075, .875, .28), post(.86, .58, .97, .15), foot(.84, .34, .6)],
    R: [.9, curve(.2, T / 2, T, [.26, T / 2, .3, T / 2, .37, T / 2, T], [.53, T / 2, .6, .14, .6, .27, K * .94], [.6, .41, .53, .5, .37, .5, T], [.3, .5, .26, .5, .2, .5, T]), line(.37, .5, .15, .71, .94, K), post(.2), foot(.17, .36, 0), foot(.2, .4), foot(.76, .3)],
    A: [.94, line(.44, -.03, .1, .13, .97, .115), line(.23, .7, .08, .68, .7), line(.43, -.03, .12, .76, .97, K), foot(.14, .29), foot(.77, .36)],
    H: [1.04, line(.2, .48, .09, .84, .48), post(.2), post(.84), foot(.2, .39, 0), foot(.2, .39), foot(.84, .39, 0), foot(.84, .39)],
    M: [1.2, line(.21, .02, .115, .16, .97), line(1, .02, .1, .59, .99), line(.22, 0, .15, .58, .99, K), post(1.01), foot(.15, .29, 0), foot(.16, .31), foot(1.05, .3, 0), foot(1.01, .39)],
    S: [.64, curve(.53, .22, .085, [.48, .09, .39, .05, .31, .05, T], [.18, .05, .105, .14, .105, .27, .15], [.105, .43, .22, .455, .32, .5, K], [.43, .55, .545, .58, .545, .73, .15], [.545, .87, .44, .95, .31, .95, T], [.2, .95, .11, .9, .06, .76, .085]), line(.555, .02, .07, .555, .27), line(.045, .73, .07, .045, .98)],
    T: [.76, line(.1, .05, T, .66, .05), line(.1, .03, .085, .035, .23), line(.66, .03, .085, .725, .23), post(.38), foot(.38, .42)],
    O: [1, [...round(.5, -90, 270)]],
    D: [.94, curve(.2, T / 2, T, [.28, T / 2, .34, T / 2, .4, T / 2, T], [.68, T / 2, .855, .22, .855, .5, K], [.855, .78, .68, 1 - T / 2, .4, 1 - T / 2, T], [.34, 1 - T / 2, .28, 1 - T / 2, .2, 1 - T / 2, T]), post(.2), foot(.17, .34, 0), foot(.17, .34)],
    L: [.68, line(.2, .95, T, .6, .95), line(.59, .985, .085, .655, .76), post(.2), foot(.2, .4, 0), foot(.17, .34)],
    K: [.94, line(.75, .03, T, .25, .57), line(.37, .42, .15, .73, .94, K), post(.2), foot(.2, .4, 0), foot(.2, .4), foot(.75, .3, 0), foot(.77, .34)],
    I: [.4, post(.2), foot(.2, .4, 0), foot(.2, .4)],
  };
  const KERN = { RA: .02, TO: -.03, LS: .05, GR: .02, ST: .03 }, GAP = .09, SPACE = .46;
  const measure = (s) => [...s].reduce((x, c, i) => x + (c === ' ' ? SPACE : ABC[c][0] + (i ? GAP + (KERN[s[i - 1] + c] || 0) : 0)), 0);
  function word(s, cap, cx, top, bit) {
    const q = letters, trace = bit * .95; let x = cx - measure(s) * cap / 2; const glyphs = [];
    [...s].forEach((c, i) => { if (c === ' ') { x += SPACE * cap; return; } if (i) x += (GAP + (KERN[s[i - 1] + c] || 0)) * cap; glyphs.push(ABC[c].slice(1).map((st) => prep(st, x, top, cap))); x += ABC[c][0] * cap; });
    // One dark row traces each letter before the field meets it
    for (const st of glyphs.flat()) { ribbon(q, st, trace + .8, '#0a2219'); for (const side of [-1, 1]) lay(q, st, GREEN, bit * 2, (w) => side > 0 ? [w / 2 + .6, w / 2 + trace] : [-w / 2 - trace, -w / 2 - .6], .3); }
    for (const st of glyphs.flat()) ribbon(q, st, .7, '#3a3524');
    for (const st of glyphs.flat()) { ribbon(q, st, 0, '#a8946a'); const n = Math.max(1, Math.round(st.wide / bit)); for (let i = 0; i < n; i++) lay(q, st, CREAM, bit * 1.15, (w) => [-w / 2 + w * i / n, -w / 2 + w * (i + 1) / n], bit * .07, true); }
  }
  function prep(p, x, y, cap) { const a = p.map(([u, v, w]) => [x + u * cap, y + v * cap, w * cap]), at = [0]; for (let i = 1; i < a.length; i++) at.push(at[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])); return { a, at, len: at[at.length - 1], wide: Math.max(...a.map((v) => v[2]).filter((_, i) => a.length < 20 || (i > 5 && i < a.length - 6))) }; }
  function spot(st, s) { const { a, at } = st; let i = 1; while (i < a.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), A = a[i - 1], B = a[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t, -(B[1] - A[1]) / l, (B[0] - A[0]) / l]; }
  function ribbon(q, st, grow, color) { const n = Math.max(2, Math.ceil(st.len / 2)), L = [], M = []; for (let i = 0; i <= n; i++) { const [x, y, w, nx, ny] = spot(st, -grow + (st.len + grow * 2) * i / n), h = w / 2 + grow; L.push([x + nx * h, y + ny * h]); M.push([x - nx * h, y - ny * h]); } q.fillStyle = color; q.beginPath(); [...L, ...M.reverse()].forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.fill(); }
  function lay(q, st, set, size, across, gap, keep) {
    const n = Math.max(1, Math.round(st.len / size)), cut = [0]; for (let i = 1; i < n; i++) cut.push((i + (rnd() - .5) * .45) * st.len / n); cut.push(st.len);
    for (let i = 0; i < n; i++) { const A = spot(st, cut[i] + gap), B = spot(st, cut[i + 1] - gap), [a0, a1] = across(A[2]), [b0, b1] = across(B[2]), pt = (P, d) => [P[0] + P[3] * d, P[1] + P[4] * d], k = [pt(A, a0 + gap), pt(B, b0 + gap), pt(B, b1 - gap), pt(A, a1 - gap)]; q.fillStyle = css(set[rnd() * set.length | 0], .94 + rnd() * .1); q.beginPath(); k.forEach(([x, y], j) => j ? q.lineTo(x, y) : q.moveTo(x, y)); q.fill(); if (keep) cream.push([k, (A[0] + B[0]) / 2 + (rnd() - .5) * 150, (A[1] + B[1]) / 2 + (rnd() - .5) * 110]); }
  }
  // Vickers-style stepped lozenge, set flush into the band
  // Lozenges go on the top layer with the lettering, so the light on the band never washes them out
  function motif(q, cx, y, h, t) {
    const n = Math.max(5, Math.round(h / t) | 1), s = h / n, m = (n - 1) / 2, set = [CREAM, CLAY, GREEN, SPECK];
    for (let d = -3; d <= 3; d++) { const c = Math.abs(d), X = cx + d * h * .98, ring = m - (c === 0 ? 0 : c === 1 ? m * .36 : m * .66); if (c > 2) continue;
      for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const k = Math.abs(i) + Math.abs(j); if (k > ring + .2) continue; const e = ring - k, col = c ? (e < 1 ? GREEN : CLAY) : e < 1 ? GREEN : e < 2.1 ? CLAY : e < 3.1 ? GREEN : CREAM; const px = X + (i - .5) * s, py = y + (j + m) * s; q.fillStyle = '#23382c'; q.fillRect(px - .3, py - .3, s + .6, s + .6); q.fillStyle = css(col[rnd() * col.length | 0], .95 + rnd() * .1); q.fillRect(px + .35, py + .35, s - .7, s - .7); const gem = [px + .35, py + .35, s - .7, s - .7, (rnd() - .5) * 40, (rnd() - .5) * 40]; if (col !== GREEN) gems.push(gem); }
    }
  }
  function layout() {
    const nw = cv.clientWidth; if (!nw) return; wide = nw;
    // Big screens draw the same wall, magnified by --u from the stylesheet
    const u = parseFloat(getComputedStyle(cv).getPropertyValue('--u')) || 1; W = nw / u; R = Math.min(devicePixelRatio || 1, 2) * u; seed = 5; bits = []; cream = []; gems = [];
    const phone = W < 700, pad = W <= 640 ? 20 : 32, w = Math.min(1184, W) - pad * 2, x0 = (W - w) / 2, cols = phone ? 7 : Math.max(8, Math.round(w / 80)); tw = w / cols; th = tw / 2;
    const band = phone ? 44 : 66, above = phone ? 2 : 2, below = phone ? 2 : 3, k = phone ? .62 : 1, bit = phone ? 4.6 : 7, tile = phone ? 11 : 17, edge = tile + (phone ? 8 : 13);
    const lines = phone ? ['GRAHAM', 'STODOLSKI'] : ['GRAHAM STODOLSKI'], cap = (w - edge * 2 - (phone ? 20 : 48)) / Math.max(...lines.map(measure)), lead = cap * 1.34, block = cap + lead * (lines.length - 1), rows = Math.ceil((block + edge * 2 + cap * .36) / th);
    H = Math.round(band + th * (above + rows + below) + 10 * k); cv.style.height = H * u + 'px'; cv.width = Math.round(W * R); cv.height = Math.round(H * R);
    letters = layer(); const old = tiles, q = base = layer(); tiles = []; grout(q, 0, 0, W, H, '#cdc9bc');
    const first = Math.floor(-x0 / tw) - 1, nr = above + rows + below; box = [x0, band + th * above, w, th * rows];
    for (let r = 0, i = 0; r < nr; r++) for (let c = first; c * tw + x0 < W + tw; c++, i++) { const x = x0 + (c - (r % 2) / 2) * tw, y = band + r * th; tiles.push({ x, y, k: .982 + rnd() * .03, nx: (rnd() - .5) * 230, ny: (rnd() - .5) * 170, v: old && old[i] && old.length ? old[i].v : 0, t: 0 }); }
    tiles.forEach((t) => face(q, t, 1));
    // Band along the top, with stepped lozenges set into it
    grout(q, 0, 0, W, band, '#3c3a2c'); const b = 11 * k, o = 5 * k; squares(q, 0, 0, W, band, b, false); course(q, 0, b, W, o, GREEN, o, false, true); course(q, 0, band - b - o, W, o, GREEN, o, false, true); course(q, 0, b + o, W, band - (b + o) * 2, SAGE, bit, false, true);
    const step = w / (phone ? 2 : u > 1 ? 3 : 4); for (let x = x0 + step / 2 - Math.ceil(x0 / step + 1) * step; x < W + step; x += step) motif(letters, x, b + o, band - (b + o) * 2, bit * .72);
    // On a strip this thin the light should read as one smooth pool, not scattered sparkle
    for (const t of bits) { t[4] *= .2; t[5] *= .2; }
    // The name tablet: square tile frame, a speckled olive line, then thin courses of green
    const [bx, by, bw, bh] = box, e = edge - tile, o1 = e * .3; shadow(q, bx, by, bw, bh); grout(q, bx, by, bw, bh, '#4a3a20'); squares(q, bx, by, bw, bh, tile);
    grout(q, bx + tile, by + tile, bw - tile * 2, bh - tile * 2, '#0d241b'); frame(q, bx + tile, by + tile, bw - tile * 2, bh - tile * 2, o1, GREEN, o1); frame(q, bx + tile + o1, by + tile + o1, bw - (tile + o1) * 2, bh - (tile + o1) * 2, e - o1, SPECK, (e - o1) / 2);
    course(q, bx + edge, by + edge, bw - edge * 2, bh - edge * 2, GREEN, phone ? 3.4 : 4.6, false, true, 1.6);
    lines.forEach((s, i) => word(s, cap, bx + bw / 2, by + (bh - block) / 2 + i * lead, phone ? 3 : 4.6)); q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(letters.canvas, 0, 0); q.restore();
    course(q, 0, H - 10 * k, W, 10 * k, GREEN, 5 * k, false, true);
    rest.x = W * .66; rest.y = band + th * 1.5; if (goal === rest) { light.x = rest.x; light.y = rest.y; } draw(); wake();
  }
  function shadow(q, x, y, w, h) { q.save(); q.shadowColor = 'rgba(60,50,30,.35)'; q.shadowBlur = 5; q.shadowOffsetY = 2; q.fillStyle = '#222'; q.fillRect(x, y, w, h); q.restore(); }
  function face(q, t, s, v = t.v) {
    const m = Math.max(.5, th * .022), x = t.x + m, y = t.y + m, w = tw - m * 2, h = th - m * 2, hh = h * s, yy = y + (h - hh) / 2; if (s < 1) { q.fillStyle = '#cdc9bc'; q.fillRect(t.x, t.y, tw, th); } if (hh < .5) return;
    q.fillStyle = css(WALL[v], t.k); q.beginPath(); q.roundRect(x, yy, w, hh, Math.min(2, hh / 2)); q.fill();
    q.fillStyle = v ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.75)'; q.fillRect(x + 1.5, yy + .5, w - 3, Math.min(1.2, hh)); q.fillStyle = 'rgba(70,58,30,.13)'; q.fillRect(x + 1.5, yy + hh - 1.3, w - 3, Math.min(1.2, hh));
  }
  const inBox = (x, y) => x > box[0] && x < box[0] + box[2] && y > box[1] && y < box[1] + box[3];
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base.canvas, 0, 0); g.setTransform(R, 0, 0, R, 0, 0);
    // Every tile sits at a slightly different angle, so each one catches the light on its own
    const S = Math.max(120, W * .13), shine = (x, y) => { const d = ((x - light.x) ** 2 + ((y - light.y) * 1.25) ** 2) / (2 * S * S); return d > 5 ? 0 : Math.exp(-d); };
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(box[0], box[1], box[2], box[3]); const top = tiles[0].y; if (clean) for (const p of clean.keep) if (p[3] > top) g.rect(p[0], top, p[2], p[3] - top); g.clip('evenodd'); const m = Math.max(.5, th * .022);
    for (const t of tiles) { const a = shine(t.x + tw / 2 + t.nx, t.y + th / 2 + t.ny); if (a < .03) continue; const gr = g.createLinearGradient(t.x, t.y, t.x + tw, t.y + th), s = t.v ? .5 : .95; gr.addColorStop(0, `rgba(255,253,244,${a * s})`); gr.addColorStop(.5, `rgba(255,253,244,${a * s * .55})`); gr.addColorStop(1, `rgba(255,253,244,${a * s * .85})`); g.fillStyle = gr; g.fillRect(t.x + m, Math.max(top, t.y + m), tw - m * 2, th - m * 2); }
    g.restore(); g.save(); g.globalCompositeOperation = 'soft-light'; const far = S * 2.3; g.fillStyle = '#fff8dc';
    const lit = (list, k) => { for (let lv = 1; lv < 9; lv++) glow[lv].length = 0;
      for (const b of list) { if (Math.abs(b[0] + b[4] - light.x) > far) continue; const lv = Math.round(shine(b[0] + b[4], b[1] + b[5]) * 8); if (lv) glow[lv].push(b); }
      for (let lv = 1; lv < 9; lv++) { g.globalAlpha = lv * k; g.beginPath(); for (const b of glow[lv]) g.rect(b[0], b[1], b[2], b[3]); g.fill(); } };
    lit(bits, .1);
    g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(letters.canvas, 0, 0); g.setTransform(R, 0, 0, R, 0, 0); g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = '#fff8dc'; lit(gems, .08); g.restore(); g.save(); g.fillStyle = '#fffdf2'; for (let lv = 1; lv < 9; lv++) glow[lv].length = 0;
    for (const c of cream) { if (Math.abs(c[1] - light.x) > far) continue; const lv = Math.round(shine(c[1], c[2]) * 8); if (lv) glow[lv].push(c[0]); }
    for (let lv = 1; lv < 9; lv++) { g.globalAlpha = lv * .085; g.beginPath(); for (const k of glow[lv]) { g.moveTo(k[0][0], k[0][1]); g.lineTo(k[1][0], k[1][1]); g.lineTo(k[2][0], k[2][1]); g.lineTo(k[3][0], k[3][1]); g.closePath(); } g.fill(); } g.restore();
  }
  function step(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let busy = false;
    if (sweep < 1) { sweep = Math.min(1, sweep + dt / 1.9); const s = 1 - (1 - sweep) ** 2; light.x = -W * .25 + (rest.x + W * .25) * s; light.y = rest.y + 40 * (1 - s); busy = true; }
    else { const dx = goal.x - light.x, dy = goal.y - light.y, r = calm ? 1 : Math.min(1, dt * 9); light.x += dx * r; light.y += dy * r; if (Math.abs(dx) + Math.abs(dy) > .6) busy = true; }
    for (const t of tiles) if (t.t) { const p = (now - t.t) / 320; if (p >= 1) { t.t = 0; face(base, t, .999); } else { face(base, t, Math.max(.02, Math.abs(1 - 2 * p)), p < .5 ? t.was : t.v); busy = true; } patch(t); }
    draw(); if (busy) wake();
  }
  // Redraw whatever overlaps a tile that just turned over
  function patch(t) { if (!clean) return; const q = base; q.save(); q.beginPath(); q.rect(...box); for (const p of clean.keep) q.rect(...p); q.clip(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(clean.img, 0, 0); q.restore(); }
  function snap() { const c = document.createElement('canvas'); c.width = base.canvas.width; c.height = base.canvas.height; c.getContext('2d').drawImage(base.canvas, 0, 0); const keep = [[0, 0, W, tiles[0].y], [0, H - 10, W, 10]]; clean = { img: c, keep }; }
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  const hit = (p) => inBox(p.x, p.y) || clean.keep.some((k) => p.x > k[0] && p.x < k[0] + k[2] && p.y > k[1] && p.y < k[1] + k[3]) ? null : tiles.find((t) => p.x >= t.x && p.x < t.x + tw && p.y >= t.y && p.y < t.y + th);
  cv.onpointermove = (e) => { if (!clean) return; goal = pos(e); sweep = 1; cv.style.cursor = hit(goal) ? 'pointer' : 'default'; wake(); };
  cv.onpointerleave = () => { goal = rest; wake(); };
  cv.onclick = (e) => { if (!clean) return; const t = hit(pos(e)); if (!t || t.t) return; t.was = t.v; t.v = (t.v + 1) % WALL.length; if (calm) { face(base, t, .999); patch(t); } else t.t = performance.now(); wake(); };
  const full = () => { clean = null; layout(); if (W) { snap(); draw(); } };
  const ro = new ResizeObserver(() => { if (cv.clientWidth !== wide) full(); });
  ro.observe(cv);
  return () => { ro.disconnect(); cancelAnimationFrame(raf); };
}
init();
