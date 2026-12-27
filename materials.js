/* 재질: 코드로 그린 질감(벽돌·석재·보도블록·잔디 등)과 하늘 */
window.CampusMaterials = function () {
  "use strict";
  const T = THREE;
  let seed = 77;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const clamp = v => Math.max(0, Math.min(255, v));

  function canvas(draw, size) {
    const c = document.createElement("canvas"); c.width = c.height = size || 512;
    draw(c.getContext("2d"), c.width);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return t;
  }
  function grain(g, s, amount) {
    const d = g.getImageData(0, 0, s, s), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const n = (rnd() - 0.5) * amount; a[i] = clamp(a[i] + n); a[i + 1] = clamp(a[i + 1] + n); a[i + 2] = clamp(a[i + 2] + n); }
    g.putImageData(d, 0, 0);
  }
  /* 경계가 이어지는 얼룩 */
  function blotch(g, s, n, r0, r1, colors, alpha) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * s, y = rnd() * s, r = r0 + rnd() * (r1 - r0), c = colors[Math.floor(rnd() * colors.length)];
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        if (x + ox + r < 0 || x + ox - r > s || y + oy + r < 0 || y + oy - r > s) continue;
        const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        q.addColorStop(0, `rgba(${c},${alpha})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }
  /* 엇갈려 쌓은 블록 무늬 */
  function bond(base, vary, joint, cols, rows, gap, shift) {
    return (g, s) => {
      g.fillStyle = joint; g.fillRect(0, 0, s, s);
      const w = s / cols, h = s / rows;
      for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
        const o = shift ? (r % 2) * w * 0.5 : 0;
        if (c === -1) seed = 1000 + r * 31 + cols;                    // 좌우 끝이 같은 색으로 이어지게
        const k = (Math.sin((((c + cols) % cols) + 1) * 12.9898 + (r + 1) * 78.233) * 43758.5453) % 1, v = (k - Math.trunc(k)) * vary;
        g.fillStyle = `rgb(${base.map((b, i) => Math.round(clamp(b + v * (i ? 0.75 : 1)))).join()})`;
        g.fillRect(c * w + o + gap / 2, r * h + gap / 2, w - gap, h - gap);
      }
      grain(g, s, 14);
    };
  }

  const tex = {
    brick: canvas(bond([132, 90, 75], 24, "#a08d82", 10, 32, 3, true), 1024),
    brickDark: canvas(bond([114, 78, 66], 20, "#8c7b72", 10, 32, 3, true), 1024),
    stone: canvas((g, s) => { bond([205, 200, 192], 8, "#8f887d", 3, 6, 3, false)(g, s); blotch(g, s, 40, 40, 200, ["120,112,100", "250,246,238"], 0.07); }, 1024),
    plaza: canvas(bond([186, 136, 112], 30, "#a28a7a", 8, 16, 2, true)),
    slab: canvas(bond([205, 193, 175], 20, "#a69b8b", 4, 8, 2, true)),
    walk: canvas(bond([190, 184, 173], 16, "#958f85", 8, 8, 2, false)),
    asphalt: canvas((g, s) => { g.fillStyle = "#5d6063"; g.fillRect(0, 0, s, s); blotch(g, s, 40, 30, 120, ["40,42,46", "130,130,130"], 0.12); grain(g, s, 34); }),
    grass: canvas((g, s) => { g.fillStyle = "#6f8c46"; g.fillRect(0, 0, s, s); blotch(g, s, 150, 14, 70, ["88,120,50", "140,160,84", "70,104,46", "120,140,66"], 0.32); grain(g, s, 30); }),
    turf: canvas((g, s) => { g.fillStyle = "#4f8f42"; g.fillRect(0, 0, s, s); blotch(g, s, 60, 20, 60, ["60,130,50", "96,156,80"], 0.18); grain(g, s, 20); }),
    roof: canvas((g, s) => { g.fillStyle = "#b9b6ae"; g.fillRect(0, 0, s, s); blotch(g, s, 50, 20, 110, ["120,116,108", "225,222,214", "140,134,120"], 0.16); g.strokeStyle = "rgba(90,86,80,.35)"; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.strokeRect(i * s / 4, -4, s / 4, s + 8); } grain(g, s, 16); }),
    plain: canvas((g, s) => { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, s, s); blotch(g, s, 40, 20, 90, ["200,196,190", "255,255,255"], 0.2); grain(g, s, 12); }, 256),
    metal: canvas((g, s) => { g.fillStyle = "#eef1f2"; g.fillRect(0, 0, s, s); for (let i = 0; i < 16; i++) { g.fillStyle = "rgba(80,90,96,.4)"; g.fillRect(i * s / 16, 0, 2, s); g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(i * s / 16 + 2, 0, 3, s); } }, 256),
    track: canvas((g, s) => { g.fillStyle = "#b5573e"; g.fillRect(0, 0, s, s); grain(g, s, 46); }, 256)
  };

  /* 상자 크기와 무관하게 미터 단위로 질감을 입힌다. 벽 아래쪽은 살짝 어둡게. */
  function textured(material, t, metres, macro) {
    const u = { wTex: { value: t }, wScale: { value: 1 / metres }, wMacro: { value: macro || 0 } };
    material.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 wp_ = vec4(transformed, 1.0); vec3 wn_ = objectNormal;
          #ifdef USE_INSTANCING
            wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;
          #endif
          vWP = (modelMatrix * wp_).xyz; vWN = mat3(modelMatrix) * wn_;`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D wTex; uniform float wScale; uniform float wMacro;")
        .replace("#include <map_fragment>", `#include <map_fragment>
          vec3 an_ = abs(normalize(vWN));
          vec2 tuv_ = an_.y > 0.5 ? vWP.xz : an_.x > an_.z ? vWP.zy : vWP.xy;
          diffuseColor.rgb *= texture2D(wTex, tuv_ * wScale).rgb;
          if (wMacro > 0.0) diffuseColor.rgb *= mix(vec3(1.0), texture2D(wTex, tuv_.yx * wScale * 0.137).ggg * 2.1, wMacro);
          if (an_.y < 0.5) diffuseColor.rgb *= mix(0.7, 1.0, smoothstep(-0.5, 5.0, vWP.y));`);
    };
    return material;
  }

  /* 유리창: 칸마다 다른 밝기와 비스듬한 하늘 반사, 불 켜진 창은 천장등과 실내 그림자 */
  function windowed(material, lit) {
    material.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec2 vPane; varying vec2 vQ;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 wp_ = vec4(transformed, 1.0); vec4 c_ = vec4(0.0, 0.0, 0.0, 1.0);
          #ifdef USE_INSTANCING
            wp_ = instanceMatrix * wp_; c_ = instanceMatrix * c_;
          #endif
          vWP = wp_.xyz; vPane = vec2(c_.x + c_.z * 1.7, c_.y); vQ = position.xy + 0.5;`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vWP; varying vec2 vPane; varying vec2 vQ;
          float hh_(vec2 p){ return fract(sin(dot(floor(p * 7.0), vec2(12.98, 78.23))) * 43758.5); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          float r_ = hh_(vPane), a_ = (vWP.x + vWP.z) * 0.55;
          float line_ = 0.42 + 0.10 * sin(a_) + 0.07 * sin(a_ * 2.7 + 1.0) + 0.04 * sin(a_ * 7.3) + (r_ - 0.5) * 0.12;
          diffuseColor.rgb *= 0.65 + r_ * 0.7;
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.75, 0.85, 0.7), diffuseColor.rgb + vec3(0.09, 0.125, 0.15) * (0.5 + 0.7 * vQ.y), smoothstep(line_ - 0.05, line_ + 0.07, vQ.y));   // 비친 나무와 하늘
          if (r_ > 0.72) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.41, 0.37), 0.55 * step(1.0 - (r_ - 0.5), vQ.y));`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float u_ = vWP.x + vWP.z, b_ = fract(sin(floor(u_ * 1.6) * 91.7) * 4375.5);
          totalEmissiveRadiance *= (0.35 + 0.5 * vQ.y + 0.9 * smoothstep(0.8, 0.84, vQ.y) * smoothstep(0.95, 0.9, vQ.y) * step(0.3, fract(u_ * 0.5))) * (vQ.y < 0.18 + b_ * 0.34 ? 0.35 : 1.0);`);
    };
    material.customProgramCacheKey = () => "win" + lit;
    return material;
  }

  /* [색, 질감, 질감 한 장의 크기(m), 거칠기, 큰 얼룩] */
  const W = 0xffffff, DEF = {
    brick: [W, "brick", 4.4, 0.92], brickDark: [W, "brickDark", 4.4, 0.92],
    coping: [0xcfd1cf, "plain", 6, 0.5], concrete: [0xc3c3c1, "stone", 5, 0.9], stone: [0xd6cfc4, "stone", 5, 0.85], stoneLight: [0xe8e4dc, "stone", 5, 0.8], granite: [0xc9c4bb, "stone", 3.2, 0.85],
    roof: [0xcccdcd, "roof", 14, 0.95, 0.35], roofGrey: [0xe4e6e4, "roof", 12, 0.95], roofGreen: [0x93c4a4, "roof", 12, 0.95],
    metal: [0xc4d0d6, "metal", 8, 0.38], unit: [0xb3b5b2, "metal", 3, 0.6],
    navy: [0x142b49, "plain", 6, 0.75], gold: [0xc7ab75, "plain", 6, 0.6], goldDark: [0xa58a56, "plain", 6, 0.6], blind: [0xb9c9b4, "plain", 3, 0.8],
    white: [0xffffff, "plain", 6, 0.8], black: [0x25272a, "plain", 6, 0.85], purple: [0x9079c0, "plain", 6, 0.85], pink: [0xeab9c4, "plain", 6, 0.85],
    wood: [0x94694a, "plain", 2, 0.85], hedge: [0x4d6d33, "grass", 3, 1],
    paving: [0xe6dccb, "slab", 5, 0.9, 0.3], paveLight: [0xfff6e6, "slab", 5, 0.88, 0.2], brickPave: [W, "plaza", 4, 0.92, 0.35],
    asphalt: [0xc9ccd0, "asphalt", 14, 0.95, 0.5], sidewalk: [0xd2ccc0, "walk", 6, 0.92, 0.3], yellow: [0xe9b233, "plain", 4, 0.8], line: [0xf4f3ee, "plain", 4, 0.8],
    house1: [W, "brick", 4, 0.92], house2: [0xcfc6b4, "plain", 9, 0.9], house3: [0xdedacf, "plain", 9, 0.9], house4: [0xb8ab95, "plain", 9, 0.9],
    track: [W, "track", 5, 0.95], turf: [W, "turf", 9, 1, 0.3], turf2: [0xe2ffd2, "turf", 9, 1, 0.3], lawn: [W, "grass", 26, 1, 0.55],
    ground: [0xa9a596, "plain", 30, 1], hill: [0x838f5a, "grass", 40, 1, 0.5]
  };
  const cache = {};
  function mat(name) {
    if (cache[name]) return cache[name];
    if (name === "glass") return (cache[name] = windowed(new T.MeshStandardMaterial({ color: 0x2b3c44, roughness: 0.1, metalness: 0.35, envMapIntensity: 0.9 }), false));
    if (name === "glassWarm") return (cache[name] = windowed(new T.MeshStandardMaterial({ color: 0x3a3228, roughness: 0.14, metalness: 0.25, emissive: 0xffbe70, emissiveIntensity: 0.62, envMapIntensity: 0.7 }), true));
    if (name === "skylight") return (cache[name] = new T.MeshStandardMaterial({ color: 0x6f95ad, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.1 }));
    if (name === "lamp") return (cache[name] = new T.MeshStandardMaterial({ color: 0xffe9c0, emissive: 0xffd58a, emissiveIntensity: 0.7 }));
    if (name === "silver") return (cache[name] = new T.MeshStandardMaterial({ color: 0xc4c9cc, roughness: 0.3, metalness: 0.8 }));
    if (name === "frame") return (cache[name] = new T.MeshStandardMaterial({ color: 0x30383a, roughness: 0.55, metalness: 0.3 }));
    const d = DEF[name];
    if (!d) throw new Error("재질 없음: " + name);
    const m = new T.MeshStandardMaterial({ color: d[0], roughness: d[3], metalness: name === "metal" ? 0.25 : 0, envMapIntensity: 0.6 });
    return (cache[name] = textured(m, tex[d[1]], d[2], d[4]));
  }

  /* ---------- 하늘 ---------- */
  const SKY = {
    day: { top: 0x4f8fcf, low: 0xd3e4ee, cloud: 0xffffff, glow: 0xfff3d8, fog: 0xd3e4ee },
    dusk: { top: 0x7d9bc4, low: 0xf5d3ad, cloud: 0xffd9bd, glow: 0xffb765, fog: 0xefd3b6 }
  };
  const uni = { top: { value: new T.Color() }, low: { value: new T.Color() }, cloud: { value: new T.Color() }, glow: { value: new T.Color() }, sun: { value: new T.Vector3(-0.49, 0.72, 0.49).normalize() } };
  const dome = new T.Mesh(new T.SphereGeometry(1100, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: uni,
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 d; uniform vec3 top, low, cloud, glow, sun;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * n(p); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.0);
        vec3 c = mix(low, top, pow(smoothstep(0.0, 0.75, y), 0.7));
        vec2 p = v.xz / (y + 0.16);
        float k = smoothstep(0.5, 0.78, fbm(p * vec2(1.0, 1.9) + 3.0)) * smoothstep(0.03, 0.2, y);
        c = mix(c, cloud, k * 0.85);
        c += glow * pow(max(dot(v, sun), 0.0), 60.0) * 0.6;
        gl_FragColor = vec4(c, 1.0);
        #include <encodings_fragment>
      }`
  }));
  dome.renderOrder = -10; dome.frustumCulled = false;
  function setSky(name) { const s = SKY[name]; ["top", "low", "cloud", "glow"].forEach(k => uni[k].value.set(s[k])); return new T.Color(s.fog); }

  return { mat, rnd, dome, setSky };
};
