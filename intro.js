/* 소개 페이지: 교표 레이어와 학과 모노그램. 글과 학과 정보는 campus-data.js에 있습니다. */
(function () {
  const $ = id => document.getElementById(id);
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const { identity, departments, facilities, characters } = window.CAMPUS;

  /* 교표 레이어 */
  const stack = $("stack"), fold = $("fold");
  function light(layer) {
    if (layer && !stack.classList.contains("fold")) stack.dataset.on = layer; else delete stack.dataset.on;
    for (const i of stack.children) i.classList.toggle("on", i.dataset.layer === layer);
  }
  fold.onclick = () => {
    const on = stack.classList.toggle("fold"); light(null);
    fold.setAttribute("aria-pressed", on); fold.textContent = on ? "레이어로 펼치기" : "하나로 겹치기";
  };
  for (const s of identity.symbols) {
    const src = `img/symbol/${s.layer}.png`, size = { width: 768, height: 968 };
    const fig = el("figure", {}, el("img", { src, ...size, alt: `교표에서 ${s.name}만 나눈 그림` }));
    if (s.layer !== "shield") fig.append(el("img", { src: "img/symbol/shield-line.png", ...size, alt: "" }));
    const a = el("article", {}, fig, el("div", {},
      el("h3", { textContent: s.name }), el("p", { className: "mean", textContent: s.text }), el("p", { textContent: s.about })));
    a.onpointerenter = () => light(s.layer); a.onpointerleave = () => light(null);
    $("layers").append(a);
  }

  /* 학과 */
  const png = (d, tone) => `img/dept/SEORIM_EMBLEM_${d.no}_${d.file}_${tone}.png`;
  const buttons = departments.map(d => {
    const mark = el("img", { src: png(d, "navy"), width: 512, height: 512, alt: "" });
    const b = el("button", { type: "button", onclick: () => show(d, true) }, mark, el("span", { textContent: d.name.replace(/(?=(조리|영상|음악|디자인|미용|경영)학과)/, "\u200b") }));
    $("marks").append(el("li", {}, b));
    return { d, b, mark };
  });
  function show(d, move) {
    const en = d.back.join(" "), place = facilities.find(f => f.depts.includes(d.name));
    $("v-jacket").src = `img/jacket/${d.no}.webp?v=2`;
    $("v-jacket").alt = `${d.name} 과잠 앞면과 뒷면. 등판에 SEORIM UNIV.와 ${en}, 왼쪽 손목에 ${d.mark} 모노그램`;
    $("v-mark").src = png(d, "ivory"); $("v-mark").alt = `${d.mark} 모노그램`;
    $("v-name").textContent = d.name; $("v-en").textContent = en;
    $("v-more").href = `dept.html#${d.file}`;
    const who = Object.keys(characters).find(id => characters[id].dept === d.name), face = $("v-face"); face.hidden = !who;
    if (who) { face.href = `dept.html#${d.file}`; face.replaceChildren(el("img", { src: `img/people/${who}-face.webp`, width: 320, height: 320, alt: "" }), el("span", {}, el("strong", { textContent: characters[who].name }), characters[who].age, ...characters[who].works.map(w => el("span", { className: "work", textContent: `《${w}》` })))); }
    $("v-place").replaceChildren(...(place ? [el("a", { href: `map.html#${place.id}`, textContent: `${place.name} 지도에서 보기` })] : []));
    for (const x of buttons) { const on = x.d === d; x.b.setAttribute("aria-pressed", on); x.mark.src = png(x.d, on ? "ivory" : "navy"); }
    if (move && $("view").getBoundingClientRect().top < 0) $("view").scrollIntoView();
  }
  show(departments[0]);
})();
