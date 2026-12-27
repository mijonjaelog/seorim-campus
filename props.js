/* 나무·관목, 사람, 자동차 */
window.CampusProps = function (scene, mat, rnd) {
  "use strict";
  const T = THREE, dummy = new T.Object3D(), col = new T.Color();

  /* ---------- 나뭇잎 ---------- */
  function leafTextures() {
    const S = 256, a = document.createElement("canvas"), b = document.createElement("canvas"); a.width = a.height = b.width = b.height = S;
    const g = a.getContext("2d"), m = b.getContext("2d");
    g.fillStyle = "#b4b4b4"; g.fillRect(0, 0, S, S); m.fillStyle = "#000"; m.fillRect(0, 0, S, S);
    for (let i = 0; i < 230; i++) {
      const t = rnd() * 6.283, r = Math.sqrt(rnd()) * 112, x = S / 2 + Math.cos(t) * r, y = S / 2 + Math.sin(t) * r, rot = rnd() * 6.283, w = 6 + rnd() * 5, l = w * (1.5 + rnd() * 0.6);
      const v = Math.round(158 + rnd() * 97);
      for (const [q, f] of [[g, `rgb(${v},${v},${v})`], [m, "#fff"]]) { q.save(); q.translate(x, y); q.rotate(rot); q.fillStyle = f; q.beginPath(); q.moveTo(-l, 0); q.quadraticCurveTo(0, -w, l, 0); q.quadraticCurveTo(0, w, -l, 0); q.fill(); q.restore(); }
    }
    m.fillStyle = "#fff"; m.beginPath(); m.arc(S / 2, S / 2, 26, 0, 7); m.fill();
    const map = new T.CanvasTexture(a), alpha = new T.CanvasTexture(b); map.encoding = T.sRGBEncoding; map.anisotropy = alpha.anisotropy = 4;
    return { map, alpha };
  }
  const leafTex = leafTextures();

  /* 잎 뭉치 카드로 만든 수관. 법선은 바깥쪽을 향해 부드럽게 음영이 진다. */
  function crown(lobes, cards, size, core) {
    const P = [], NN = [], UV = [], C = [], IX = [], c0 = new T.Vector3(0, 4.5, 0);
    const put = (p, u, v, ao) => { const n = p.clone().sub(c0); n.y += 0.5; n.normalize(); P.push(p.x, p.y, p.z); NN.push(n.x, n.y, n.z); UV.push(u, v); C.push(ao, ao, ao); };
    const shade = p => Math.min(1, 0.42 + 0.17 * p.distanceTo(c0) + 0.07 * (p.y - 3));
    lobes.forEach(l => {                                    // 속이 비쳐 보이지 않게 하는 심
      const g = new T.IcosahedronGeometry(l[3] * core, 1), q = g.attributes.position, base = P.length / 3;
      for (let i = 0; i < q.count; i++) { put(new T.Vector3(q.getX(i) + l[0], q.getY(i) * 0.9 + l[1], q.getZ(i) + l[2]), 0.5, 0.5, 0.58); IX.push(base + i); }
    });
    const total = lobes.reduce((s, l) => s + l[3] ** 2, 0);
    lobes.forEach(l => {
      const n = Math.round(cards * l[3] ** 2 / total);
      for (let i = 0; i < n; i++) {
        const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + rnd(), r = Math.sqrt(1 - y * y), d = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        const p = d.clone().multiplyScalar(l[3] * (0.82 + rnd() * 0.24)); p.y *= 0.9; p.add(new T.Vector3(l[0], l[1], l[2]));
        const n2 = d.clone().add(new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.3)).normalize();
        const u = new T.Vector3(0, 1, 0.01).cross(n2).normalize().applyAxisAngle(n2, rnd() * 6.28), v = n2.clone().cross(u), s = size * (0.8 + rnd() * 0.5) / 2, k = P.length / 3;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(e => { const w = p.clone().addScaledVector(u, e[0] * s).addScaledVector(v, e[1] * s); put(w, (e[0] + 1) / 2, (e[1] + 1) / 2, shade(w)); });
        IX.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    });
    const g = new T.BufferGeometry();
    [["position", P, 3], ["normal", NN, 3], ["uv", UV, 2], ["color", C, 3]].forEach(a => g.setAttribute(a[0], new T.Float32BufferAttribute(a[1], a[2])));
    g.setIndex(IX); return g;
  }
  const leafMat = new T.MeshLambertMaterial({ map: leafTex.map, alphaMap: leafTex.alpha, vertexColors: true, side: T.DoubleSide, alphaTest: 0.4 });
  leafMat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;")
      .replace("#include <alphatest_fragment>", `vec2 du_ = fwidth(vUv) * 256.0; diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(du_, du_), 1.0))) * 0.28;
        if (diffuseColor.a < 0.42) discard;`);
  };
  const leafDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, alphaMap: leafTex.alpha, map: leafTex.map, alphaTest: 0.4, side: T.DoubleSide });

  const GREEN = [0x86a94a, 0x76a043, 0x94b455, 0x6a9440], AUTUMN = [0xf0b429, 0xc93a26, 0xe07a2c, 0xf3c63f, 0xa8322a], HILL = [0x648a42, 0x72964a, 0x587d3c], HILL_A = [0xb9702f, 0x7c8a45, 0xcf7f33, 0x8b8442, 0x9c4c2c], GINKGO = [0x9fb04a, 0xa9b851, 0x93a844], GINKGO_A = [0xf2bd2e, 0xeab22a, 0xf6ca45], BUSH = [0x6d9142, 0x5f853c, 0x7f9f4c], BUSH_A = [0x8c9a44, 0xb5452f, 0x7d8f42, 0xc9772f];
  const layers = [];
  /* list: [x, y, z, 크기, 종류(0 교내 1 가로수 2 산 3 관목 4 은행나무)] */
  function trees(list) {
    const L = [
      [[0, 4.6, 0, 1.95], [1.25, 4.0, 0.5, 1.35], [-1.1, 4.2, -0.6, 1.4], [0.2, 5.9, -0.3, 1.35], [-0.3, 3.9, 1.2, 1.15]],
      [[0, 4.4, 0, 1.8], [0.9, 5.4, 0.3, 1.35], [-0.9, 5.0, 0.6, 1.3], [0.3, 3.8, -1.2, 1.3], [-0.2, 6.3, 0, 0.95]],
      [[0, 4.9, 0, 1.7], [-1.3, 4.3, 0.2, 1.25], [1.1, 4.7, -0.8, 1.3], [0.6, 3.8, 1.1, 1.2], [-0.2, 6.0, 0.4, 1.2]]
    ];
    const near = list.filter(t => t[4] !== 2), hill = list.filter(t => t[4] === 2);
    const sets = L.map((l, i) => [crown(l, 190, 1.5, 0.84), near.filter((_, k) => k % 3 === i)]);
    [[[0, 3.6, 0, 2.6], [1.1, 4.3, 0.6, 1.7], [-1, 3.2, -0.8, 1.9]], [[0, 3.8, 0, 2.4], [-1.1, 4.7, 0.4, 1.7], [1.2, 3, 0.9, 1.8]]]
      .forEach((l, i) => sets.push([crown(l, 42, 2.5, 0.88), hill.filter((_, k) => k % 2 === i)]));
    sets.forEach(([g, items]) => {
      if (!items.length) return;
      const m = new T.InstancedMesh(g, leafMat, items.length); m.customDepthMaterial = leafDepth;
      const seeds = items.map((t, i) => {
        const bush = t[4] === 3, s = t[3], tall = t[4] === 4 ? 1.12 : 1, wide = t[4] === 4 ? 0.88 : 1;
        dummy.position.set(t[0], t[1] - (bush ? 2.6 * s : 0), t[2]); dummy.rotation.set(0, rnd() * 6.283, 0); dummy.scale.set(s * wide * (0.92 + rnd() * 0.16), s * tall, s * wide * (0.92 + rnd() * 0.16)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
        return [rnd(), rnd(), t[4]];
      });
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); layers.push([m, seeds]);
    });
    /* 줄기와 가지 */
    const tr = near.filter(t => t[4] !== 3), wood = new T.InstancedMesh(new T.CylinderGeometry(0.6, 1, 1, 7), mat("wood"), tr.length * 4);
    let n = 0;
    const limb = (t, x, y, z, h, r, tilt, dir) => { dummy.position.set(t[0] + x * t[3], t[1] + y * t[3], t[2] + z * t[3]); dummy.rotation.set(0, dir, tilt, "YXZ"); dummy.scale.set(r * t[3], h * t[3], r * t[3]); dummy.updateMatrix(); wood.setMatrixAt(n++, dummy.matrix); };
    tr.forEach(t => {
      limb(t, 0, 1.8, 0, 3.6, 0.26, 0, 0); const a = rnd() * 6;
      for (let k = 0; k < 3; k++) { const d = a + k * 2.1; limb(t, -Math.cos(d) * 0.5, 3.1, Math.sin(d) * 0.5, 1.9, 0.12, 0.62, d); }
    });
    dummy.rotation.order = "XYZ"; wood.castShadow = wood.receiveShadow = true; wood.frustumCulled = false; scene.add(wood);
    paint(false);
  }
  function paint(autumn) {
    layers.forEach(([m, seeds]) => {
      seeds.forEach(([h, v, kind], i) => {
        const set = kind === 2 ? (autumn ? HILL_A : HILL) : kind === 3 ? (autumn ? BUSH_A : BUSH) : kind === 4 ? (autumn ? GINKGO_A : GINKGO) : autumn ? AUTUMN : GREEN;
        m.setColorAt(i, col.set(set[Math.floor(h * set.length)]).multiplyScalar(0.92 + v * 0.3));
      });
      m.instanceColor.needsUpdate = true;
    });
  }

  /* ---------- 사람 ---------- */
  const skin = new T.MeshStandardMaterial({ color: 0xe0b594, roughness: 0.8 }), cloth = new T.MeshStandardMaterial({ roughness: 0.9 });
  const TOPS = [0x2e3a4c, 0xe8e4da, 0x7b2f35, 0x4b6353, 0xb98d4f, 0x5b6f8f, 0x1f2226, 0xc7b8a4, 0x8f6f9c], PANTS = [0x26303f, 0x3a3a3c, 0x77684f, 0x515c6b], HAIR = [0x1f1a18, 0x2b211c, 0x4a3426];
  function people(parent, spots) {   // [x, y, z, 방향]
    const n = spots.length, part = (g, m, k) => { const q = new T.InstancedMesh(g, m, n * (k || 1)); q.castShadow = true; q.frustumCulled = false; parent.add(q); return q; };
    const body = part(new T.CylinderGeometry(0.2, 0.25, 0.72, 8), cloth), legs = part(new T.CylinderGeometry(0.11, 0.08, 0.86, 6), cloth, 2), arms = part(new T.CylinderGeometry(0.075, 0.06, 0.68, 6), cloth, 2);
    const head = part(new T.SphereGeometry(0.145, 10, 8), skin), hair = part(new T.SphereGeometry(0.165, 10, 6, 0, 6.3, 0, 1.75), cloth);
    const at = (mesh, i, s, f, u, y, tilt) => { dummy.position.set(s[0] + Math.cos(s[3]) * u + Math.sin(s[3]) * f, s[1] + y * 1.12, s[2] - Math.sin(s[3]) * u + Math.cos(s[3]) * f); dummy.rotation.set(tilt, s[3], 0, "YXZ"); dummy.scale.setScalar(1.12); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); };
    spots.forEach((s, i) => {
      const st = 0.1 + rnd() * 0.26, top = TOPS[Math.floor(rnd() * TOPS.length)], pant = PANTS[Math.floor(rnd() * PANTS.length)];
      at(body, i, s, 0, 0, 1.2, 0); body.setColorAt(i, col.set(top)); at(head, i, s, 0, 0, 1.7, 0); at(hair, i, s, -0.02, 0, 1.73, -0.25); hair.setColorAt(i, col.set(HAIR[i % 3]));
      [-1, 1].forEach((k, j) => { at(legs, i * 2 + j, s, k * st * -0.45, k * 0.11, 0.43, k * st); legs.setColorAt(i * 2 + j, col.set(pant)); at(arms, i * 2 + j, s, k * st * 0.4, k * 0.28, 1.2, -k * st); arms.setColorAt(i * 2 + j, col.set(top)); });
    });
    dummy.rotation.order = "XYZ";
  }

  /* ---------- 자동차 ---------- */
  function cars(spots) {   // [x, z, 방향]
    const profile = (pts, w) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); const g = new T.ExtrudeGeometry(s, { depth: w - 0.24, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 2 }); g.translate(0, 0, -(w - 0.24) / 2); return g; };
    const n = spots.length, mk = (g, m, k) => { const q = new T.InstancedMesh(g, m, n * (k || 1)); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; scene.add(q); return q; };
    const shell = mk(profile([[-2.2, 0.38], [2.2, 0.38], [2.25, 0.78], [1.25, 0.98], [-1.95, 1.0], [-2.25, 0.85]], 1.85), new T.MeshStandardMaterial({ roughness: 0.28, metalness: 0.25 }));
    const cabin = mk(profile([[-1.75, 1.02], [1.05, 1.02], [0.35, 1.46], [-1.2, 1.46]], 1.62), mat("glass")), top = mk(profile([[-1.15, 1.5], [0.3, 1.5], [0.25, 1.54], [-1.1, 1.54]], 1.55), shell.material);
    const wg = new T.CylinderGeometry(0.36, 0.36, 0.24, 14); wg.rotateX(Math.PI / 2); const wheel = mk(wg, mat("frame"), 4);
    const lampG = new T.BoxGeometry(0.1, 0.16, 1.5); const front = mk(lampG, mat("lamp"));
    const COL = [0xf2f2f0, 0x23262a, 0xb9bec2, 0x7c2a2a, 0x2f4766, 0x8f959a];
    spots.forEach((s, i) => {
      const set = (m, k, u, y, v) => { dummy.position.set(s[0] + Math.cos(s[2]) * u + Math.sin(s[2]) * v, y, s[1] - Math.sin(s[2]) * u + Math.cos(s[2]) * v); dummy.rotation.set(0, s[2], 0); dummy.scale.setScalar(1.1); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); };
      set(shell, i, 0, 0.1, 0); set(cabin, i, 0, 0.1, 0); set(top, i, 0, 0.1, 0); set(front, i, 2.5, 0.85, 0); col.set(COL[Math.floor(rnd() * COL.length)]); shell.setColorAt(i, col); top.setColorAt(i, col);
      [[1.5, 0.9], [1.5, -0.9], [-1.5, 0.9], [-1.5, -0.9]].forEach((w, k) => set(wheel, i * 4 + k, w[0], 0.5, w[1]));
    });
  }

  return { trees, paint, people, cars };
};
