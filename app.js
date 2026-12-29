/* 화면 조작: 카메라, 이름표, 시설 정보 */
(function () {
  "use strict";
  const D = window.CAMPUS, $ = id => document.getElementById(id);
  const byId = Object.fromEntries(D.facilities.map(f => [f.id, f]));
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  let selected = null, map = null;

  /* ---------- 안내판 목록 ---------- */
  const rows = {};
  D.facilities.forEach(f => {
    const li = el("li"), b = el("button"); b.type = "button";
    b.append(el("i", "", f.no), el("span", "", f.name));
    b.onclick = () => select(f.id, true);
    li.append(b); $("list").append(li); rows[f.id] = b;
  });

  /* ---------- 검색 ----------
   * 한글을 낱자로 풀어 비교해서 "조ㄹ", "졸"처럼 입력하는 도중에도 "조리"를 찾는다 */
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", JUNG = "ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ".split(" "),
    JONG = " ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ".split(" ");
  const plain = s => s.normalize("NFC").toLowerCase().replace(/[\s·.,()~:]/g, "");
  const jamo = s => [...s].map(c => { const n = c.charCodeAt(0) - 0xac00; return n < 0 || n > 11171 ? c : CHO[n / 588 | 0] + JUNG[(n % 588) / 28 | 0] + JONG[n % 28]; });
  function has(text, q) { const a = jamo(plain(text)); return a.some((c, i) => a.slice(i).join("").startsWith(q)); }
  const words = f => [f.name, f.no, ...f.depts, ...f.places, f.use, ...f.people.map(p => D.characters[p[0]].name), f.summary].filter(Boolean);
  const find = $("find");
  function search() {
    const q = jamo(plain(find.value)).join(""); let n = 0;
    D.facilities.forEach(f => {
      const hit = q && words(f).find(w => has(w, q)), show = !q || hit; n += show ? 1 : 0;
      const row = rows[f.id], old = row.querySelector("small"); if (old) old.remove();
      row.parentNode.hidden = !show;
      if (hit && hit !== f.name && hit !== f.no && hit !== f.summary) row.lastChild.append(el("small", "", hit));
    });
    $("find-msg").textContent = q && !n ? "맞는 시설이 없습니다." : ""; $("list").hidden = !n; $("list").scrollLeft = 0;
  }
  find.addEventListener("input", search);
  find.addEventListener("keydown", e => {
    e.stopPropagation();                                  // 방향키가 지도를 움직이지 않게
    if (e.isComposing) return;
    if (e.key === "Escape") { find.value = ""; search(); }
    if (e.key === "Enter" && find.value.trim()) { const f = D.facilities.find(x => !rows[x.id].parentNode.hidden); if (f) { select(f.id, true); find.blur(); } }
  });

  /* ---------- 시설 정보 ---------- */
  function section(title, nodes) { const s = el("section"); s.append(el("h3", "", title), ...nodes); return s; }
  const deptPage = name => "dept.html#" + D.departments.find(d => d.name === name).file;
  function deptLinks(list) { const u = el("ul", "depts"); list.forEach(t => { const li = el("li"), a = el("a", "", t); a.href = deptPage(t); li.append(a); u.append(li); }); return u; }
  function items(list) { const u = el("ul"); list.forEach(t => u.append(el("li", "", t))); return u; }
  function showInfo(f) {
    $("info-no").textContent = f.no; $("info-name").textContent = f.name; $("info-summary").textContent = f.summary;
    const img = $("info-photo"); img.hidden = !f.photo; if (f.photo) { img.src = f.photo; img.alt = f.name + " 전경"; } else img.removeAttribute("src");
    const people = f.people.map(([id, role]) => {
      const c = D.characters[id], d = el("a", "person"), face = el("img"); d.href = deptPage(c.dept);
      Object.assign(face, { src: `img/people/${id}-face.webp`, width: 320, height: 320, alt: `${c.name} 얼굴` });
      const text = el("div"); text.append(el("strong", "", c.name), el("em", "", c.dept), el("div", "", role), el("div", "rel", c.note));
      d.append(face, text); return d;
    });
    $("info-body").replaceChildren(
      f.depts.length ? section("소속 학과", [deptLinks(f.depts)]) : section("기능", [el("p", "none", f.use + " (소속 학과 없음)")]),
      section("주요 시설", [items(f.places)]),
      section("관련 캐릭터", people.length ? people : [el("p", "none", "등록된 캐릭터가 없습니다.")])
    );
    $("info").hidden = false; $("info").scrollTop = 0;
  }
  function select(id, fly) {
    selected = id;
    for (const k in rows) rows[k].setAttribute("aria-current", String(k === id));
    if (id) { showInfo(byId[id]); const r = rows[id], ol = $("list"); if (ol.scrollWidth > ol.clientWidth) ol.scrollLeft = r.offsetLeft - ol.offsetLeft - ol.clientWidth / 2 + r.offsetWidth / 2; }
    else $("info").hidden = true;
    if (map) map.onSelect(id, fly);
  }
  $("close").onclick = () => { const r = rows[selected]; select(null); if (r) r.focus({ preventScroll: true }); };
  addEventListener("keydown", e => { if (e.key === "Escape" && selected) select(null); });

  /* ---------- 3D ---------- */
  try { map = start(); } catch (e) { console.error(e); $("fail").hidden = false; document.querySelector(".tools").hidden = true; }
  { const id = location.hash.slice(1); if (byId[id]) select(id, true); }          // map.html#arts 처럼 시설을 바로 연다

  function start() {
    const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
    T.ColorManagement.legacyMode = false;
    const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const canvas = renderer.domElement; $("stage").append(canvas);
    canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "서림대학교 캠퍼스 3D 지도. 시설 정보는 시설 목록에서도 열 수 있습니다.");

    const scene = new T.Scene(); scene.fog = new T.Fog(0xd3e4ee, 330, 900);
    const camera = new T.PerspectiveCamera(36, 1, 3, 2400);
    const hemi = new T.HemisphereLight(0xdcebf7, 0x7c7a5a, 0.3), sun = new T.DirectionalLight(0xffeccd, 1.75);
    sun.position.set(-130, 190, 130); sun.target.position.set(5, 0, -20); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(Math.min(innerWidth, innerHeight) > 600 ? 4096 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.35;
    Object.assign(sun.shadow.camera, { left: -210, right: 210, top: 170, bottom: -170, near: 10, far: 560 });
    scene.add(hemi, sun, sun.target);

    const campus = window.buildCampus(scene);
    /* 하늘을 유리창과 재질에 비추기 */
    const pmrem = new T.PMREMGenerator(renderer), skyScene = new T.Scene(); let env = null;
    function setSky(name) {
      scene.fog.color.copy(campus.sky(name)); skyScene.add(campus.dome);
      const next = pmrem.fromScene(skyScene, 0, 1, 2000); scene.add(campus.dome); scene.environment = next.texture; if (env) env.dispose(); env = next;
    }
    setSky("day");
    const shadows = () => { renderer.shadowMap.needsUpdate = true; dirty = true; };
    let dirty = true; shadows();
    const fonts = document.fonts ? Promise.race([document.fonts.load('700 40px "IBM Plex Sans KR"', "서림대학교 예술관"), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : Promise.resolve();
    Promise.all([fonts, campus.ready]).then(() => { campus.drawSigns(); labels.forEach(l => { l.w = 0; }); dirty = true; });

    const controls = new T.OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, screenSpacePanning: false, minDistance: 35, maxDistance: 420, maxPolarAngle: 1.45, zoomSpeed: 0.8 });
    controls.listenToKeyEvents(window); controls.keyPanSpeed = 22;
    controls.addEventListener("change", () => { dirty = true; });

    /* ---------- 시점 ---------- */
    let top = false, pan = false, tween = null;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const small = () => matchMedia("(max-width: 760px), (max-height: 520px)").matches;
    const fit = () => Math.max(1, 1.5 / camera.aspect);           // 세로 화면이면 더 멀리
    const home = () => ({ target: V(2, 0, -8), r: Math.min(400, 242 * fit()), phi: 1.15, theta: 0 });
    const topView = () => ({ target: V(2, 0, -14), r: Math.min(410, 352 * Math.max(1, 1.35 / camera.aspect)), phi: 0, theta: 0 });
    const now = () => { const s = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); return { target: controls.target.clone(), r: s.radius, phi: s.phi, theta: s.theta }; };
    function place(v) {
      controls.target.copy(v.target);
      camera.position.setFromSpherical(new T.Spherical(v.r, Math.max(0.0001, v.phi), v.theta)).add(v.target);
      camera.lookAt(v.target); dirty = true;
    }
    function modes() {
      controls.minPolarAngle = 0; controls.maxPolarAngle = top ? 0 : 1.45;
      const panning = pan || top;
      controls.mouseButtons = { LEFT: panning ? T.MOUSE.PAN : T.MOUSE.ROTATE, MIDDLE: T.MOUSE.DOLLY, RIGHT: panning ? T.MOUSE.ROTATE : T.MOUSE.PAN };
      controls.touches = panning ? { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE } : { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };
      $("top").setAttribute("aria-pressed", String(top)); $("pan").setAttribute("aria-pressed", String(panning)); $("pan").disabled = top;
    }
    function go(to, ms) {
      const a = now(); let d = (to.theta - a.theta) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      if (calm.matches) { place(to); return; }
      controls.enabled = false;
      tween = { a, b: { ...to, theta: a.theta + d }, t0: performance.now(), ms: ms || 900 };
      dirty = true;
    }
    function stepTween(t) {
      const k = Math.min(1, Math.max(0, (t - tween.t0) / tween.ms)), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, { a, b } = tween, mix = (p, q) => p + (q - p) * e;
      place({ target: a.target.clone().lerp(b.target, e), r: mix(a.r, b.r), phi: mix(a.phi, b.phi), theta: mix(a.theta, b.theta) });
      if (k === 1) { tween = null; controls.enabled = true; }
    }
    /* 연속으로 눌러도 직전 목표에서 이어지도록 */
    const goal = () => tween ? { ...tween.b, target: tween.b.target.clone() } : now();
    const clampR = r => Math.min(controls.maxDistance, Math.max(controls.minDistance, r));
    const turn = d => { const v = goal(); v.theta += d; go(v, 450); };
    const zoom = k => { const v = goal(); v.r = clampR(v.r * k); go(v, 300); };
    $("left").onclick = () => turn(Math.PI / 6); $("right").onclick = () => turn(-Math.PI / 6);
    $("in").onclick = () => zoom(0.75); $("out").onclick = () => zoom(1.34);
    $("pan").onclick = () => { pan = !pan; modes(); };
    $("top").onclick = () => { top = !top; modes(); go(top ? topView() : home()); };
    $("home").onclick = () => { top = pan = false; modes(); go(home()); };
    $("fest").onclick = () => {
      const on = $("fest").getAttribute("aria-pressed") !== "true"; $("fest").setAttribute("aria-pressed", String(on));
      campus.setFestival(on); sun.color.set(on ? 0xffd2a0 : 0xfff0d6); setSky(on ? "dusk" : "day"); shadows();
    };

    /* ---------- 이름표 ---------- */
    const labels = D.facilities.map(f => {
      const b = el("button", "label"), s = el("span", "", f.name); b.type = "button"; b.tabIndex = -1;
      s.append(el("small", "", f.depts.length ? f.depts.join(", ") : f.use));
      b.append(el("b", "", f.no), s); b.setAttribute("aria-label", f.no + " " + f.name);
      b.onclick = () => select(f.id, true);
      b.onmouseenter = () => hover(f.id); b.onmouseleave = () => hover(null);
      b.addEventListener("wheel", e => { e.preventDefault(); canvas.dispatchEvent(new WheelEvent("wheel", e)); }, { passive: false });
      $("labels").append(b);
      return { f, b, w: 0, h: 0, mini: false, p: V(f.pos[0], campus.labelY[f.id], f.pos[1]) };
    });
    const v = V(0, 0, 0);
    function placeLabels() {
      const W = innerWidth, H = innerHeight;
      if (labels.some(l => !l.w)) { labels.forEach(l => l.b.classList.remove("mini")); labels.forEach(l => { l.w = l.b.offsetWidth; l.h = l.b.offsetHeight; l.mini = false; }); }
      labels.forEach(l => {
        v.copy(l.p).project(camera); l.x = (v.x + 1) / 2 * W; l.y = (1 - v.y) / 2 * H; l.d = v.z;
        l.ok = v.z < 1 && l.x > -60 && l.x < W + 60 && l.y > -20 && l.y < H + 40;
      });
      /* 가까운 것부터 자리를 잡고, 겹치면 번호만 남긴다 */
      const used = [];
      [...labels].sort((a, b) => (b.f.id === selected) - (a.f.id === selected) || a.d - b.d).forEach((l, i) => {
        l.b.style.visibility = l.ok ? "" : "hidden"; if (!l.ok) return;
        const g = l.mini ? 8 : 2, box = [l.x - l.w / 2 - g, l.y - l.h - g, l.x + l.w / 2 + g, l.y + g];
        const mini = l.f.id !== selected && used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1]);
        if (mini !== l.mini) { l.mini = mini; l.b.classList.toggle("mini", mini); }
        used.push(mini ? [l.x - 15, l.y - 28, l.x + 15, l.y] : box);
        l.b.style.zIndex = String(100 - i);
        l.b.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) translate(-50%,-100%)`;
      });
    }

    /* ---------- 클릭·가리키기 ---------- */
    const ray = new T.Raycaster(), m2 = new T.Vector2();
    let hovered = null, down = null, touches = 0;
    function pick(e) {
      m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m2, camera);
      const h = ray.intersectObjects(campus.hits, false)[0]; return h ? h.object.userData.id : null;
    }
    function outline() { for (const k in campus.outlines) campus.outlines[k].visible = k === selected || k === hovered; labels.forEach(l => l.b.classList.toggle("on", l.f.id === selected || l.f.id === hovered)); dirty = true; }
    function hover(id) { if (id === hovered) return; hovered = id; canvas.classList.toggle("hit", !!id); outline(); }
    canvas.addEventListener("pointerdown", e => { touches++; down = touches === 1 && e.button === 0 ? [e.clientX, e.clientY] : null; canvas.classList.add("dragging"); });
    addEventListener("pointerup", e => {
      touches = Math.max(0, touches - 1); canvas.classList.remove("dragging");
      if (down && e.target === canvas && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const id = pick(e); if (id) select(id, true); else if (selected) select(null); }
      down = null;
    });
    addEventListener("pointercancel", () => { touches = 0; down = null; canvas.classList.remove("dragging"); });
    canvas.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !e.buttons) hover(pick(e)); });
    canvas.addEventListener("pointerleave", () => hover(null));

    /* ---------- 화면 크기 ---------- */
    function resize() {
      const w = innerWidth, h = innerHeight; camera.aspect = w / h;
      /* 안내판과 정보창 크기만큼 지도를 밀어 가려지지 않게 한다 */
      const open = selected, dy = small() ? (open ? h * 0.14 : -h * 0.03) : 24, dx = small() ? 0 : open ? 54 : -98;
      camera.setViewOffset(w, h, dx, dy, w, h);
      renderer.setSize(w, h, false); labels.forEach(l => { l.w = 0; }); dirty = true;
    }
    addEventListener("resize", resize);

    resize(); modes(); place(home());
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); $("fail").hidden = false; });
    canvas.addEventListener("webglcontextrestored", () => { $("fail").hidden = true; setSky($("fest").getAttribute("aria-pressed") === "true" ? "dusk" : "day"); shadows(); });

    const lim = (n, a, b) => Math.min(b, Math.max(a, n));
    /* 느린 기기에서는 해상도를 단계적으로 낮춘다 */
    let lastDraw = 0, slow = 0;
    function adapt(t) {
      const dt = t - lastDraw; lastDraw = t; if (dt > 250) return;      // 쉬었다가 다시 그린 경우
      slow = Math.max(0, slow + (dt > 40 ? 1 : -1));
      const ratio = renderer.getPixelRatio(); if (slow > 15 && ratio > 0.8) { slow = 0; renderer.setPixelRatio(Math.max(0.8, ratio * 0.75)); resize(); }
    }
    renderer.setAnimationLoop(t => {
      if (tween) stepTween(t); else controls.update();
      const g = controls.target, cx = lim(g.x, -150, 160) - g.x, cz = lim(g.z, -130, 100) - g.z;
      if (cx || cz) { g.x += cx; g.z += cz; camera.position.x += cx; camera.position.z += cz; dirty = true; }
      if (!dirty) return;                                  // 움직임이 없으면 다시 그리지 않는다
      dirty = false; adapt(t); camera.updateMatrixWorld(); renderer.render(scene, camera); placeLabels();
    });

    return {
      resize,
      onSelect(id, fly) {
        outline(); resize();
        if (!id || !fly) return;
        const f = byId[id], v0 = goal(), size = Math.max(f.size[0], f.size[1]);
        if (f.view && !top) {                             // 좁은 화면에서는 앞 건물을 피해 더 위에서 내려다본다
          const k = Math.max(1, 1.2 / camera.aspect);
          go({ target: V(f.pos[0], f.size[2] * 0.45, f.pos[1]), r: clampR(f.view.r * k), phi: f.view.phi / (1 + (k - 1) * 0.35), theta: f.view.theta }); return;
        }
        const target = V(f.pos[0], f.size[2] * 0.4, f.pos[1]), r = clampR((size * 1.5 + 55) * Math.max(1, 1.2 / camera.aspect));
        go(top ? { target, r, phi: 0, theta: v0.theta } : { target, r, phi: 0.98, theta: v0.theta });
      }
    };
  }
})();
