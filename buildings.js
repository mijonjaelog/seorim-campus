/* 건물: 벽에 개구부를 내고 그 안쪽에 창·출입구·실내를 넣는다 */
window.CampusBuildings = function (ctx) {
  "use strict";
  const T = THREE, { scene, B, F, D, mat, rnd, tree, sign, crest, labelY } = ctx;
  const doors = [];                                   // 출입구 앞에는 관목을 심지 않는다
  const ROT = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

  /* 벽면 좌표 → 세계 좌표. side: 0 앞 1 뒤 2 오른쪽 3 왼쪽, out: 벽면에서 튀어나온 정도 */
  function at(b, side, u, out) {
    const [x, z] = b.pos, [w, d] = b.size;
    return side === 0 ? [x + u, z + d / 2 + out] : side === 1 ? [x - u, z - d / 2 - out] : side === 2 ? [x + w / 2 + out, z - u] : [x - w / 2 - out, z + u];
  }
  const len = (b, side) => side < 2 ? b.size[0] : b.size[1];
  function put(b, side, name, u, y, lu, h, out, t) {
    const p = at(b, side, u, out - t / 2);
    side < 2 ? B.box(name, p[0], (b.y || 0) + y, p[1], lu, h, t) : B.box(name, p[0], (b.y || 0) + y, p[1], t, h, lu);
  }

  /* 구멍 뚫린 벽. holes: [u0, u1, y0, y1] */
  function skin(b, side, name, u0, u1, y0, y1, holes, t, out) {
    t = t || 0.7; out = out || 0;
    const L = len(b, side) / 2 - 0.03; u0 = Math.max(u0, -L); u1 = Math.min(u1, L);
    const hs = (holes || []).filter(h => h[0] < u1 && h[1] > u0 && h[2] < y1 && h[3] > y0);
    const ys = [...new Set([y0, y1, ...hs.flatMap(h => [h[2], h[3]])])].filter(y => y >= y0 && y <= y1).sort((a, c) => a - c);
    let open = new Map();
    const flush = (k, s, e) => { const [a, c] = k.split("|").map(Number); put(b, side, name, (a + c) / 2, s, c - a, e - s, out, t); };
    for (let i = 0; i < ys.length - 1; i++) {
      const m = (ys[i] + ys[i + 1]) / 2, cut = hs.filter(h => h[2] < m && h[3] > m).sort((a, c) => a[0] - c[0]), next = new Map();
      let a = u0; const seg = (p, q) => { if (q - p > 0.01) { const k = p + "|" + q; next.set(k, open.has(k) ? open.get(k) : ys[i]); } };
      cut.forEach(h => { seg(a, Math.min(h[0], u1)); a = Math.max(a, h[1]); }); seg(a, u1);
      open.forEach((s, k) => { if (!next.has(k)) flush(k, s, ys[i]); });
      open = next;
    }
    open.forEach((s, k) => flush(k, s, y1));
  }
  const core = b => { const [x, z] = b.pos, [w, d, h] = b.size; B.box("concrete", x, b.y || 0, z, w - 1.9, h, d - 1.9); };

  /* ---------- 유리 너머 실내 그림 ---------- */
  const cache = {};
  function interiorMat(kind, w, h, v) {
    const key = [kind, w.toFixed(1), h.toFixed(1), v].join();
    if (cache[key]) return cache[key];
    const k = Math.min(56, 1500 / w), c = document.createElement("canvas"), W = c.width = Math.round(w * k), H = c.height = Math.round(h * k), g = c.getContext("2d");
    const r = (x, y, a, e, f) => { g.fillStyle = f; g.fillRect(x * k, H - (y + e) * k, a * k, e * k); };     // 미터 단위, 아래가 0
    const storeys = kind === "hall" ? 3 : 1, fh = h / storeys;
    const wallC = { studio: ["#8d7350", "#c9a873"], hall: ["#4b4436", "#a88a58"], lobby: ["#7d6238", "#d9ae68"], kitchen: ["#6e7270", "#c6c8c0"], cafe: ["#80633f", "#d2aa70"], books: ["#5c4a35", "#b8935e"], reading: ["#8a7454", "#dcc596"], gym: ["#7a6b50", "#cdb68a"] }[kind];
    for (let s = 0; s < storeys; s++) {
      const y = s * fh, q = g.createLinearGradient(0, H - y * k, 0, H - (y + fh) * k); q.addColorStop(0, wallC[0]); q.addColorStop(1, wallC[1]); g.fillStyle = q; g.fillRect(0, H - (y + fh) * k, W, fh * k);
      r(0, y, w, fh * 0.1, "rgba(50,38,26,.6)");
      for (let x = 0.6 + rnd(); x < w; x += 2.6 + rnd()) { g.save(); g.shadowColor = "#ffe2a8"; g.shadowBlur = 12; r(x, y + fh * (0.84 + rnd() * 0.05), 1.5, 0.09, "#fff3d2"); r(x + 0.4, y + fh * 0.74, 1, 0.06, "#ffe9bd"); g.restore(); }
      for (let x = 2 + rnd() * 2; x < w; x += 5 + rnd() * 3) r(x, y, 0.35, fh, "rgba(60,46,32,.45)");
      if (storeys > 1) r(0, y + fh - 0.35, w, 0.35, "#2b302f");
      if (kind === "studio") for (let x = 0.5 + rnd() * 0.5; x < w - 1; x += 1.7 + rnd() * 0.7) {
        const e = 0.95 + rnd() * 0.35, top = 1.1 + rnd() * 0.25;
        g.strokeStyle = "#b9874e"; g.lineWidth = 0.09 * k; g.beginPath(); g.moveTo((x + 0.05) * k, H - 0.1 * k); g.lineTo((x + e * 0.5) * k, H - (top + 1.4) * k); g.lineTo((x + e - 0.05) * k, H - 0.1 * k); g.stroke();
        r(x, top - 0.12, e, 0.1, "#a8763f"); r(x + 0.05, top, e - 0.1, 1.15, "#f2ece0");
        const art = ["#6c86a8", "#b7604a", "#d3a64a", "#5e7d63", "#8a6a94"]; r(x + 0.18, top + 0.14, e - 0.36, 0.87, art[Math.floor(rnd() * 5)]); r(x + 0.25, top + 0.2, (e - 0.5) * 0.7, 0.4, art[Math.floor(rnd() * 5)]);
      }
      if (kind === "books") for (let x = 0.3; x < w - 1; x += 1.9) { r(x, y, 1.6, fh * 0.62, "#4a3423"); for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) r(x + 0.08 + i * 0.135, y + 0.1 + j * fh * 0.15, 0.11, fh * 0.1 + rnd() * 0.1, ["#8d4a3a", "#caa66a", "#4f6a74", "#d8cfb8", "#5c6a48"][Math.floor(rnd() * 5)]); }
      if (kind === "reading") {
        for (let x = 0.1; x < w; x += 1.5) { r(x, y + 0.5, 1.4, fh * 0.42, "#6b4f35"); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) r(x + 0.07 + i * 0.14, y + 0.6 + j * fh * 0.135, 0.11, fh * 0.08 + rnd() * 0.08, ["#9a5a44", "#cdae76", "#5a7480", "#e2d8c0", "#66754f"][Math.floor(rnd() * 5)]); }
        for (let x = 0.3 + rnd() * 0.4; x < w - 0.8; x += 1.7) { r(x - 0.1, y + 0.72, 1.35, 0.08, "#e3c79a"); [0.05, 0.65].forEach(k => { r(x + k, y + 0.42, 0.42, 0.62, "#f1ede2"); r(x + k + 0.03, y, 0.05, 0.42, "#4a4640"); r(x + k + 0.34, y, 0.05, 0.42, "#4a4640"); }); }
      }
      if (kind === "kitchen") { r(0, y + 0.1, w, 0.95, "#8f979a"); r(0, y + 1.02, w, 0.1, "#dfe4e4"); for (let x = 0.3 + rnd(); x < w - 1; x += 2.3) { r(x, y + 2.3, 1.7, 0.5, "#aeb6b8"); r(x + 0.5, y + 2.8, 0.6, fh, "#9aa2a4"); r(x + 0.3, y + 1.12, 0.45, 0.32, "#525a5c"); r(x + 1, y + 1.12, 0.35, 0.22, "#b98c4e"); } }
      if (kind === "cafe") for (let x = 0.5; x < w - 1; x += 2.2) { r(x, y + 0.75, 1.3, 0.09, "#d8b98a"); r(x + 0.6, y, 0.1, 0.8, "#3b3a36"); r(x - 0.25, y, 0.38, 0.95, "#8b5a37"); r(x + 1.2, y, 0.38, 0.95, "#8b5a37"); }
      const n = kind === "books" || kind === "gym" ? 0.12 : kind === "studio" ? 0.14 : 0.2;
      for (let x = 0.6; x < w - 0.6; x += 1.1) if (rnd() < n) { const p = y + (kind === "hall" ? 0.35 : 0.05), t = ["#23272c", "#54382c", "#39424e", "#6d655a"][Math.floor(rnd() * 4)]; r(x, p, 0.36, 1.35, t); g.beginPath(); g.arc((x + 0.18) * k, H - (p + 1.52) * k, 0.15 * k, 0, 7); g.fillStyle = "#3a2a20"; g.fill(); }
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return (cache[key] = new T.MeshStandardMaterial({ color: 0x27323a, metalness: 0.4, roughness: 0.08, envMapIntensity: 0.75, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.62 }));
  }
  function interior(b, side, u, y, w, h, out, kind, v) {
    const p = at(b, side, u, out), m = new T.Mesh(new T.PlaneGeometry(w, h), interiorMat(kind, w, h, v || 0));
    m.position.set(p[0], (b.y || 0) + y + h / 2, p[1]); m.rotation.y = ROT[side]; m.receiveShadow = true; scene.add(m);
  }

  /* ---------- 창 ----------
     cols 세로 칸 수, rows 가로살 위치(0~1), kind 실내 그림, deep 벽에서 들어간 깊이 */
  function win(b, side, h, o) {
    o = o || {};
    const [u0, u1, y0, y1] = h, w = u1 - u0, H = y1 - y0, u = (u0 + u1) / 2, deep = o.deep || 0.45, cols = o.cols || 3, bar = o.bar || 0.1, f = -deep + 0.09;
    if (o.kind) interior(b, side, u, y0, w, H, -deep, o.kind, o.v);
    else for (let i = 0; i < cols; i++) put(b, side, rnd() < (o.lit === undefined ? 0.2 : o.lit) ? "glassWarm" : "glass", u0 + (i + 0.5) * w / cols, y0, w / cols, H, -deep, 0.06);
    [[u, y0, w, 0.14], [u, y1 - 0.14, w, 0.14], [u0 + 0.07, y0, 0.14, H], [u1 - 0.07, y0, 0.14, H]].forEach(e => put(b, side, "frame", e[0], e[1], e[2], e[3], f + 0.03, 0.16));
    for (let i = 1; i < cols; i++) put(b, side, "frame", u0 + i * w / cols, y0, (o.heavy && i % o.heavy === 0) ? bar * 2.2 : bar, H, f, 0.14);
    (o.rows || []).forEach(r => put(b, side, "frame", u, y0 + H * r, w, bar, f, 0.14));
    if (o.sill !== false) put(b, side, o.sill || "coping", u, y0 - 0.11, w + 0.24, 0.14, 0.12, deep + 0.12);
  }

  /* 유리 출입구: 바닥까지 열린 구멍 가운데에 여닫이문 두 짝씩 */
  function entrance(b, side, h, o) {
    o = Object.assign({ pairs: 1, canopy: 2.6, kind: "lobby", deep: 0.6, step: true }, o);
    const [u0, u1, y0, y1] = h, u = (u0 + u1) / 2, dh = 2.55, out = -o.deep + 0.12, dw = 1.05;
    win(b, side, h, { cols: o.cols || 4, rows: [(dh + 0.1) / (y1 - y0)], kind: o.kind, deep: o.deep, sill: false });
    const n = o.pairs * 2, span = n * dw;
    put(b, side, "silver", u, y0 + dh, span + 0.3, 0.16, out + 0.06, 0.24);
    for (let i = 0; i <= n; i++) put(b, side, "silver", u - span / 2 + i * dw, y0, i % 2 ? 0.07 : 0.15, dh, out + 0.06, 0.22);
    for (let i = 0; i < n; i++) {
      const c = u - span / 2 + (i + 0.5) * dw, hu = c + (i % 2 ? -1 : 1) * dw * 0.34;
      put(b, side, "silver", c, y0, dw, 0.24, out + 0.04, 0.12); put(b, side, "silver", c, y0 + dh - 0.12, dw, 0.12, out + 0.04, 0.12);
      put(b, side, "silver", hu, y0 + 0.75, 0.06, 0.95, out + 0.2, 0.06);
    }
    if (o.canopy) {
      const cw = (o.cw || u1 - u0 + 1.6);
      put(b, side, "coping", u, y1 + 0.15, cw, 0.42, o.canopy, o.canopy + 0.2); put(b, side, "frame", u, y1 + 0.08, cw - 0.3, 0.08, o.canopy - 0.15, o.canopy);
      for (let i = -1; i <= 1; i++) put(b, side, "lamp", u + i * cw * 0.28, y1 + 0.04, 0.4, 0.05, o.canopy * 0.6, 0.4);
      put(b, side, "silver", u - cw / 2 + 0.5, y1 + 0.57, 0.06, 0.06, o.canopy - 0.4, o.canopy); put(b, side, "silver", u + cw / 2 - 0.5, y1 + 0.57, 0.06, 0.06, o.canopy - 0.4, o.canopy);
    }
    if (o.step) { put(b, side, "granite", u, 0, u1 - u0 + 1.4, 0.2, 2.6, 3.1); put(b, side, "frame", u, 0.2, span, 0.03, 1.5, 1.2); }
    doors.push(at(b, side, u, 2));
  }

  /* 같은 간격으로 창을 내고 구멍 목록을 돌려준다 */
  function grid(b, side, o) {
    const holes = [], n = Math.max(1, Math.round((o.u1 - o.u0) / o.bay)), bw = (o.u1 - o.u0) / n;
    for (let f = o.f0 || 0; f < o.f1; f++) for (let i = 0; i < n; i++) {
      const c = o.u0 + (i + 0.5) * bw, y = o.fh * f + o.sillY;
      if (o.skip && o.skip(c, f)) continue;
      const list = o.pair ? [[c - o.ww / 2 - o.pair / 2, o.ww], [c + o.ww / 2 + o.pair / 2, o.ww]] : [[c, o.ww]];
      list.forEach(([q, ww]) => { const h = [q - ww / 2, q + ww / 2, y, y + o.wh]; holes.push(h); win(b, side, h, o.win); if (o.lintel) put(b, side, "stoneLight", q, y + o.wh, ww + 0.3, 0.22, 0.05, 0.3); });
    }
    return holes;
  }

  /* ---------- 지붕 ---------- */
  function roof(b, name) {
    const [x, z] = b.pos, [w, d, h] = b.size, t = (b.y || 0) + h;
    B.box("roof", x, t - 0.05, z, w - 0.6, 0.2, d - 0.6);
    [[0, d / 2 - 0.25, w, 0.5], [0, -d / 2 + 0.25, w, 0.5], [w / 2 - 0.25, 0, 0.5, d - 1], [-w / 2 + 0.25, 0, 0.5, d - 1]].forEach(e => {
      B.box(name || "stoneLight", x + e[0], t, z + e[1], e[2], 0.8, e[3]);
      B.box("coping", x + e[0], t + 0.8, z + e[1], e[2] + 0.24, 0.16, e[3] + 0.24);
    });
  }
  /* 옥탑: 콘크리트 상자, 금속 두겁, 띠창 */
  function penthouse(b, dx, dz, w, h, d, glassy) {
    const x = b.pos[0] + dx, z = b.pos[1] + dz, t = (b.y || 0) + b.size[2], q = { pos: [x, z], size: [w, d, h], y: t };
    B.box("concrete", x, t, z, w, h, d); B.box("coping", x, t + h, z, w + 0.3, 0.18, d + 0.3); B.box("roof", x, t + h + 0.18, z, w - 0.5, 0.05, d - 0.5);
    if (glassy) [0, 2, 3].forEach(s => { const L = len(q, s) - 0.8; put(q, s, "frame", 0, h * 0.38, L, h * 0.42, 0.06, 0.2); const n = Math.max(2, Math.round(L / 1.6)); for (let i = 0; i < n; i++) put(q, s, "glass", -L / 2 + (i + 0.5) * L / n, h * 0.38 + 0.1, L / n - 0.12, h * 0.42 - 0.2, 0.1, 0.2); });
    else { put(q, 0, "frame", w * 0.2, 0.1, 1, 2, 0.05, 0.1); put(q, 0, "silver", w * 0.2 + 0.32, 1, 0.08, 0.2, 0.1, 0.08); put(q, 0, "frame", -w * 0.22, h * 0.45, 1.2, 0.8, 0.05, 0.1); }
  }
  function plant(b, n) {                             // 실외기와 배관
    const [x, z] = b.pos, [w, d, h] = b.size, t = (b.y || 0) + h;
    for (let i = 0; i < n; i++) {
      const px = x + (rnd() - 0.5) * (w - 6), pz = z + (rnd() - 0.5) * (d - 6);
      B.box("unit", px, t + 0.25, pz, 1.7, 1.1, 1.2); B.box("frame", px, t + 1.35, pz, 1.1, 0.08, 0.9); B.box("silver", px + 1.4, t + 0.2, pz, 1.4, 0.12, 0.12);
      if (i % 2) B.box("unit", px - 1.8, t + 0.2, pz + 1, 0.35, 0.9, 0.35);
    }
    [[0, d / 2 - 1, w - 2.4, 0.06], [0, -d / 2 + 1, w - 2.4, 0.06]].forEach(e => [1.25, 1.7].forEach(k => B.box("silver", x + e[0], t + k, z + e[1], e[2], 0.06, e[3])));
  }
  const pipe = (b, side, u, h) => { put(b, side, "coping", u, 0.3, 0.16, h, 0.2, 0.16); put(b, side, "coping", u, h, 0.34, 0.3, 0.28, 0.3); };
  const plinth = b => { const [w, d] = b.size; B.box("granite", b.pos[0], b.y || 0, b.pos[1], w + 0.16, 0.45, d + 0.16); };
  const each = (b, fn) => [0, 1, 2, 3].forEach(s => fn(s, len(b, s) / 2));

  /* ==================== 01 본관 ==================== */
  {
    const src = F.main, b = { pos: src.pos, size: src.size, y: 3 }, [x, z] = b.pos, [w, d, h] = b.size, y = 3, front = z + d / 2, fh = h / 5, L = w / 2;
    const tz1 = front + 8, tz0 = z - d / 2 - 3;
    B.box("granite", x, 0, (tz0 + tz1) / 2, w + 5, y, tz1 - tz0); B.box("paving", x, y, (tz0 + tz1) / 2, w + 4, 0.08, tz1 - tz0 - 1);
    /* 계단과 난간 */
    for (let i = 0; i < 15; i++) { B.box("granite", x, 0, tz1 + 0.27 + i * 0.54, 22, y - i * 0.2, 0.56); B.box("coping", x, y - i * 0.2 - 0.05, tz1 + 0.51 + i * 0.54, 22, 0.06, 0.08); }
    [-11.6, 11.6].forEach(u => { B.box("granite", x + u, 0, tz1 + 4, 1.1, 2.2, 8.4); B.box("coping", x + u, 2.2, tz1 + 4, 1.3, 0.14, 8.6); });
    const railG = new T.CylinderGeometry(0.05, 0.05, Math.hypot(8.1, 3), 8); railG.rotateX(Math.PI / 2 + Math.atan2(3, 8.1));
    [-10.6, -3.6, 3.6, 10.6].forEach(u => {
      [1, 0.55].forEach(k => { const m = new T.Mesh(railG, mat("silver")); m.position.set(x + u, y / 2 + k, tz1 + 4.05); m.castShadow = true; scene.add(m); });
      for (let i = 0; i < 6; i++) B.box("silver", x + u, y - (i * 3) * 0.2, tz1 + 0.27 + i * 1.62, 0.07, 1, 0.07);
    });
    core(b); plinth(b);
    /* 앞면: 석재 틀 안에 벽돌 판과 창. 맨 위층은 석재, 양 끝은 세로 유리와 벽돌 */
    [-1, 1].forEach(s => {
      const R = (a, c) => s > 0 ? [a, c] : [-c, -a], [a0, a1] = R(11.5, 39);
      const o = { u0: a0, u1: a1, bay: 4.58, fh, sillY: 1.35, ww: 3.3, wh: 1.85, win: { cols: 3, rows: [0.3], deep: 0.55 } };
      const top = grid(b, 0, { ...o, f0: 4, f1: 5, win: { ...o.win, deep: 0.45 } }); skin(b, 0, "stoneLight", a0, a1, fh * 4, h, top);
      const low = grid(b, 0, { ...o, f1: 4 }); skin(b, 0, "brick", a0, a1, 0, fh * 4, low, 0.5, -0.2);
      put(b, 0, "stoneLight", (a0 + a1) / 2, fh * 4 - 0.1, a1 - a0, 0.75, 0.1, 0.8);
      for (let i = 0; i <= 6; i++) put(b, 0, "stoneLight", a0 + i * (a1 - a0) / 6, 0, i % 6 ? 0.72 : 0.5, fh * 4, 0.04, 0.7);
      skin(b, 0, "stoneLight", ...R(39, 41.4), 0, h);
      const g = [...R(41.4, 44.9), 0.9, h - 2]; skin(b, 0, "stoneLight", ...R(41.4, 44.9), 0, h, [g]);
      win(b, 0, g, { cols: 3, rows: [1, 2, 3, 4, 5, 6, 7, 8].map(i => i / 9), lit: 0.1, deep: 0.5 });
      for (let f = 1; f < 5; f++) put(b, 0, "frame", (g[0] + g[1]) / 2, f * fh - 0.35, 3.3, 0.75, -0.3, 0.12);
      skin(b, 0, "brick", ...R(44.9, L), 0, h - 1.2); skin(b, 0, "stoneLight", ...R(44.9, L), h - 1.2, h);
    });
    [1, 2, 3].forEach(s => {
      const e = len(b, s) / 2, o = { u0: -e + 1.2, u1: e - 1.2, bay: 4.6, fh, sillY: 1.35, ww: 3.1, wh: 1.85, win: { cols: 3, rows: [0.3] } };
      const holes = grid(b, s, { ...o, f1: 5 }); skin(b, s, "brick", -e, e, 0, fh * 4, holes); skin(b, s, "stoneLight", -e, e, fh * 4, h, holes); put(b, s, "stoneLight", 0, fh * 4 - 0.1, e * 2, 0.6, 0.1, 0.3);
    });
    roof(b); plant(b, 12);
    [[-40, 0, 9, 3.4, 8, true], [-27, -2, 12, 2.4, 6, true], [30, -2, 14, 2.2, 6, true], [41, 0, 8, 3.6, 8, true], [0, -4, 26, 5.2, 8, false]].forEach(p => penthouse(b, ...p));

    /* 중앙 석재 정면부: 깊이 들어간 대형 유리와 로비 */
    const c = { pos: [x, front + 0.5], size: [24, 7, h + 4], y }, big = [-8.4, 8.4, 7.3, 17.6], lob = [-8.4, 8.4, 0, 5.3];
    B.box("concrete", x, y, front - 1.2, 23, h + 4, 3.4);
    skin(c, 0, "stoneLight", -12, 12, 0, h + 4, [big, lob], 2.2);
    [2, 3].forEach(s => skin(c, s, "stoneLight", -3.5, 3.5, 0, h + 4)); skin(c, 1, "stoneLight", -12, 12, h, h + 4);
    win(c, 0, big, { cols: 11, rows: [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6], kind: "hall", deep: 1.5, bar: 0.11, heavy: 0 });
    put(c, 0, "frame", 0, 10.55, 16.8, 0.5, -1.36, 0.12); put(c, 0, "frame", 0, 14, 16.8, 0.42, -1.36, 0.12);
    entrance(c, 0, lob, { cols: 10, pairs: 3, canopy: 0, deep: 1.9, step: false });
    put(c, 0, "granite", 0, 0, 16.8, 0.1, 0, 1.9);
    /* 캐노피와 원기둥 */
    put(c, 0, "stoneLight", 0, 5.55, 20.6, 1.05, 4.4, 4.6); put(c, 0, "coping", 0, 6.6, 20.9, 0.14, 4.55, 4.8); put(c, 0, "coping", 0, 5.47, 20, 0.08, 4.1, 4.2);
    for (let i = -3; i <= 3; i++) put(c, 0, "lamp", i * 2.6, 5.42, 0.5, 0.06, 2.4, 0.5);
    [-7.2, 7.2].forEach(u => {
      const m = new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 5.5, 24), mat("stoneLight")), k = new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 0.25, 24), mat("granite")), p = at(c, 0, u, 3.1);
      m.position.set(p[0], y + 2.75, p[1]); k.position.set(p[0], y + 0.2, p[1]); [m, k].forEach(q => { q.castShadow = q.receiveShadow = true; scene.add(q); });
    });
    roof(c);
    crest(x, y + 22.1, front + 4.12, 3); sign("서림대학교", "SEORIM UNIVERSITY", x, y + 19.1, front + 4.08, 10, 2.7);
    [-1, 1].forEach(s => {
      for (let i = 0; i < 6; i++) tree(x + s * (17 + i * 5.8), y, tz1 - 3 + (i % 2) * 0.8, 0.72, 4);
      B.box("hedge", x + s * 31, y, tz1 - 1, 36, 0.7, 1.4);
      for (let i = 0; i < 26; i++) { tree(x + s * (13.5 + i * 1.38), y + 0.4, tz1 - 1, 0.27, 3); tree(x + s * (13.5 + i * 1.38), 0.3, tz1 + 1.5, 0.3 + rnd() * 0.08, 3); }
    });
    labelY.main = y + h + 7;
  }

  /* ==================== 02 예술관 ==================== */
  {
    const b = F.arts, [x, z] = b.pos, [w, d, h] = b.size;
    core(b); plinth(b);
    const up = [-3, 12.6, 6.7, 11], dn = [-3, 12.6, 0.55, 4.9], tall = [-17.2, -12.8, 1.4, 10.2], slit = [-6.7, -5.8, 0.6, 10.8], small = [[-20.9, -19.9, 6.6, 10], [-20.9, -19.9, 1.2, 4.6]];
    skin(b, 0, "brick", -23, 14, 0, h, [up, dn, [-3, 12.6, 4.8, 6.8], tall, slit, ...small]);
    skin(b, 0, "stoneLight", -3, 12.6, 4.9, 6.7, [], 0.7, -0.06);
    skin(b, 0, "stoneLight", 14, 23, 0, h);
    const studio = { cols: 7, rows: [0.2, 0.78], kind: "studio", deep: 0.6, bar: 0.11, heavy: 2 };
    win(b, 0, up, studio); win(b, 0, dn, { ...studio, v: 1 });
    win(b, 0, tall, { cols: 3, rows: [0.18, 0.48, 0.52, 0.84], lit: 0.7, deep: 0.55 }); win(b, 0, slit, { cols: 1, rows: [0.25, 0.5, 0.75], lit: 0 }); small.forEach(s => win(b, 0, s, { cols: 1, rows: [0.3], lit: 0 }));
    /* 광장 쪽 옆면: 석재 틀, 위아래 대형 유리, 가운데 출입구 */
    const ru = [-8.4, 6.4, 6.7, 11], rd = [[-8.4, -2.6, 0.55, 4.9], [2.6, 6.4, 0.55, 4.9]], rl = [-2.3, 2.3, 0.14, 3.6];
    skin(b, 2, "stoneLight", -10, 7.6, 0, h, [ru, ...rd, rl]); skin(b, 2, "brick", 7.6, 10, 0, h);
    win(b, 2, ru, { ...studio, v: 2 }); win(b, 2, rd[0], { ...studio, cols: 3, v: 3 }); win(b, 2, rd[1], { ...studio, cols: 2, v: 4 });
    entrance(b, 2, rl, { cols: 4 });
    [1, 3].forEach(s => { const e = len(b, s) / 2; skin(b, s, "brick", -e, e, 0, h, grid(b, s, { u0: -e + 1.5, u1: e - 1.5, bay: 5.4, f1: 2, fh: 6, sillY: 1.6, ww: 3, wh: 2.8, win: { cols: 2, rows: [0.7] } })); });
    roof(b, "brick"); B.box("stoneLight", x + w / 2 - 4.5, h, z + d / 2 - 0.24, 9.02, 0.8, 0.56); B.box("stoneLight", x + w / 2 - 0.24, h, z + 1.2, 0.56, 0.8, 17.5);
    plant(b, 5); [[-17, -5, 5, 3, 4.5, false], [-7.5, -4.5, 9, 2, 6, true], [1, -4, 7, 3, 7, false], [11, -5, 8, 2.4, 6, false]].forEach(p => penthouse(b, ...p));
    sign("예술관", "", x + 17.6, 8.8, z + d / 2 + 0.03, 6, 2);
    labelY.arts = h + 5;
  }

  /* ==================== 03 조리실습관 ==================== */
  {
    const b = F.culinary, [x, z] = b.pos, [w, d, h] = b.size, fh = h / 3;
    core(b); plinth(b);
    [3, 2].forEach(s => {
      const R = (a, c) => s === 3 ? [a, c] : [-c, -a], [a0, a1] = R(-14.6, 21.4), [k0, k1] = R(-22, -14.6), dr = [-1.9, 2.7, 0.14, 3.5];
      const o = { u0: a0, u1: a1, bay: 6, fh, sillY: 0.85, ww: 4.7, wh: 3.75, skip: (c, f) => s === 3 && f === 0 && Math.abs(c - 0.4) < 1 };
      const holes = grid(b, s, { ...o, f1: 1, win: { cols: 3, rows: [0.22, 0.76], kind: "kitchen", deep: 0.7, bar: 0.12 } }).concat(grid(b, s, { ...o, f0: 1, f1: 3, win: { cols: 3, rows: [0.22, 0.76], lit: 0.25, deep: 0.7, bar: 0.12 } }));
      if (s === 3) holes.push(dr);
      skin(b, s, "stoneLight", Math.min(a0, a1), s === 3 ? 22 : a1, 0, h, holes, 0.8); if (s === 2) skin(b, s, "stoneLight", -22, a0, 0, h);
      if (s === 3) entrance(b, 3, dr, { cols: 4, canopy: 3 });
      const bh = grid(b, s, { u0: k0 + 0.8, u1: k1 - 0.8, bay: 5.8, f1: 3, fh, sillY: 1.1, ww: 2.6, wh: 3.2, win: { cols: 2, rows: [0.75] } }); skin(b, s, "brick", k0, k1, 0, h, bh, 0.5, -0.15);
    });
    /* 앞면: 비대칭 창과 옥상으로 솟은 계단탑 */
    const fr = [], add = (h2, o) => { fr.push(h2); win(b, 0, h2, o); };
    for (let f = 0; f < 3; f++) { const y = f * fh; add([-8.6, 0.6, y + 0.85, y + 4.5], { cols: 4, rows: [0.2, 0.8], deep: 0.7, bar: 0.12, kind: "kitchen", v: f + 1 }); add([3.1, 5.9, y + 0.85, y + 4.5], { cols: 2, rows: [0.2, 0.8], deep: 0.6 }); add([8.9, 10.9, y + 0.85, y + 4.5], { cols: 1, rows: [0.2, 0.8], deep: 0.6 }); }
    skin(b, 0, "stoneLight", -13, 13, 0, h, fr, 0.8);
    [2.4, 6.6].forEach(u => put(b, 0, "stoneLight", u, 0, 0.7, h + 0.9, 0.22, 0.4));
    skin(b, 1, "brick", -13, 13, 0, h, grid(b, 1, { u0: -12, u1: 12, bay: 6, f1: 3, fh, sillY: 1.1, ww: 3.4, wh: 3, win: { cols: 2, rows: [0.75] } }));
    roof(b);
    const tw = { pos: [x + 4.5, z + d / 2 - 3.4], size: [6.4, 6.9, 3.4], y: h }; core(tw); each(tw, (s, e) => { const q = s === 0 ? [[-1.4, 1.4, 0.95, 2.5]] : s === 3 ? [[-1, 1, 0.95, 2.5]] : []; skin(tw, s, "stoneLight", -e, e, 0, 3.4, q); q.forEach(k => win(tw, s, k, { cols: 2, lit: 0 })); }); roof(tw);
    [[-2, 5, 8, 3, 7, false], [8.5, -5, 4.5, 2.2, 24, true], [-5, -17, 7, 3.4, 6, false]].forEach(p => penthouse(b, ...p)); plant(b, 6);
    sign("조리실습관", "", x - 4, h + 0.02, z + d / 2 + 0.04, 7.4, 1.3);
    labelY.culinary = h + 5;
  }

  /* ==================== 04 공연·미디어관: 뒤쪽 4층, 앞쪽 3층 벽돌동 ==================== */
  {
    const src = F.media, [x, z] = src.pos, [w, d, h] = src.size;
    const a = { pos: [x, z - 7.5], size: [w, d - 15, h] }, f = { pos: [x - 1, z + d / 2 - 7.5], size: [w - 2, 15, h * 0.78] };
    const side = (b, s, floors, o) => {
      const e = len(b, s) / 2, H = b.size[2], fh = (H - 1.9) / floors, dr = o && o.door;
      const holes = grid(b, s, { u0: -e + 1, u1: e - 1, bay: 4.7, f1: floors, fh, sillY: 0.95, ww: 1.45, wh: Math.min(2.2, fh - 1.35), pair: 0.4, lintel: true, win: { cols: 1, rows: [0.7], lit: 0.18 }, skip: (c, k) => (dr && k === 0 && Math.abs(c - dr) < 4) || (o && o.blank && c > o.blank) });
      if (dr) { const q = [dr - 2.3, dr + 2.3, 0.14, 3.2]; holes.push(q); entrance(b, s, q, { cols: 4 }); }
      skin(b, s, "brick", -e, e, 0, H - 1.8, holes); skin(b, s, "stoneLight", -e, e, H - 1.8, H, [], 0.8, 0.12); put(b, s, "coping", 0, H - 1.95, e * 2 + 0.3, 0.16, 0.24, 0.4);
      const n = Math.round((e * 2 - 2) / 4.7); for (let i = 1; i < n; i += 2) if (!dr || Math.abs(-e + 1 + i * (e * 2 - 2) / n - dr) > 3) pipe(b, s, -e + 1 + i * (e * 2 - 2) / n, H - 2.2);
    };
    [a, f].forEach(b => { core(b); plinth(b); });
    side(a, 0, 4); side(a, 1, 4); side(a, 3, 4); side(a, 2, 4, { door: -13.2 });
    side(f, 0, 3, { blank: 1 }); side(f, 2, 3); side(f, 3, 3);
    roof(a); roof(f); plant(a, 6); plant(f, 2);
    [[-5, -10, 7, 3, 6, false], [4, 2, 8, 2.2, 10, true]].forEach(p => penthouse(a, ...p)); penthouse(f, -5, -1, 5, 2.8, 5, false); penthouse(f, 4, -2, 7, 1.6, 7, true);
    sign("공연·미디어관", "", f.pos[0], f.size[2] - 0.85, z + d / 2 + 0.16, 10, 1.5);
    labelY.media = h + 5;
  }

  /* 부속 건물 공통: 석재 틀과 띠창, 한쪽 끝은 벽돌 계단실 */
  function rear(b, o) {
    const H = b.size[2], fh = (H - 1.3) / b.floors; core(b); plinth(b);
    each(b, (s, e) => {
      const f = s === 0, k = s === 0 || s === 1 ? o.tower || 0 : 0, u0 = s === 1 ? -e + k : -e, u1 = f ? e - k : e, holes = [], dr = f && o.door;
      const g = { u0: u0 + 0.9, u1: u1 - 0.9, bay: o.bay || 4.4, fh, sillY: o.sillY || 1.1, ww: o.ww || 3.7, wh: Math.min(o.wh || 2, fh - 1.4) };
      const lower = f && o.kind; const skip = c => dr !== undefined && f && Math.abs(c - o.doorU) < 3.4;
      holes.push(...grid(b, s, { ...g, f1: 1, skip: dr ? skip : null, sillY: lower ? 0.6 : g.sillY, wh: lower ? fh - 1.1 : g.wh, win: { cols: 3, rows: lower ? [0.75] : [0.3], kind: lower ? o.kind : null, deep: 0.6 } }));
      holes.push(...grid(b, s, { ...g, f0: 1, f1: b.floors, win: { cols: 3, rows: [0.3], deep: 0.5 } }));
      if (dr) { const q = [o.doorU - 2.6, o.doorU + 2.6, 0.14, 3.2]; holes.push(q); entrance(b, s, q, { cols: 4, kind: o.kind || "lobby" }); }
      skin(b, s, o.wall, u0, u1, 0, H - 1.3, holes); skin(b, s, "stoneLight", -e, e, H - 1.3, H, [], 0.8, 0.1);
      for (let i = 1; i < b.floors; i++) put(b, s, o.band, (u0 + u1) / 2, i * fh - 0.1, u1 - u0, 0.5, 0.08, 0.2);
      if (o.pier) { const n = Math.round((g.u1 - g.u0) / g.bay); for (let i = 0; i <= n; i++) { const u = g.u0 + i * (g.u1 - g.u0) / n; if (!dr || Math.abs(u - o.doorU) > 2.9) put(b, s, "stoneLight", u, 0, 0.55, H - 1.3, 0.25, 0.5); } }
      if (k) { const [a, c] = f ? [u1, e] : [-e, u0], m = (a + c) / 2, q = [m - 0.9, m + 0.9, 1.2, H - 2.2]; skin(b, s, "brick", a, c, 0, H - 1.3, [q], 0.8, 0.12); win(b, s, q, { cols: 2, rows: [0.2, 0.4, 0.6, 0.8], lit: 0 }); }
    });
    roof(b);
  }

  /* 새김 창살 */
  function louver(b, side, u, y, w, h) { put(b, side, "frame", u, y, w, h, 0.04, 0.2); for (let i = 1; i < h / 0.24; i++) put(b, side, "concrete", u, y + i * 0.24 - 0.05, w - 0.16, 0.07, 0.1, 0.1); }
  function block(b, dx, dz, w, h, d, vents) {           // 옥상 기계실: 석재 상자와 환기창
    const t = (b.y || 0) + b.size[2], q = { pos: [b.pos[0] + dx, b.pos[1] + dz], size: [w, d, h], y: t };
    B.box("stoneLight", q.pos[0], t, q.pos[1], w, h, d); B.box("coping", q.pos[0], t + h, q.pos[1], w + 0.3, 0.18, d + 0.3); B.box("roof", q.pos[0], t + h + 0.18, q.pos[1], w - 0.5, 0.05, d - 0.5);
    (vents || []).forEach(s => louver(q, s, 0, h * 0.28, len(q, s) * 0.55, h * 0.5));
  }
  const local = (b, x0, x1, z0, z1, h, y) => ({ pos: [b.pos[0] + (x0 + x1) / 2, b.pos[1] + (z0 + z1) / 2], size: [x1 - x0, z1 - z0, h], y: y || 0 });
  function mesh(g, name, x, y, z) { const m = new T.Mesh(g, mat(name)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }
  function rail(x, z, len, y0, y1, along) {             // 기울어진 난간. along: "x" 또는 "z"
    [1, 0.55].forEach(k => { const m = mesh(new T.CylinderGeometry(0.04, 0.04, Math.hypot(len, y1 - y0), 8), "silver", x, (y0 + y1) / 2 + k, z), a = Math.atan2(y1 - y0, len); along === "x" ? (m.rotation.z = -Math.PI / 2 + a) : (m.rotation.x = Math.PI / 2 - a); });
    const n = Math.max(1, Math.round(len / 1.6)); for (let i = 0; i <= n; i++) { const t = i / n - 0.5, y = y0 + (y1 - y0) * (t + 0.5); B.box("silver", x + (along === "x" ? t * len : 0), y, z + (along === "x" ? 0 : t * len), 0.06, 1, 0.06); }
  }
  function bench(x, z, rot) { B.box("wood", x, 0.5, z, 2.6, 0.12, 0.6, rot); B.box("wood", x - Math.sin(rot) * 0.32, 0.72, z - Math.cos(rot) * 0.32, 2.6, 0.42, 0.08, rot); [-1, 1].forEach(s => B.box("frame", x + Math.cos(rot) * s * 1.15, 0.1, z - Math.sin(rot) * s * 1.15, 0.1, 0.5, 0.62, rot)); }
  function bollard(x, z) { B.box("frame", x, 0, z, 0.2, 1, 0.2); B.box("lamp", x, 0.78, z, 0.22, 0.14, 0.22); }
  function board(b, side, u, y, w, n) {                 // 게시판과 포스터
    put(b, side, "frame", u, y, w, 1.6, 0.14, 0.14); put(b, side, "white", u, y + 0.1, w - 0.2, 1.24, 0.16, 0.1);
    for (let i = 0; i < n; i++) put(b, side, ["navy", "pink", "gold", "purple", "turf"][i % 5], u - w / 2 + (i + 0.5) * w / n, y + 0.25 + (i % 2) * 0.08, w / n - 0.22, 0.85, 0.18, 0.06);
  }

  /* ==================== 05 학생회관: 낮은 식당동 + 돌출 현관 + 긴 3층동 ==================== */
  {
    const b = F.union, [x, z] = b.pos, front = z + b.size[1] / 2, y0 = 0.45;
    const A = local(b, -18, -6, -9, 9, 5.4), up = local(b, -17, -6, -8.5, 2.5, 3, 5.4), C = local(b, -6, 4.4, -9, 6, 12.8), E = local(b, 4.4, 18, -9, 7.5, 12);
    [A, up, C, E].forEach(core); [A, C, E].forEach(plinth);
    /* 식당동: 바닥부터 천장까지 큰 유리, 옆면의 좁은 창과 환기창 */
    const cafe = [-3, 4, 0.55, 4.4]; skin(A, 0, "brick", -6, 6, 0, 5.4, [cafe]);
    win(A, 0, cafe, { cols: 7, rows: [0.7], kind: "cafe", deep: 0.7, bar: 0.11 });
    for (let i = 0; i < 7; i++) put(A, 0, "blind", -2.5 + i, 3.62, 0.86, 0.62, -0.58, 0.05);
    const slit = [-1.5, -0.5, 0.6, 4.2], sg = [2.4, 6.2, 0.6, 4.2]; skin(A, 3, "brick", -9, 9, 0, 5.4, [slit, sg]); win(A, 3, slit, { cols: 1, rows: [0.3], lit: 0 }); win(A, 3, sg, { cols: 3, rows: [0.7], kind: "cafe", v: 1 }); louver(A, 3, 7.4, 0.6, 0.8, 3.6);
    skin(A, 2, "brick", -9, 9, 0, 5.4); skin(A, 1, "brick", -6, 6, 0, 5.4, grid(A, 1, { u0: -5, u1: 5, bay: 3.4, f1: 1, fh: 5, sillY: 1.4, ww: 2.2, wh: 2, win: { cols: 2, rows: [0.3] } })); roof(A, "brick");
    /* 식당동 위 고창층 */
    each(up, (s, e) => { const h = [-e + 0.5, e - 0.5, 1.1, 2.5], on = s !== 2; skin(up, s, "stoneLight", -e, e, 0, 3, on ? [h] : []); if (on) win(up, s, h, { cols: Math.round(e * 2 / 1.3), lit: 0, sill: false }); }); roof(up);
    /* 현관동 */
    const lob = [-4.1, 4.1, y0, 4.2], big = [-0.6, 4.5, 6.9, 10.9], sl = [-6.2, -5.4, 7.2, 10.4];
    skin(C, 0, "brick", -5.2, 5.2, 0, 12.8, [lob, big]); win(C, 0, big, { cols: 4, rows: [0.3, 0.72], lit: 0, deep: 0.5, heavy: 2 });
    entrance(C, 0, lob, { cols: 8, pairs: 2, canopy: 0, deep: 0.7, step: false });
    skin(C, 3, "brick", -7.5, 7.5, 5.4, 12.8, [[4.6, 5.5, 7.4, 10.6]]); win(C, 3, [4.6, 5.5, 7.4, 10.6], { cols: 1, rows: [0.3], lit: 0 });
    skin(C, 2, "brick", -7.5, 7.5, 0, 12.8); skin(C, 1, "brick", -5.2, 5.2, 0, 12.8, grid(C, 1, { u0: -4.6, u1: 4.6, bay: 3, f1: 3, fh: 3.9, sillY: 1.3, ww: 1.8, wh: 2, win: { cols: 2, rows: [0.3] } })); roof(C, "brick");
    /* 석재 처마와 이름, 아래쪽 등 */
    const K = local(b, -5.9, 7.2, 5.5, 9.9, 2.1, 4.35); B.box("stoneLight", K.pos[0], 4.35, K.pos[1], 13.1, 2.1, 4.4); B.box("coping", K.pos[0], 6.45, K.pos[1], 13.2, 0.16, 4.6); B.box("coping", K.pos[0], 4.28, K.pos[1], 12.8, 0.08, 4.1);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) B.box("lamp", x - 4.6 + i * 2, 4.24, z + 7 + k * 1.7, 0.28, 0.05, 0.28);
    B.box("brick", x + 5.9, 0, z + 8.1, 1.9, 4.3, 1.8);
    /* 긴 3층동: 석재 모서리와 윗띠, 벽돌 기둥 사이 창, 끝은 벽돌 */
    const g = { bay: 2.6, f1: 3, fh: 3.5, sillY: 1.1, ww: 1.75, wh: 2, win: { cols: 2, rows: [0.3], deep: 0.45, lit: 0.12 } }, hs = grid(E, 0, { ...g, u0: -5.3, u1: 5.1 }), endW = [[5.6, 6.3, 1.1, 3.1], [5.6, 6.3, 4.6, 6.6], [5.6, 6.3, 8.1, 10.1]];
    endW.forEach(q => win(E, 0, q, { cols: 1, rows: [0.3], lit: 0 }));
    skin(E, 0, "brick", -5.3, 5.1, 0, 10.3, hs); skin(E, 0, "stoneLight", -6.8, -5.3, 0, 12, [], 0.8, 0.14); skin(E, 0, "stoneLight", -5.3, 5.1, 10.3, 12, [], 0.8, 0.14); skin(E, 0, "brick", 5.1, 6.8, 0, 12, endW, 0.7, 0.14);
    [3.5, 7].forEach(y => put(E, 0, "stoneLight", -0.1, y + 0.62, 10.4, 0.22, 0.05, 0.2));
    [1, 2].forEach(s => { const e = len(E, s) / 2, q = grid(E, s, { ...g, u0: -e + 1, u1: e - 1, bay: 3 }); skin(E, s, "brick", -e, e, 0, 10.3, q); skin(E, s, "stoneLight", -e, e, 10.3, 12, [], 0.8, 0.12); });
    skin(E, 3, "stoneLight", 7, 8.2, 0, 12); roof(E);
    block(C, -1.8, -2, 5, 2.2, 6, [0, 3]); block(C, 1.6, -4.4, 4, 3.2, 4.5, []); block(E, 4.6, -3, 3.4, 1.9, 4, []); block(E, -4.4, -3.6, 4, 1.8, 6, [3]); plant(E, 3);
    /* 현관 앞 계단, 경사로, 난간, 게시판 */
    B.box("granite", x + 1, 0, z + 8.1, 14, y0, 4.2); for (let i = 0; i < 2; i++) B.box("granite", x + 1 + i * 0.25, 0, z + 10.4 + i * 0.5, 14 + i * 0.5, y0 - 0.15 * (i + 1), 0.5);
    [-2.6, 2.6].forEach(u => rail(x + u, z + 10.4, 1.4, y0, 0.02, "z"));
    const ramp = mesh(new T.BoxGeometry(8, 0.3, 1.6), "granite", x - 10, 0.09, z + 10); ramp.rotation.z = Math.atan2(y0, 8); [9.3, 10.75].forEach(k => rail(x - 10, z + k, 8, 0.02, y0, "x"));
    board(A, 0, 5, 1.1, 1.7, 3); { const q = { pos: [x + 5.9, z + 8.1], size: [1.9, 1.8, 4] }; board(q, 0, 0, 1.2, 1.5, 3); }
    [-4.6, -3.8].forEach((u, i) => { B.box("frame", x + u, y0, z + 8.4, 0.62, 1.5, 0.08, 0.25); B.box(i ? "gold" : "navy", x + u + 0.02, y0 + 0.3, z + 8.45, 0.5, 1.05, 0.06, 0.25); });
    bench(x + 12, front + 2.6, 0); doors.push([x, front + 3], [x - 4, front + 3], [x + 4, front + 3], [x - 9, front + 1.5], [x - 12, front + 1.5], [x + 12, front + 3]);
    sign("학생회관", "", x + 4.2, 5.4, z + 9.92, 4.4, 1.25); labelY.union = 17;
  }

  /* ==================== 06 도서관: 석재 정면부와 큰 유리, 벽돌 기둥, 유리 천창 ==================== */
  {
    const b = F.library, [x, z] = b.pos, [w, d, h] = b.size, front = z + d / 2, y0 = 0.45, L = w / 2, W = L - 3.4, nb = Math.round((W - 5.2) / 2.8);
    core(b); plinth(b);
    /* 위아래 창을 한 칸으로 묶고 사이에 석재 띠 */
    const bays = (s, us, ww, kind) => us.map((u, i) => {
      const a = u - ww / 2, c = u + ww / 2, o = { cols: ww > 1.8 ? 3 : 2, rows: [0.24, 0.8], kind, deep: 0.55, bar: 0.09 };
      win(b, s, [a, c, 0.6, 4.7], { ...o, v: i % 3 }); win(b, s, [a, c, 5.9, 10], { ...o, v: (i + 1) % 3 }); put(b, s, "stoneLight", u, 4.72, ww, 1.08, -0.12, 0.4);
      return [a, c, 0.6, 10];
    });
    const line = (a, c, n) => Array.from({ length: n }, (_, i) => a + (i + 0.5) * (c - a) / n);
    const tall = u => { const q = [u - 0.75, u + 0.75, 0.6, 10]; win(b, 0, q, { cols: 2, rows: [0.1, 0.32, 0.43, 0.53, 0.75, 0.92], lit: 0, deep: 0.5 }); put(b, 0, "frame", u, 4.8, 1.5, 0.95, -0.35, 0.1); return q; };
    [-1, 1].forEach(s => {
      const R = (a, c) => s > 0 ? [a, c] : [-c, -a], [a, c] = R(5.2, W), [e0, e1] = R(W, L);
      skin(b, 0, "brick", a, c, 0, 10.2, bays(0, line(a, c, nb), 2.05, "reading")); skin(b, 0, "stoneLight", a, c, 10.2, h, [], 0.8, 0.1);
      const o = s > 0 ? 0.35 : 0.2; skin(b, 0, "brick", e0, e1, 0, 9.9 + (s < 0 ? 0.3 : 0.1), [tall(s * (L - 1.7))], 0.9, o); skin(b, 0, "stoneLight", e0, e1, 10, h + (s > 0 ? 0.9 : 0), [], 1.1, o + 0.05);
    });
    [2, 3].forEach(s => { const e = d / 2; skin(b, s, "brick", -e, e, 0, 10.2, bays(s, line(-e + 1, e - 1, 5), 2.1, "reading")); skin(b, s, "stoneLight", -e, e, 10.2, h, [], 0.8, 0.12); });
    skin(b, 1, "brick", -L, L, 0, 10.2, grid(b, 1, { u0: -L + 1, u1: L - 1, bay: 3.6, f1: 2, fh: 5.2, sillY: 1.2, ww: 2.3, wh: 3, win: { cols: 2, rows: [0.75] } })); skin(b, 1, "stoneLight", -L, L, 10.2, h, [], 0.8, 0.12);
    roof(b);
    /* 가운데 석재 정면부 */
    const c = { pos: [x, front - 0.2], size: [11, 3, h + 0.4] }, big = [-4.3, 4.3, 6.1, 11], lob = [-4.3, 4.3, y0, 4.5];
    skin(c, 0, "stoneLight", -5.5, 5.5, 0, h + 0.4, [big, lob], 1.1); [2, 3].forEach(s => skin(c, s, "stoneLight", -1.5, 1.5, 0, h + 0.4)); skin(c, 1, "stoneLight", -5.5, 5.5, h, h + 0.4);
    win(c, 0, big, { cols: 10, rows: [0.14, 0.76], kind: "reading", deep: 0.95, bar: 0.09, heavy: 5, v: 5 });
    entrance(c, 0, lob, { cols: 8, pairs: 2, canopy: 0, deep: 1.6, step: false, kind: "reading" }); roof(c);
    put(c, 0, "stoneLight", 0, 4.75, 11.6, 0.95, 2.1, 2.4); put(c, 0, "coping", 0, 5.7, 11.8, 0.14, 2.2, 2.5); put(c, 0, "coping", 0, 4.68, 11.2, 0.08, 1.9, 2);
    for (let i = -2; i <= 2; i++) put(c, 0, "lamp", i * 1.9, 4.63, 0.34, 0.05, 1.2, 0.34);
    [-3.9, 3.9].forEach(u => { const p = at(c, 0, u, 1.25); mesh(new T.CylinderGeometry(0.36, 0.36, 4.3, 20), "stoneLight", p[0], y0 + 2.12, p[1]); });
    const fz = front + 1.3; B.box("granite", x, 0, fz + 0.6, 12, y0, 4); for (let i = 0; i < 2; i++) B.box("granite", x, 0, fz + 2.8 + i * 0.45, 12.6 + i * 0.6, y0 - 0.15 * (i + 1), 0.45);
    /* 유리 천창 */
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(5.6, 0); sh.lineTo(1.2, 2.7); sh.lineTo(0, 2.7); const sg = new T.ExtrudeGeometry(sh, { depth: 14, bevelEnabled: false }); sg.rotateY(-Math.PI / 2); mesh(sg, "stoneLight", x + 7, h + 0.4, z - 3.4);
    const slope = Math.atan2(2.7, 4.4), sl = Math.hypot(2.7, 4.4), sky = new T.Group(); sky.position.set(x, h + 0.4 + 1.35, z - 3.4 + 3.4); sky.rotation.x = slope; scene.add(sky);
    const pane = (name, u, v, a, c2, t) => { const m = new T.Mesh(new T.BoxGeometry(a, t, c2), mat(name)); m.position.set(u, t / 2, v); m.castShadow = m.receiveShadow = true; sky.add(m); };
    pane("skylight", 0, 0, 13.2, sl - 0.4, 0.08); for (let i = 0; i <= 11; i++) pane("frame", -6.6 + i * 1.2, 0, 0.1, sl - 0.3, 0.16); [-1, 0, 1].forEach(k => pane("frame", 0, k * (sl - 0.4) / 2, 13.3, 0.1, 0.16));
    block(b, 5.5 - L, -2.5, 6, 2.6, 6, [0, 3]); block(b, L - 5, -2.5, 6, 3, 6, [0, 2]); block(b, 2 - L, -5, 2.4, 1.3, 3, []); plant(b, 2);
    /* 앞마당: 낮은 화단, 벤치, 볼라드 */
    B.box("paving", x, -0.02, front + 3.3, w - 4, 0.1, 6.6);
    [-1, 1].forEach(s => { B.box("granite", x + s * 12, 0, front + 1.9, 9.6, 0.55, 2.2); B.box("hedge", x + s * 12, 0.5, front + 1.9, 9.2, 0.25, 1.8); for (let i = 0; i < 7; i++) tree(x + s * 12 - 4 + i * 1.33, 0.65, front + 1.9, 0.25, 3); tree(x + s * 10.4, 0.5, front + 1.9, 0.5, 4); tree(x + s * 14.6, 0.5, front + 1.9, 0.5, 4); bench(x + s * 11.5, front + 3.9, 0); [7.2, 16].forEach(u => bollard(x + s * u, front + 4.3)); });
    doors.push([x, front + 3.4]); sign("도서관", "", x + L - 1.8, h - 0.5, front + 0.42, 3.1, 1.15); labelY.library = h + 6;
  }

  /* 뒤편 부속 건물 */
  D.annexes.forEach((b, i) => { rear(b, { wall: i % 2 ? "brick" : "stoneLight", band: "stoneLight", tower: b.size[0] > 14 ? 4 : 0 }); plant(b, 2); penthouse(b, -b.size[0] * 0.2, -1, 5, 2.8, 5, i % 2 === 1); });

  /* ==================== 07 체육관 ==================== */
  {
    const b = F.gym, [x, z] = b.pos, [w, d, h] = b.size; core(b); plinth(b);
    each(b, (s, e) => {
      const rib = [-e + 1.6, e - 1.6, 6.9, 9.7], holes = [rib], n = Math.round((e * 2 - 3.2) / 1.7);
      win(b, s, rib, { cols: n, rows: [0.35], kind: "gym", deep: 0.55, heavy: 3 });
      if (s === 0) { const q = [-4.6, 4.6, 0.14, 3.8]; holes.push(q); entrance(b, 0, q, { cols: 8, pairs: 2, canopy: 3.4, cw: 12 }); }
      const low = grid(b, s, { u0: -e + 1.5, u1: e - 1.5, bay: 6, f1: 1, fh: 5, sillY: 1.5, ww: 2.6, wh: 1.7, skip: c => s === 0 && Math.abs(c) < 7.5, win: { cols: 2, rows: [] } });
      skin(b, s, "brick", -e, e, 0, 4.9, holes.concat(low)); skin(b, s, "stoneLight", -e, e, 4.9, h, holes, 0.8, 0.1); put(b, s, "coping", 0, 4.82, e * 2 + 0.2, 0.14, 0.2, 0.3);
      const m = Math.round(e * 2 / 8); for (let i = 1; i < m; i++) { const u = -e + i * e * 2 / m; if (s !== 0 || Math.abs(u) > 6.5) put(b, s, "stoneLight", u, 0, 0.7, h, 0.3, 0.5); }
    });
    const sh = new T.Shape(), r = d / 2 + 1.3; sh.moveTo(-r, 0); sh.quadraticCurveTo(0, 4.4, r, 0); sh.lineTo(r, -0.55); sh.lineTo(-r, -0.55);
    const g = new T.ExtrudeGeometry(sh, { depth: w + 2.4, bevelEnabled: false, curveSegments: 18 }); g.rotateY(Math.PI / 2);
    const m = new T.Mesh(g, mat("metal")); m.position.set(x - w / 2 - 1.2, h + 0.5, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    [-1, 1].forEach(s => B.box("coping", x, h - 0.12, z + s * r, w + 2.5, 0.68, 0.2));
    for (let i = 0; i < 7; i++) { B.box("unit", x - w / 2 + 4 + i * (w - 8) / 6, h + 2.5, z, 1.1, 0.7, 1.1); B.box("coping", x - w / 2 + 4 + i * (w - 8) / 6, h + 3.2, z, 1.4, 0.12, 1.4); }
    sign("체육관", "", x - w / 2 + 4, 5.85, z + d / 2 + 0.14, 5.5, 1.4);
    labelY.gym = h + 6;
  }
  return { doors };
};
