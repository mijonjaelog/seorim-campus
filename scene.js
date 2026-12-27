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
  const R = curve.getSpacedPoints(360);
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
    return (main + west) * smooth(-128, -168, z);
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
  /* 정문 앞 횡단보도: 줄은 차가 다니는 방향(x)으로 길고, 사람은 정문 쪽(z)으로 줄을 밟으며 건넌다 */
  B.box("asphalt", 0, 0.04, 84, 13, 0.1, 10.9);                       // 중앙선을 끊는다
  for (let i = -4; i <= 4; i++) B.box("line", 0, 0.12, 84 + i * 1.2, 12, 0.05, 0.62);
  [-1, 1].forEach(s => B.box("line", s * 8.6, 0.1, 84 - s * 2.9, 0.5, 0.06, 4.9));   // 우측통행 정지선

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

  /* 광장 바닥의 나침반별 */
  for (const [r, n, w, y] of [[5.6, 4, 0.52, 0.3], [8.4, 0, 0.42, 0.33]]) ["gold", "goldDark"].forEach((name, side) => {
    const v = [];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + n * Math.PI / 16, b = a + (side ? w : -w), t = [[0, 0], [Math.cos(b) * 3.7, Math.sin(b) * 3.7], [Math.cos(a) * r, Math.sin(a) * r]]; if (!side) t.reverse(); t.forEach(p => v.push(p[0], 0, p[1])); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, mat(name)); m.position.set(px, y, pz); m.receiveShadow = true; scene.add(m);
  });

  /* ---------- 수목 ---------- */
  const trees = [];   // [x, y, z, scale, kind]
  const tree = (x, y, z, s, kind) => trees.push([x, y, z, s, kind || 0]);
  function planter(x, z, r) {
    const wall = new T.Mesh(new T.CylinderGeometry(r, r, 0.8, 28), mat("granite")); wall.position.set(x, 0.5, z);
    const bush = new T.Mesh(new T.CylinderGeometry(r - 0.4, r - 0.3, 0.7, 20), mat("hedge")); bush.position.set(x, 0.75, z);
    for (let i = 0; i < 9; i++) { const a = i * 0.785, q = i ? r * 0.6 : 0; tree(x + Math.cos(a) * q, 0.9, z + Math.sin(a) * q, 0.26 + rnd() * 0.08, 3); }
    [wall, bush].forEach(m => { m.castShadow = m.receiveShadow = true; scene.add(m); });
    tree(x, 0.8, z, 1.05, 4);
  }
  planter(px, pz, 3.2);
  [[-14, -12], [14, -12], [-17, 9], [17, 9]].forEach(p => planter(px + p[0], pz + p[1], 2.5));

  /* ---------- 건물 ---------- */
  const labelY = {};
  const signs = [], crests = [];                       // 글자 간판과 휘장
  const crest = (x, y, z, h, rot) => crests.push([x, y, z, h, rot || 0]);
  const sign = (text, sub, x, y, z, w, h, rot, color) => signs.push({ text, sub, x, y, z, w, h, rot: rot || 0, color: color || "#142b49" });
  const { doors } = window.CampusBuildings({ scene, B, F, D, mat, rnd, tree, sign, crest, labelY });

  { /* 08 운동장 */
    /* 긴 쪽이 남북이면 (u, v)를 바꿔 그린다 */
    const [x, z] = F.field.pos, [w, d] = F.field.size, tall = d > w, len = Math.max(w, d), wid = Math.min(w, d);
    const pill = (hw, hr) => {
      const s = new T.Shape(), k = hw - hr;
      s.moveTo(-k, -hr); s.lineTo(k, -hr); s.absarc(k, 0, hr, -Math.PI / 2, Math.PI / 2); s.lineTo(-k, hr); s.absarc(-k, 0, hr, Math.PI / 2, Math.PI * 1.5); return s;
    };
    const lay = (hw, hr, n, y) => { const m = flat(pill(hw, hr), n, y); m.position.set(x, y, z); if (tall) m.rotation.y = Math.PI / 2; };
    const put = (n, u, y, v, a, h, b) => tall ? B.box(n, x + v, y, z + u, b, h, a) : B.box(n, x + u, y, z + v, a, h, b);
    lay(len / 2 + 1.5, wid / 2 + 1.5, "granite", 0.06);
    let y = 0.1;
    for (let i = 0; i <= 4; i++) { lay(len / 2 - i * 1.35, wid / 2 - i * 1.35, "line", y); lay(len / 2 - i * 1.35 - 0.14, wid / 2 - i * 1.35 - 0.14, "track", y + 0.025); y += 0.05; }
    lay(len / 2 - 6.9, wid / 2 - 6.9, "turf", y);
    const L = len - 28, W = wid - 19, box = W * 0.56;
    for (let i = 0; i < 8; i += 2) put("turf2", -L / 2 + (i + 0.5) * L / 8, y, 0, L / 8, 0.03, W);
    const ln = (u, v, a, b2) => put("line", u, y + 0.02, v, a, 0.04, b2);
    ln(0, W / 2, L, 0.22); ln(0, -W / 2, L, 0.22); ln(L / 2, 0, 0.22, W); ln(-L / 2, 0, 0.22, W); ln(0, 0, 0.22, W);
    disc(x, z, 4.6, "line", y + 0.07, 4.38);
    [-1, 1].forEach(s => {
      ln(s * (L / 2 - 6), 0, 0.22, box); ln(s * (L / 2 - 3), box / 2, 6, 0.22); ln(s * (L / 2 - 3), -box / 2, 6, 0.22);
      [-2.6, 2.6].forEach(v => put("white", s * (L / 2 + 0.2), y, v, 0.2, 2, 0.2)); put("white", s * (L / 2 + 0.2), y + 2, 0, 0.2, 0.2, 5.4);
    });
    /* 북쪽 안전망 */
    for (let i = 0; i < 8; i++) B.box("unit", x - w / 2 + 1 + i * (w - 2) / 7, 0, z - d / 2 - 2.6, 0.25, 6, 0.25);
    [2, 4, 5.9].forEach(h => B.box("unit", x, h, z - d / 2 - 2.6, w - 2, 0.1, 0.1));
    /* 작은 구장 */
    { const [cx, cz] = D.court.pos, [cw, cd] = D.court.size, q = (u, v, a, b) => B.box("line", cx + u, 0.17, cz + v, a, 0.04, b);
      B.box("granite", cx, 0, cz, cw + 1.4, 0.1, cd + 1.4); B.box("turf2", cx, 0.02, cz, cw, 0.14, cd);
      [-1, 1].forEach(s => { q(0, s * (cd / 2 - 0.5), cw - 1, 0.16); q(s * (cw / 2 - 0.5), 0, 0.16, cd - 1); q(s * (cw / 2 - 3.5), 0, 0.16, 4.5); [-1, 1].forEach(t => q(s * (cw / 2 - 2), t * 2.25, 3, 0.16)); }); q(0, 0, 0.16, cd - 1); disc(cx, cz, 1.7, "line", 0.22, 1.54); }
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
    sign("서림대학교", "", x - 8, 1.75, z + 1.21, 2.1, 0.7); crest(x - 8, 3.35, z + 1.24, 2); crest(x + 8, 3.35, z + 1.24, 2);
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
  [-1, 1].forEach(s => [54.5, 60.5, 66.5].forEach(z => tree(s * 10.4, 0, z, 1, 4)));   // 정문에서 광장까지 은행나무 길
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
    { const [cx, cz] = D.court.pos, [cw, cd] = D.court.size; if (Math.abs(x - cx) < cw / 2 + m && Math.abs(z - cz) < cd / 2 + m) return false; }
    if (Math.abs(x) < 52 + m && z > -44 - m && z < -13 + m) return false;
    if (Math.abs(x) < 13 && z < 0 && z > -14) return false;
    for (const b of blocks) if (b.no && Math.abs(x - b.pos[0]) < b.size[0] / 2 + 2 && z > b.pos[1] && z < b.pos[1] + b.size[1] / 2 + 12) return false;   // 건물 앞면을 가리지 않는다
    for (const b of blocks) if (Math.abs(x - b.pos[0]) < b.size[0] / 2 + m && Math.abs(z - b.pos[1]) < b.size[1] / 2 + m) return false;
    for (const p of D.paths) for (let i = 1; i < p.pts.length; i++) {
      const [ax, az] = p.pts[i - 1], [bx, bz] = p.pts[i], l = (bx - ax) ** 2 + (bz - az) ** 2;
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l));
      if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < p.w / 2 + 1.8) return false;
    }
    return true;
  }
  for (let i = 0, n = 0; i < 8000 && n < 185; i++) {
    const x = -116 + rnd() * 237, z = -112 + rnd() * 190;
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
  props.trees(trees.filter(t => t[4] !== 3 || !(onPath(t[0], t[2]) || doors.some(q => Math.hypot(q[0] - t[0], q[1] - t[2]) < 3.8))));

  /* 건물이 바닥에 닿는 부분의 은은한 그늘 */
  blocks.forEach(b => {
    const [w, d] = b.size, m = 5, k = 256 / (Math.max(w, d) + m * 2), c = document.createElement("canvas"); c.width = (w + m * 2) * k; c.height = (d + m * 2) * k;
    const g = c.getContext("2d"), n = 14;
    for (let i = 0; i < n; i++) { const e = m * (1 - i / n) * 0.9; g.fillStyle = "rgba(20,24,18,.075)"; g.fillRect((m - e) * k, (m - e) * k, (w + e * 2) * k, (d + e * 2) * k); }
    const q = new T.Mesh(new T.PlaneGeometry(w + m * 2, d + m * 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    q.rotation.x = -Math.PI / 2; q.position.set(b.pos[0], b.id === "main" ? 3.12 : 0.13, b.pos[1]); scene.add(q);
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
  [[-6, 2], [1, 5], [7, 3], [6.1, 3]].forEach(([u, i]) => walkers.push([u, 3 - Math.floor((0.45 + i * 0.9) / 0.54) * 0.2 + 0.02, -13 + 0.45 + i * 0.9, u < 0 ? 0 : Math.PI]));
  for (let i = 12; i < R.length - 12; i += 11) { const a = off(i, i % 2 ? 7.9 : -7.7), t = Math.atan2(R[i + 1].x - R[i].x, R[i + 1].z - R[i].z); walkers.push([a[0], 0.05, a[1], t + (rnd() < 0.5 ? 0 : Math.PI)]); }
  for (let i = 0; i < 40; i++) crowd.push([F.field.pos[0] - 11 + rnd() * 22, 0.42, F.field.pos[1] - 9.5 + rnd() * 15, Math.PI]);
  [[-3.6, -3.2, 0], [-2.7, -3, 0], [2.4, 2.2, Math.PI], [4, -0.6, Math.PI]].forEach(([u, v, t]) => walkers.push([u, 0.17, 84 + v, t]));   // 횡단보도를 건너는 사람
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
    B.box("frame", x + 0.6, 4.62, z, 1.1, 0.07, 0.07); B.box("navy", x + 0.68, 2.5, z, 0.95, 2.1, 0.05); B.box("gold", x + 0.68, 2.4, z, 0.95, 0.1, 0.06); [1, -1].forEach(s => crest(x + 0.68, 3.62, z + s * 0.04, 1.05, s < 0 ? Math.PI : 0));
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
    const fx = F.field.pos[0], fz = F.field.pos[1] - 10;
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

  /* 휘장: 그림 하나를 여러 곳에 붙인다 */
  const crestImg = new Image(), ready = new Promise(ok => { crestImg.onload = crestImg.onerror = ok; }); crestImg.src = window.SEORIM_EMBLEM;
  function drawCrests() {
    if (!crestImg.naturalWidth) return;
    const t = new T.Texture(crestImg); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true;
    const m = new T.InstancedMesh(new T.PlaneGeometry(crestImg.naturalWidth / crestImg.naturalHeight, 1), new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, depthWrite: false }), crests.length), o = new T.Object3D();
    crests.forEach(([x, y, z, h, rot], i) => { o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(h); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.frustumCulled = false; scene.add(m);
  }

  /* ---------- 선택 영역과 바닥 테두리 ---------- */
  const hits = [], outlines = {};
  D.facilities.forEach(f => {
    const [w, d, h] = f.size, y0 = f.id === "main" ? 3 : 0, hh = h ? h + y0 : 1;
    const hit = new T.Mesh(new T.BoxGeometry(w, hh, d), new T.MeshBasicMaterial());
    hit.position.set(f.pos[0], hh / 2, f.pos[1]); hit.visible = false; hit.userData.id = f.id;
    hit.updateMatrixWorld(); hits.push(hit); scene.add(hit);
    const o = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xc7ab75, toneMapped: false }), g = 1.6, t = 0.9;
    if (f.id === "plaza") { const r = new T.Mesh(new T.RingGeometry(pr + 0.2, pr + 1.3, 96), m); r.rotation.x = -Math.PI / 2; o.add(r); }
    else [[0, d / 2 + g, w + g * 2 + t, t], [0, -d / 2 - g, w + g * 2 + t, t], [w / 2 + g, 0, t, d + g * 2], [-w / 2 - g, 0, t, d + g * 2]]
      .forEach(e => { const b = new T.Mesh(unitBox, m); b.position.set(e[0], 0, e[1]); b.scale.set(e[2], 0.3, e[3]); o.add(b); });
    o.position.set(f.pos[0], y0 + 0.4, f.pos[1]); o.visible = false; scene.add(o); outlines[f.id] = o;
  });

  return {
    hits, outlines, labelY, ready,
    drawSigns() {
      drawCrests();
      signs.forEach(s => textPlane(s, scene));
      fest.userData.sign.forEach(a => textPlane({ text: a[0], sub: a[1], x: a[2], y: a[3], z: a[4], w: a[5], h: a[6], rot: a[7], color: "#ffffff" }, fest));
    },
    sky: M.setSky, dome: M.dome,
    setFestival(on) { fest.visible = on; props.paint(on); }
  };
};
