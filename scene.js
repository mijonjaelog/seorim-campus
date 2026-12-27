/* 캠퍼스 3D 모델. campus-data.js의 좌표로 지형·건물·수목을 만듭니다. */
window.buildCampus = function (scene) {
  "use strict";
  const T = THREE, D = window.CAMPUS;
  const F = Object.fromEntries(D.facilities.map(f => [f.id, f]));

  let seed = 20191023;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  const M = window.CampusMaterials(), mat = M.mat, props = window.CampusProps(scene, mat, rnd);
  scene.add(M.dome);

  /* 상자는 재질별로 모아 InstancedMesh 하나로 그린다 */
  const unitBox = new T.BoxGeometry(1, 1, 1);
  function Batch() {
    const lists = {};
    const m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    return {
      /* y는 바닥 높이 */
      box(name, x, y, z, w, h, d, rot) {
        q.setFromAxisAngle(up, rot || 0);
        (lists[name] || (lists[name] = [])).push(m.clone().compose(p.set(x, y + h / 2, z), q, s.set(w, h, d)));
      },
      build(parent) {
        for (const n in lists) {
          const mesh = new T.InstancedMesh(unitBox, mat(n), lists[n].length);
          lists[n].forEach((v, i) => mesh.setMatrixAt(i, v));
          mesh.castShadow = !/^(paving|paveLight|line|turf2)$/.test(n); mesh.receiveShadow = true;   // 바닥재는 그림자를 만들지 않는다
          mesh.frustumCulled = false;
          parent.add(mesh);
        }
      }
    };
  }
  const B = Batch();

  function flat(shape, name, y, parent) {
    const g = new T.ShapeGeometry(shape, 48); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, mat(name)); m.position.y = y; m.receiveShadow = true;
    (parent || scene).add(m); return m;
  }
  /* ShapeGeometry는 XY 평면이므로 z 부호를 뒤집어 넣는다 */
  const disc = (x, z, r, name, y, r0) => {
    const g = r0 ? new T.RingGeometry(r0, r, 72) : new T.CircleGeometry(r, 72);
    g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, mat(name)); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
  };

  /* ---------- 도로 ---------- */
  const curve = new T.CatmullRomCurve3(D.road.map(p => new T.Vector3(p[0], 0, p[1])), false, "centripetal");
  const R = curve.getSpacedPoints(240);
  const N = R.map((p, i) => {
    const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)];
    return new T.Vector3(b.z - a.z, 0, -(b.x - a.x)).normalize();   // 캠퍼스 안쪽 방향
  });
  const off = (i, d) => [R[i].x + N[i].x * d, R[i].z + N[i].z * d];
  function ribbon(d1, d2, y, name) {
    const v = [], ix = [];
    R.forEach((_, i) => { const a = off(i, d1), b = off(i, d2); v.push(a[0], y, a[1], b[0], y, b[1]); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
    const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
    const m = new T.Mesh(g, mat(name)); m.receiveShadow = true; scene.add(m);
  }
  const roadDist = (x, z) => { let m = 1e9; for (const p of R) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); };
  const poly = R.map(p => [p.x, p.z]);
  function inCampus(x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  /* ---------- 지형 ---------- */
  const hillY = (x, z) => {
    const main = 50 * Math.exp(-(((x - 45) / 105) ** 2) - (((z + 205) / 58) ** 2));
    const west = 24 * Math.exp(-(((x + 95) / 80) ** 2) - (((z + 215) / 50) ** 2));
    return (main + west) * smooth(-106, -150, z);
  };
  {
    const ground = new T.Mesh(new T.CircleGeometry(900, 64), mat("ground"));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; scene.add(ground);
    const s = new T.Shape(); poly.forEach((p, i) => i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]));
    flat(s, "lawn", 0);
    const g = new T.PlaneGeometry(640, 250, 80, 40); g.rotateX(-Math.PI / 2); g.translate(20, 0, -228);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hillY(p.getX(i), p.getZ(i)) - 0.15);
    g.computeVertexNormals();
    const hill = new T.Mesh(g, mat("hill")); hill.receiveShadow = true; scene.add(hill);
  }
  ribbon(-11, 11, 0.02, "sidewalk");
  ribbon(-6.5, 6.5, 0.08, "asphalt");
  ribbon(-0.35, -0.1, 0.13, "yellow"); ribbon(0.1, 0.35, 0.13, "yellow");
  ribbon(6.5, 6.95, 0.16, "granite"); ribbon(-6.95, -6.5, 0.16, "granite");
  for (let i = 4; i < R.length - 4; i += 4) if (Math.abs(R[i].x) > 14 || R[i].z < 0) [-3.1, 3.1].forEach(d => { const a = off(i, d); B.box("line", a[0], 0.09, a[1], 2, 0.04, 0.16, -Math.atan2(R[i + 1].z - R[i - 1].z, R[i + 1].x - R[i - 1].x)); });
  ribbon(5.5, 5.75, 0.13, "line"); ribbon(-5.75, -5.5, 0.13, "line");
  /* 정문 앞 횡단보도 */
  for (let i = -5; i <= 5; i++) B.box("line", i * 1.3, 0.1, 84, 0.7, 0.06, 9);

  /* ---------- 보행로와 중앙광장 ---------- */
  D.paths.forEach((path, k) => {
    const y = 0.06 + k * 0.004;
    path.pts.forEach((p, i) => {
      if (i) {
        const o = path.pts[i - 1], dx = p[0] - o[0], dz = p[1] - o[1];
        B.box("paving", (p[0] + o[0]) / 2, y - 0.1, (p[1] + o[1]) / 2, Math.hypot(dx, dz), 0.1, path.w, -Math.atan2(dz, dx));
      }
      if (i && i < path.pts.length - 1) disc(p[0], p[1], path.w / 2, "paving", y);
    });
  });
  const [px, pz] = F.plaza.pos, pr = F.plaza.size[0] / 2;
  [["paving", pr], ["brickPave", pr - 2], ["paveLight", pr - 9], ["brickPave", pr - 10.2], ["paveLight", 10], ["brickPave", 9]].forEach(([n, r], i) => {
    disc(px, pz, r, n, 0.12 + i * 0.03);
  });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + Math.PI / 12, r = pr - 5.6;
    B.box("paveLight", px + Math.cos(a) * r, 0.1, pz + Math.sin(a) * r, 6.6, 0.12, 0.7, -a);
  }

  /* ---------- 수목 ---------- */
  const trees = [];   // [x, y, z, scale, kind]
  const tree = (x, y, z, s, kind) => trees.push([x, y, z, s, kind || 0]);
  function planter(x, z, r) {
    const wall = new T.Mesh(new T.CylinderGeometry(r, r, 0.8, 28), mat("granite")); wall.position.set(x, 0.5, z);
    const bush = new T.Mesh(new T.CylinderGeometry(r - 0.4, r - 0.3, 0.7, 20), mat("hedge")); bush.position.set(x, 0.75, z);
    for (let i = 0; i < 9; i++) { const a = i * 0.785, q = i ? r * 0.6 : 0; tree(x + Math.cos(a) * q, 0.9, z + Math.sin(a) * q, 0.26 + rnd() * 0.08, 3); }
    [wall, bush].forEach(m => { m.castShadow = m.receiveShadow = true; scene.add(m); });
    tree(x, 0.8, z, 1.05);
  }
  planter(px, pz, 3.2);
  [[-14, -12], [14, -12], [-17, 9], [17, 9]].forEach(p => planter(px + p[0], pz + p[1], 2.5));

  /* ---------- 건물 ---------- */
  const labelY = {};
  /* 벽면 배치 도우미. side: 0 앞 1 뒤 2 오른쪽 3 왼쪽 */
  function wall(b, side) {
    const [x, z] = b.pos, [w, d] = b.size, len = side < 2 ? w : d;
    return {
      len,
      put(n, u, y, lu, h, out, depth) {   // out: 벽면에서 튀어나온 정도
        const t = depth || 0.6, c = out - t / 2;
        if (side === 0) B.box(n, x + u, y, z + d / 2 + c, lu, h, t);
        else if (side === 1) B.box(n, x - u, y, z - d / 2 - c, lu, h, t);
        else if (side === 2) B.box(n, x + w / 2 + c, y, z - u, t, h, lu);
        else B.box(n, x - w / 2 - c, y, z + u, t, h, lu);
      }
    };
  }
  function windows(b, side, y0, o) {
    const s = wall(b, side), H = b.size[2], fh = H / b.floors;
    const edge = o.edge === undefined ? 1.6 : o.edge, n = Math.max(1, Math.round((s.len - edge * 2) / o.bay)), bw = (s.len - edge * 2) / n;
    for (let f = 0; f < b.floors; f++) {
      const wy = y0 + f * fh + fh * 0.24, wh = fh * 0.56;
      for (let i = 0; i < n; i++) {
        const u = -s.len / 2 + edge + bw * (i + 0.5);
        if (o.skip && o.skip(u, f)) continue;
        s.put("frame", u, wy, bw * 0.74, wh, 0.1);
        s.put(rnd() < 0.16 ? "glassWarm" : "glass", u, wy + 0.15, bw * 0.74 - 0.35, wh - 0.3, 0.16);
        s.put("frame", u, wy, 0.14, wh, 0.2); s.put("frame", u, wy + wh * 0.68, bw * 0.74, 0.1, 0.2);
        if (!o.band) s.put("stoneLight", u, wy - 0.22, bw * 0.82, 0.22, 0.32);
      }
      if (o.band) s.put(o.band, 0, y0 + (f + 1) * fh - fh * 0.16, s.len + 0.5, fh * 0.16, 0.25);
    }
    if (o.pier) for (let i = 0; i <= n; i++) {
      const u = -s.len / 2 + edge + bw * i;
      if (!(o.skip && o.skip(u, 0))) s.put(o.pier, u, y0, bw * 0.16, H, 0.3);
    }
  }
  function roof(b, y0, name) {
    const [x, z] = b.pos, [w, d, h] = b.size, t = y0 + h;
    B.box(name || "roof", x, t, z, w - 0.6, 0.3, d - 0.6);
    [[0, d / 2 - 0.2, w + 0.6, 0.6], [0, -d / 2 + 0.2, w + 0.6, 0.6]].forEach(e => B.box("stoneLight", x + e[0], t, z + e[1], e[2], 1, e[3]));
    [w / 2 - 0.2, -w / 2 + 0.2].forEach(e => B.box("stoneLight", x + e, t, z, 0.6, 1, d));
  }
  function units(b, y0, n) {
    const [x, z] = b.pos, [w, d, h] = b.size;
    if (Math.max(w, d) > 20) [[0, d / 2 - 1.2, w - 3, 0.07], [0, -d / 2 + 1.2, w - 3, 0.07], [w / 2 - 1.2, 0, 0.07, d - 3], [-w / 2 + 1.2, 0, 0.07, d - 3]].forEach(e => [1.3, 1.8].forEach(k => B.box("silver", x + e[0], y0 + h + k, z + e[1], e[2], 0.07, e[3])));
    for (let i = 0; i < n * 2; i++) B.box("unit", x + (rnd() - 0.5) * (w - 6), y0 + h + 0.3, z + (rnd() - 0.5) * (d - 6), 0.5, 0.7 + rnd(), 0.5);
    for (let i = 0; i < n; i++) {
      const along = (i + 0.5) / n - 0.5, big = i % 3 === 0;
      const ux = w > d ? along * w * 0.85 : (rnd() - 0.5) * w * 0.4, uz = w > d ? (rnd() - 0.5) * d * 0.4 : along * d * 0.85;
      if (big) { B.box("frame", x + ux, y0 + h + 0.3, z + uz + 2.05, 1.1, 2, 0.5); B.box("stoneLight", x + ux, y0 + h + 2.9, z + uz, 5.9, 0.25, 4.9); }
      else B.box("frame", x + ux, y0 + h + 1.55, z + uz, 1.7, 0.12, 1.4);
      B.box(big ? "stone" : "unit", x + ux, y0 + h + 0.2, z + uz, big ? 5.5 : 2.4, big ? 2.8 : 1.4, big ? 4.5 : 2);
    }
  }
  const signs = [];
  const sign = (text, sub, x, y, z, w, h, rot, color) => signs.push({ text, sub, x, y, z, w, h, rot: rot || 0, color: color || "#23292b" });
  /* 지붕선에 붙는 석재 간판 */
  const nameplate = (b, w) => {
    const [x, z] = b.pos, h = b.size[2], f = z + b.size[1] / 2;
    B.box("stoneLight", x, h - 1.3, f + 0.3, w + 2, 3.1, 0.7);
    sign(b.name, "", x, h + 0.25, f + 0.68, w, 2.5);
  };
  const body = (b, y0, name) => B.box(name, b.pos[0], y0, b.pos[1], b.size[0], b.size[2], b.size[1]);

  { /* 01 본관: 단 위에 놓인 5층, 중앙 석재 정면부와 계단 */
    const b = F.main, [x, z] = b.pos, [w, d, h] = b.size, y = 3, front = z + d / 2;
    const tz1 = front + 8, tz0 = z - d / 2 - 3;
    B.box("granite", x, 0, (tz0 + tz1) / 2, w + 5, y, tz1 - tz0);
    B.box("paving", x, y, (tz0 + tz1) / 2, w + 4, 0.08, tz1 - tz0 - 1);
    for (let i = 0; i < 9; i++) B.box("stoneLight", x, 0, tz1 + 0.45 + i * 0.9, 22, y - i * y / 9, 0.92);
    [-11.6, 11.6].forEach(u => B.box("granite", x + u, 0, tz1 + 4, 1.1, 2.2, 8.4));
    body(b, y, "brick");
    B.box("stoneLight", x, y + h * 0.8, z, w + 0.1, h * 0.2, d + 0.1);
    [-10, -3.4, 3.4, 10].forEach(u => { for (let i = 0; i < 9; i++) B.box("silver", x + u, y - i * y / 9, tz1 + 0.45 + i * 0.9, 0.07, 1, 0.07); });
    const mid = u => Math.abs(u) < 12.5;
    windows(b, 0, y, { bay: 4.2, band: "stoneLight", pier: "stoneLight", edge: 8, skip: mid });
    windows(b, 1, y, { bay: 4.4, band: "stoneLight" });
    [2, 3].forEach(s => windows(b, s, y, { bay: 4, band: "stoneLight" }));
    /* 맨 위층 석재 띠와 양 끝 유리 코너 */
    const f = wall(b, 0);
    [-1, 1].forEach(s => { f.put("frame", s * (w / 2 - 4.2), y + 1, 5, h - 3, 0.35); for (let k = 0; k < 4; k++) f.put("glass", s * (w / 2 - 4.2), y + 1.3 + k * 4.2, 4.6, 3.8, 0.45); });
    roof(b, y); units(b, y, 9);
    /* 중앙부 */
    B.box("stoneLight", x, y, front + 0.5, 24, h + 4, 7);
    const ff = front + 4;
    B.box("frame", x, y + 6.6, ff, 17, 11, 0.5);
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) B.box((i * 3 + k * 5) % 7 === 0 ? "glassWarm" : "glass", x - 7.2 + i * 2.4, y + 6.9 + k * 2.7, ff + 0.12, 2.15, 2.4, 0.5);
    B.box("frame", x, y, ff, 17, 4.6, 0.5);
    for (let i = 0; i < 6; i++) B.box("glassWarm", x - 6.9 + i * 2.76, y + 0.2, ff + 0.12, 2.4, 4.1, 0.5);
    B.box("stoneLight", x, y + 4.9, ff + 1.8, 22, 1, 5);
    [-9, 9].forEach(u => B.box("stoneLight", x + u, y, ff + 3.2, 1.1, 5, 1.1));
    sign("서림대학교", "SEORIM COLLEGE", x, y + 20.8, ff + 0.08, 15, 4.4);
    [-1, 1].forEach(s => { for (let i = 0; i < 6; i++) tree(x + s * (17 + i * 5.8), y, tz1 - 3 + (i % 2) * 0.8, 0.72); B.box("hedge", x + s * 31, y, tz1 - 1, 36, 0.7, 1.4);
      for (let i = 0; i < 26; i++) { tree(x + s * (13.5 + i * 1.38), y + 0.4, tz1 - 1, 0.27, 3); tree(x + s * (13.5 + i * 1.38), 0.3, tz1 + 1.5, 0.3 + rnd() * 0.08, 3); } });
    labelY.main = y + h + 7;
  }
  { /* 02 예술관: 벽돌 + 큰 유리창, 오른쪽 석재 모서리 */
    const b = F.arts, [x, z] = b.pos, [w, d, h] = b.size;
    body(b, 0, "brick");
    B.box("stoneLight", x + w / 2 - 5.4, 0, z, 11.4, h + 0.1, d + 0.5);
    const f = wall(b, 0);
    [0.6, 6.7].forEach(y => {
      f.put("stoneLight", -0.5, y - 0.5, 20.6, 5.6, 0.22);
      f.put("frame", -0.5, y, 19.4, 4.6, 0.35);
      for (let i = 0; i < 8; i++) f.put(i % 3 ? "glassWarm" : "glass", -0.5 - 8.4 + i * 2.4, y + 0.2, 2.15, 4.2, 0.45);
      const r = wall(b, 2);
      r.put("frame", 0, y, 17, 4.6, 0.45);
      for (let i = 0; i < 7; i++) r.put(i % 3 === 1 ? "glassWarm" : "glass", -7.05 + i * 2.35, y + 0.2, 2.1, 4.2, 0.55);
      f.put("frame", -17.4, y, 4.6, 4.6, 0.3); [-1.1, 1.1].forEach(u => f.put("glass", -17.4 + u, y + 0.2, 1.95, 4.2, 0.4));
    });
    [1, 3].forEach(s => windows(b, s, 0, { bay: 5, edge: 2 }));
    roof(b, 0); units(b, 0, 6);
    sign("예술관", "", x + w / 2 - 5.4, 9.9, z + d / 2 + 0.32, 8, 2.6);
    labelY.arts = h + 5;
  }
  { /* 03 조리실습관: 석재 격자 4층 */
    const b = F.culinary, [x, z] = b.pos, [w, d, h] = b.size;
    body(b, 0, "stone");
    [2, 3].forEach(s => windows(b, s, 0, { bay: 4.4, band: "stoneLight", pier: "stoneLight" }));
    [0, 1].forEach(s => windows(b, s, 0, { bay: 6, band: "stoneLight", edge: 2.4 }));
    B.box("brick", x + 0.1, 0, z - d / 2 + 3, w + 0.75, h - 0.2, 6.6);
    roof(b, 0); units(b, 0, 6);
    B.box("stoneLight", x - w / 2 - 1.6, 3.6, z, 3.6, 0.5, 9);
    nameplate(b, 11);
    labelY.culinary = h + 5;
  }
  { /* 04 공연·미디어관: 긴 벽돌동 */
    const b = F.media, [x, z] = b.pos, [w, d, h] = b.size;
    body(b, 0, "brick");
    [0, 1, 2, 3].forEach(s => windows(b, s, 0, { bay: 4.2 }));
    [0, 1, 2, 3].forEach(s => wall(b, s).put("stoneLight", 0, h - 1, wall(b, s).len + 0.5, 1, 0.25));
    B.box("stoneLight", x + w / 2 + 1.4, 3.6, z + 6, 3.2, 0.5, 8);
    roof(b, 0); units(b, 0, 7);
    nameplate(b, 13);
    labelY.media = h + 5;
  }
  { /* 05 학생회관: 1층 유리 식당 */
    const b = F.union, [x, z] = b.pos, [w, d, h] = b.size;
    body(b, 0, "stone");
    [0, 1, 2, 3].forEach(s => windows(b, s, 0, { bay: 4.2, band: "brick" }));
    B.box("stoneLight", x, 3.5, z + d / 2 + 1.5, 16, 0.5, 3.4);
    roof(b, 0); units(b, 0, 5);
    nameplate(b, 9);
    labelY.union = h + 5;
  }
  { /* 06 도서관: 세로 기둥이 있는 석재 정면 */
    const b = F.library, [x, z] = b.pos, [w, d, h] = b.size;
    body(b, 0, "brickDark");
    windows(b, 0, 0, { bay: 3.6, pier: "stoneLight", band: "stoneLight" });
    [1, 2, 3].forEach(s => windows(b, s, 0, { bay: 4.4, band: "stoneLight" }));
    roof(b, 0); units(b, 0, 4);
    nameplate(b, 7.5);
    labelY.library = h + 5;
  }
  { /* 07 체육관: 낮고 넓은 건물, 완만한 금속 지붕 */
    const b = F.gym, [x, z] = b.pos, [w, d, h] = b.size;
    body(b, 0, "brick");
    [0, 1, 2, 3].forEach(s => { const q = wall(b, s); q.put("stoneLight", 0, 6.6, q.len + 0.4, h - 6.6, 0.2); q.put("frame", 0, 7.6, q.len - 5, 2.2, 0.3); q.put("glass", 0, 7.8, q.len - 5.6, 1.8, 0.38); });
    B.box("frame", x, 0, z + d / 2, 9, 4, 0.8); B.box("glassWarm", x, 0.2, z + d / 2 + 0.1, 8.2, 3.5, 0.9);
    const s = new T.Shape(); s.moveTo(-d / 2 - 1.2, 0); s.quadraticCurveTo(0, 5.4, d / 2 + 1.2, 0); s.lineTo(d / 2 + 1.2, -0.4); s.lineTo(-d / 2 - 1.2, -0.4);
    const g = new T.ExtrudeGeometry(s, { depth: w + 2, bevelEnabled: false, curveSegments: 14 }); g.rotateY(Math.PI / 2);
    const m = new T.Mesh(g, mat("metal")); m.position.set(x - w / 2 - 1, h + 0.4, z); m.castShadow = true; scene.add(m);
    for (let i = 0; i < 9; i++) B.box("unit", x - w / 2 + 2 + i * (w - 4) / 8, h + 2.9, z, 0.18, 0.32, 1.4);
    sign("체육관", "", x, 5.6, z + d / 2 + 0.5, 7, 1.9, 0, "#f3f1ec");
    labelY.gym = h + 6;
  }
  D.annexes.forEach((b, i) => {
    body(b, 0, i % 2 ? "brick" : "stone");
    [0, 1, 2, 3].forEach(s => windows(b, s, 0, { bay: 4.2, band: "stoneLight" }));
    roof(b, 0); units(b, 0, 2);
  });

  { /* 08 운동장 */
    const [x, z] = F.field.pos, [w, d] = F.field.size;
    const pill = (hw, hr) => {
      const s = new T.Shape(), k = hw - hr;
      s.moveTo(-k, -hr); s.lineTo(k, -hr); s.absarc(k, 0, hr, -Math.PI / 2, Math.PI / 2); s.lineTo(-k, hr); s.absarc(-k, 0, hr, Math.PI / 2, Math.PI * 1.5); return s;
    };
    const lay = (hw, hr, n, y) => flat(pill(hw, hr), n, y).position.set(x, y, z);
    lay(w / 2 + 1.5, d / 2 + 1.5, "granite", 0.06);
    let y = 0.1;
    for (let i = 0; i <= 4; i++) { lay(w / 2 - i * 1.35, d / 2 - i * 1.35, "line", y); lay(w / 2 - i * 1.35 - 0.14, d / 2 - i * 1.35 - 0.14, "track", y + 0.025); y += 0.05; }
    lay(w / 2 - 6.9, d / 2 - 6.9, "turf", y);
    const L = 46, W = 27;
    for (let i = 0; i < 8; i += 2) B.box("turf2", x - L / 2 + (i + 0.5) * L / 8, y, z, L / 8, 0.03, W);
    const ln = (u, v, a, b2) => B.box("line", x + u, y + 0.02, z + v, a, 0.04, b2);
    ln(0, W / 2, L, 0.22); ln(0, -W / 2, L, 0.22); ln(L / 2, 0, 0.22, W); ln(-L / 2, 0, 0.22, W); ln(0, 0, 0.22, W);
    disc(x, z, 4.6, "line", y + 0.07, 4.38);
    [-1, 1].forEach(s => {
      ln(s * (L / 2 - 6), 0, 0.22, 15); ln(s * (L / 2 - 3), 7.5, 6, 0.22); ln(s * (L / 2 - 3), -7.5, 6, 0.22);
      [-2.6, 2.6].forEach(v => B.box("white", x + s * (L / 2 + 0.2), y, z + v, 0.2, 2, 0.2)); B.box("white", x + s * (L / 2 + 0.2), y + 2, z, 0.2, 0.2, 5.4);
    });
    /* 뒤편 안전망 기둥 */
    for (let i = 0; i < 9; i++) B.box("unit", x - 24 + i * 6, 0, z - d / 2 - 3, 0.25, 8, 0.25);
    [2.6, 5.2, 7.8].forEach(h => B.box("unit", x, h, z - d / 2 - 3, 48, 0.1, 0.1));
    labelY.field = 5; labelY.plaza = 11;
  }

  /* ---------- 10 정문과 담장 ---------- */
  {
    const [x, z] = F.gate.pos;
    [-1, 1].forEach(s => {
      B.box("stoneLight", x + s * 8, 0, z, 2.4, 5, 2.4); B.box("granite", x + s * 8, 5, z, 3, 0.5, 3);
      B.box("stoneLight", x + s * 13, 0, z, 1.6, 3.6, 1.6); B.box("granite", x + s * 13, 3.6, z, 2.1, 0.4, 2.1);
      for (let i = 0; i < 7; i++) B.box("frame", x + s * (9.6 + i * 0.4), 0.3, z, 0.12, 2.6, 0.12);
      [0.4, 2.7].forEach(h => B.box("frame", x + s * 10.8, h, z, 3.2, 0.16, 0.16));
    });
    sign("서림대학교", "", x - 8, 2.8, z + 1.26, 2.1, 0.9);
    R.forEach((_, i) => {
      if (!i) return;
      const a = off(i - 1, 11.2), b = off(i, 11.2), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      if (Math.abs(cx) < 14 && cz > 0) return;
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), rot = -Math.atan2(dz, dx);
      B.box("granite", cx, 0, cz, len + 0.1, 1.1, 0.7, rot);
      B.box("frame", cx, 2.1, cz, len, 0.12, 0.12, rot); B.box("frame", a[0], 1.1, a[1], 0.16, 1.2, 0.16);
      if (i % 6 === 0) B.box("stoneLight", a[0], 0, a[1], 1, 2.6, 1, rot);
    });
    labelY.gate = 9;
  }

  /* ---------- 나무 배치 ---------- */
  for (let i = 3; i < R.length - 3; i += 5) {
    const a = off(i, 8.7), b = off(i, -8.7);
    if (!(Math.abs(a[0]) < 13 && a[1] > 0)) tree(a[0], 0, a[1], 0.95 + rnd() * 0.2, 1);
    if (!(Math.abs(b[0]) < 9 && b[1] > 0)) tree(b[0], 0, b[1], 0.85 + rnd() * 0.2, 1);
  }
  const blocks = D.facilities.filter(f => f.size[2] > 0 && f.id !== "gate").concat(D.annexes);
  function free(x, z, m) {
    if (!inCampus(x, z) || roadDist(x, z) < 14.5) return false;
    if (Math.hypot(x - px, z - pz) < pr + m) return false;
    const [fx, fz] = F.field.pos, [fw, fd] = F.field.size;
    if (Math.abs(x - fx) < fw / 2 + m + 1 && Math.abs(z - fz) < fd / 2 + m + 1) return false;
    if (Math.abs(x) < 52 + m && z > -44 - m && z < -13 + m) return false;
    if (Math.abs(x) < 13 && z < 0 && z > -14) return false;
    for (const b of blocks) if (Math.abs(x - b.pos[0]) < b.size[0] / 2 + m && Math.abs(z - b.pos[1]) < b.size[1] / 2 + m) return false;
    for (const p of D.paths) for (let i = 1; i < p.pts.length; i++) {
      const [ax, az] = p.pts[i - 1], [bx, bz] = p.pts[i], l = (bx - ax) ** 2 + (bz - az) ** 2;
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l));
      if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < p.w / 2 + 1.8) return false;
    }
    return true;
  }
  for (let i = 0, n = 0; i < 6000 && n < 230; i++) {
    const x = -160 + rnd() * 330, z = -112 + rnd() * 190;
    if (!free(x, z, 3.2) || trees.some(t => t[0] - x < 5 && x - t[0] < 5 && (t[0] - x) ** 2 + (t[2] - z) ** 2 < 25)) continue;
    tree(x, 0, z, 0.8 + rnd() * 0.45); n++;
  }
  for (let i = 0; i < 2600; i++) {
    const x = -230 + rnd() * 500, z = -112 - rnd() * 170, h = hillY(x, z);
    if (h < 0.6 || roadDist(x, z) < 12) continue;
    tree(x, h - 1.2, z, 0.85 + rnd() * 0.5, 2);
  }

  /* 건물 둘레 관목 */
  blocks.forEach(b => {
    const [x, z] = b.pos, [w, d] = b.size; if (b.id === "main") return;
    for (let u = -w / 2 + 1; u < w / 2; u += 1.7) [1, -1].forEach(s => { if (Math.abs(u) > 5.5 && rnd() < 0.8) tree(x + u, 0.3, z + s * (d / 2 + 1.5), 0.28 + rnd() * 0.12, 3); });
    for (let v = -d / 2 + 1; v < d / 2; v += 1.7) [1, -1].forEach(s => { if (Math.abs(v) > 5.5 && rnd() < 0.7) tree(x + s * (w / 2 + 1.5), 0.3, z + v, 0.28 + rnd() * 0.12, 3); });
  });
  /* 담장 안쪽 관목 */
  for (let i = 3; i < R.length - 3; i++) { const a = off(i, 13); if (!(Math.abs(a[0]) < 16 && a[1] > 0) && rnd() < 0.75) tree(a[0], 0.3, a[1], 0.34 + rnd() * 0.16, 3); }
  const onPath = (x, z) => D.paths.some(p => p.pts.some((b, i) => {
    if (!i) return false;
    const a = p.pts[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a[0] - k * dx, z - a[1] - k * dz) < p.w / 2 + 0.7;
  }));
  props.trees(trees.filter(t => t[4] !== 3 || !onPath(t[0], t[2])));

  /* 건물이 바닥에 닿는 부분의 은은한 그늘 */
  blocks.forEach(b => {
    const [w, d] = b.size, m = 5, k = 256 / (Math.max(w, d) + m * 2), c = document.createElement("canvas"); c.width = (w + m * 2) * k; c.height = (d + m * 2) * k;
    const g = c.getContext("2d"), n = 14;
    for (let i = 0; i < n; i++) { const e = m * (1 - i / n) * 0.9; g.fillStyle = "rgba(20,24,18,.075)"; g.fillRect((m - e) * k, (m - e) * k, (w + e * 2) * k, (d + e * 2) * k); }
    const q = new T.Mesh(new T.PlaneGeometry(w + m * 2, d + m * 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    q.rotation.x = -Math.PI / 2; q.position.set(b.pos[0], b.id === "main" ? 3.12 : 0.2, b.pos[1]); scene.add(q);
  });

  /* ---------- 사람과 자동차 ---------- */
  const walkers = [], crowd = [];
  const onPlaza = (list, n) => { for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, r = 4.5 + rnd() * 10.5, dir = rnd() * 6.283, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
    list.push([x, 0.28, z, dir]); if (rnd() < 0.5) list.push([x + 0.8 * Math.cos(dir), 0.28, z - 0.8 * Math.sin(dir), dir]);
  } };
  onPlaza(walkers, 11); onPlaza(crowd, 34);
  D.paths.forEach(p => p.pts.forEach((b, i) => {
    if (!i) return;
    const a = p.pts[i - 1], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 13), dir = Math.atan2(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k < n; k++) { const t = (k + 0.2 + rnd() * 0.6) / n, s = (rnd() - 0.5) * p.w * 0.6; walkers.push([a[0] + (b[0] - a[0]) * t + Math.cos(dir) * s, 0.1, a[1] + (b[1] - a[1]) * t - Math.sin(dir) * s, dir + (rnd() < 0.5 ? 0 : Math.PI)]); }
  }));
  [[-6, 2], [1, 5], [7, 3], [6.1, 3]].forEach(([u, i]) => walkers.push([u, 3 - i / 3 + 0.02, -13 + 0.45 + i * 0.9, u < 0 ? 0 : Math.PI]));
  for (let i = 12; i < R.length - 12; i += 11) { const a = off(i, i % 2 ? 7.9 : -7.7), t = Math.atan2(R[i + 1].x - R[i].x, R[i + 1].z - R[i].z); walkers.push([a[0], 0.05, a[1], t + (rnd() < 0.5 ? 0 : Math.PI)]); }
  for (let i = 0; i < 40; i++) crowd.push([F.field.pos[0] - 11 + rnd() * 22, 0.42, F.field.pos[1] + 0.5 + rnd() * 15, Math.PI]);
  props.people(scene, walkers);
  const cars = [];
  for (let i = 10; i < R.length - 8; i += 13 + Math.floor(rnd() * 9)) {
    if (Math.abs(R[i].x) < 13 && R[i].z > 0) continue;
    const s = rnd() < 0.5 ? 1 : -1, a = off(i, s * 1.75), t = -Math.atan2(R[i + 1].z - R[i - 1].z, R[i + 1].x - R[i - 1].x); cars.push([a[0], a[1], t + (s > 0 ? Math.PI : 0)]);
  }
  props.cars(cars);

  /* 멀리 보이는 아파트 단지 */
  for (let i = 0; i < 130; i++) {
    const a = rnd() * 6.283, r = 340 + rnd() * 260, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
    if (z < -100 && Math.abs(x - 20) < 330) continue;
    const h = 22 + rnd() * 38, w = 14 + rnd() * 14, rot = rnd() * 0.6;
    B.box(rnd() < 0.6 ? "house3" : "house2", x, 0, z, w, h, 10, rot);
    for (let y = 3; y < h - 2; y += 3.4) B.box("glass", x, y, z, w * 0.9, 1.3, 10.3, rot);
  }

  /* ---------- 주변 대학가 ---------- */
  for (let gx = -19; gx <= 20; gx++) for (let gz = -9; gz <= 14; gz++) {
    const x = gx * 15 + (rnd() - 0.5) * 3, z = gz * 15 + (rnd() - 0.5) * 3, keep = rnd();
    const w = 8 + rnd() * 3.5, d = 8 + rnd() * 3.5, h = 5 + Math.floor(rnd() * 4) * 2.6, c = rnd(), g = rnd();
    if (gx % 5 === 0 || gz % 5 === 0 || keep < 0.1 || inCampus(x, z) || roadDist(x, z) < 20 || hillY(x, z) > 0.2) continue;
    B.box(["house1", "house2", "house3", "house4"][Math.floor(c * 4)], x, 0, z, w, h, d);
    B.box(g < 0.28 ? "roofGreen" : "roofGrey", x, h, z, w - 0.8, 0.25, d - 0.8);
    B.box("house3", x + w * 0.2, h, z - d * 0.2, 2.8, 2, 2.8);
    for (let f = 0; f * 2.6 + 3 < h; f++) [-1, 1].forEach(s => { B.box("frame", x + s * w * 0.23, 1.4 + f * 2.6, z, w * 0.2, 1.2, d + 0.12); B.box("frame", x, 1.4 + f * 2.6, z + s * d * 0.23, w + 0.12, 1.2, d * 0.2); });
  }

  /* ---------- 벤치·가로등 ---------- */
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) / 10 * Math.PI * 2, x = px + Math.cos(a) * (pr - 1.4), z = pz + Math.sin(a) * (pr - 1.4);
    if (Math.abs(x) < 12) continue;
    B.box("frame", x, 0, z, 0.22, 5, 0.22); B.box("lamp", x, 5, z, 0.55, 0.8, 0.55); B.box("frame", x, 5.8, z, 0.85, 0.14, 0.85);
    const b = a + 0.2, bx = px + Math.cos(b) * (pr - 1.6), bz = pz + Math.sin(b) * (pr - 1.6);
    B.box("wood", bx, 0.5, bz, 0.8, 0.18, 2.8, -b); B.box("frame", bx, 0, bz, 0.5, 0.5, 2.2, -b);
  }
  B.build(scene);

  /* ---------- 서림제 ---------- */
  const fest = new T.Group(); scene.add(fest); fest.visible = false;
  {
    const f = Batch(), roofs = { white: [], black: [] };
    const tent = (x, z, w, d, c, rot) => {
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(p => { const q = at(p[0] * w * 0.46, p[1] * d * 0.46); f.box("silver", q[0], 0.2, q[1], 0.16, 3, 0.16); });
      f.box(c, x, 3.1, z, w, 0.5, d, rot);
      const t = at(0, d * 0.28); f.box(c === "black" ? "silver" : "wood", t[0], 0.2, t[1], w * 0.8, 1, 0.8, rot);
      roofs[c].push([x, z, w, d, rot]);
    };
    /* 학과 부스: 광장 둘레 */
    [-2.75, -2.45, -0.7, -0.4, 0.55, 0.8, 2.35, 2.6].forEach(a => tent(px + Math.cos(a) * 23, pz + Math.sin(a) * 23, 4.6, 4.2, "white", -a - Math.PI / 2));
    /* BACKSTAGE: 블랙 커튼, 실버 행거, 전신 거울 */
    const bx = px + 21.5, bz = pz + 1;
    tent(bx, bz, 11, 7, "black", -Math.PI / 2);
    f.box("black", bx + 3.4, 0.2, bz, 0.2, 3, 11); [-5.4, 5.4].forEach(v => f.box("black", bx + 1.6, 0.2, bz + v, 3.6, 3, 0.2));
    f.box("silver", bx + 2.6, 2.2, bz - 2.5, 0.12, 0.12, 4); [0, 1, 2, 3, 4].forEach(i => f.box(["pink", "purple", "white", "silver", "brick"][i], bx + 2.6, 1, bz - 4 + i * 0.75, 0.5, 1.2, 0.14));
    f.box("metal", bx + 2.9, 0.2, bz + 2.6, 0.14, 2.4, 1.3);
    [[-7, -3.4], [-7, 0], [-7, 3.4]].forEach(p => { f.box("wood", bx + p[0], 1, bz + p[1], 1.5, 0.14, 1.5); f.box("frame", bx + p[0], 0.2, bz + p[1], 0.2, 0.8, 0.2); });
    f.box("black", bx - 3.6, 3.4, bz, 0.3, 1.9, 11.4); f.box("black", bx, 3.4, bz + 5.6, 7.2, 1.9, 0.3);
    props.people(fest, crowd);
    /* 운동장 메인 무대 */
    const [fx, fz] = F.field.pos;
    f.box("black", fx, 0.4, fz - 9, 22, 1.4, 9); f.box("black", fx, 1.8, fz - 13, 20, 8, 0.5); f.box("purple", fx, 3, fz - 12.6, 14, 5.4, 0.3);
    [-10.6, 10.6].forEach(u => { [-13, -5].forEach(v => f.box("silver", fx + u, 0.4, fz + v, 0.6, 10.4, 0.6)); f.box("frame", fx + u * 1.22, 0.4, fz - 6, 1.8, 6, 1.8); });
    f.box("silver", fx, 10.6, fz - 9, 22.5, 0.6, 9);
    for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) f.box("white", fx - 8.4 + i * 2.4, 0.4, fz + 1 + k * 2.6, 1.1, 0.7, 0.9);
    /* 현수막 */
    [-1, 1].forEach(s => [58, 66].forEach(z => { f.box("frame", s * 8.4, 0, z, 0.2, 6, 0.2); f.box("purple", s * 7.7, 2.6, z, 1.1, 3, 0.08); f.box("pink", s * 9.1, 2.6, z, 1.1, 3, 0.08); }));
    f.build(fest);
    for (const c in roofs) roofs[c].forEach(([x, z, w, d, rot]) => {
      const g = new T.ConeGeometry(Math.SQRT1_2, 1.6, 4); g.rotateY(Math.PI / 4); g.scale(w, 1, d);
      const m = new T.Mesh(g, mat(c)); m.position.set(x, 4.4, z); m.rotation.y = rot; m.castShadow = true; fest.add(m);
    });
    fest.userData.sign = [["서림제", "", fx, 4.4, fz - 12.4, 11, 3, 0], ["BACKSTAGE", "", bx - 3.8, 4.35, bz, 9, 1.6, -Math.PI / 2], ["BACKSTAGE", "", bx, 4.35, bz + 5.8, 6.4, 1.6, 0]];
  }

  /* ---------- 글자 간판 (글꼴 로드 후) ---------- */
  function textPlane(s, parent) {
    const c = document.createElement("canvas"), k = 512 / s.w; c.width = 512; c.height = Math.max(32, Math.round(s.h * k));
    const g = c.getContext("2d"), fam = '"IBM Plex Sans KR","Malgun Gothic",sans-serif', main = s.sub ? 0.56 : 0.82;
    let px1 = c.height * main; g.font = `700 ${px1}px ${fam}`;
    px1 *= Math.min(1, 480 / g.measureText(s.text).width);
    g.fillStyle = s.color; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `700 ${px1}px ${fam}`; g.fillText(s.text, 256, s.sub ? c.height * 0.36 : c.height / 2);
    if (s.sub) { g.font = `600 ${c.height * 0.2}px ${fam}`; g.fillText(s.sub, 256, c.height * 0.82); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(s.w, s.h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.position.set(s.x, s.y, s.z + (s.rot ? 0 : 0.1)); m.rotation.y = s.rot; parent.add(m);
  }

  /* ---------- 선택 영역과 바닥 테두리 ---------- */
  const hits = [], outlines = {};
  D.facilities.forEach(f => {
    const [w, d, h] = f.size, y0 = f.id === "main" ? 3 : 0, hh = h ? h + y0 : 1;
    const hit = new T.Mesh(new T.BoxGeometry(w, hh, d), new T.MeshBasicMaterial());
    hit.position.set(f.pos[0], hh / 2, f.pos[1]); hit.visible = false; hit.userData.id = f.id;
    hit.updateMatrixWorld(); hits.push(hit); scene.add(hit);
    const o = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xe0a526 }), g = 1.6, t = 0.9;
    if (f.id === "plaza") { const r = new T.Mesh(new T.RingGeometry(pr + 0.2, pr + 1.3, 96), m); r.rotation.x = -Math.PI / 2; o.add(r); }
    else [[0, d / 2 + g, w + g * 2 + t, t], [0, -d / 2 - g, w + g * 2 + t, t], [w / 2 + g, 0, t, d + g * 2], [-w / 2 - g, 0, t, d + g * 2]]
      .forEach(e => { const b = new T.Mesh(unitBox, m); b.position.set(e[0], 0, e[1]); b.scale.set(e[2], 0.3, e[3]); o.add(b); });
    o.position.set(f.pos[0], y0 + 0.4, f.pos[1]); o.visible = false; scene.add(o); outlines[f.id] = o;
  });

  return {
    hits, outlines, labelY,
    drawSigns() {
      signs.forEach(s => textPlane(s, scene));
      fest.userData.sign.forEach(a => textPlane({ text: a[0], sub: a[1], x: a[2], y: a[3], z: a[4], w: a[5], h: a[6], rot: a[7], color: "#ffffff" }, fest));
    },
    sky: M.setSky, dome: M.dome,
    setFestival(on) { fest.visible = on; props.paint(on); }
  };
};
