/* 학과 페이지. dept.html#model처럼 주소 끝의 이름으로 학과를 고른다. 내용은 campus-data.js에 있다. */
(function () {
  const $ = id => document.getElementById(id);
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const { departments, facilities, characters, together } = window.CAMPUS;
  const png = (d, tone) => `img/dept/SEORIM_EMBLEM_${d.no}_${d.file}_${tone}.png`;
  const byName = name => departments.find(d => d.name === name);
  const mark = (d, tone) => el("img", { src: png(d, tone), width: 512, height: 512, alt: "" });
  const soft = name => name.replace(/(?=(조리|영상|음악|디자인|미용|경영)학과)/, "\u200b");

  function hero(d) {
    return el("header", { className: "top" },
      el("div", {},
        el("h1", { textContent: soft(d.name), tabIndex: -1 }), el("p", { className: "en", lang: "en", textContent: d.back.join(" ") }),
        el("h2", { textContent: "배우는 것" }), el("ul", { className: "study" }, ...d.study.map(t => el("li", { textContent: t })))),
      mark(d, "ivory"));
  }
  function student(id) {
    const c = characters[id], f = characters[c.friend], fd = byName(f.dept);
    return el("section", { className: "student" },
      el("img", { src: `img/people/${id}.webp`, width: 832, height: 1216, alt: c.photo }),
      el("div", {},
        el("h2", { textContent: c.name }), el("p", { className: "year", textContent: `${c.dept} ${c.year}` }),
        el("p", { textContent: `2019 서림제에서 두 학과가 함께 여는 연합 주점 BACKSTAGE의 운영 학생입니다. ${c.role}` }),
        el("div", { className: "drink" },
          el("h3", {}, el("span", { lang: "en", textContent: c.drink.name }), ` ${c.drink.ko}`),
          el("p", { textContent: `${c.drink.what}, ${c.drink.price}` }), el("p", { textContent: c.drink.about })),
        el("a", { className: "face", href: `dept.html#${fd.file}` },
          el("img", { src: `img/people/${c.friend}-face.webp`, width: 320, height: 320, alt: "" }),
          el("span", {}, el("strong", { textContent: f.name }), `${f.dept} ${f.year}. 겹지인을 통해 친해진 대학 친구`))));
  }
  function place(d) {
    const f = facilities.find(x => x.depts.includes(d.name));
    return el("section", { className: "room" },
      el("img", { src: f.photo, alt: `${f.name} 전경`, loading: "lazy" }),
      el("div", {}, el("h2", { textContent: f.name }), el("p", { textContent: f.summary }),
        el("ul", {}, ...f.places.filter(p => !p.includes("학과") || p.startsWith(d.name)).map(t => el("li", { textContent: t }))),
        el("a", { href: `map.html#${f.id}`, textContent: "캠퍼스 맵에서 보기" })));
  }
  function partners(d, id) {
    const rows = together.filter(t => t.depts.includes(d.name)).map(t => {
      const o = byName(t.depts.find(n => n !== d.name));
      return el("li", {}, el("a", { href: `dept.html#${o.file}` }, mark(o, "navy"), el("span", {}, el("strong", { textContent: o.name }), t.work)));
    });
    const s = el("section", { className: "partners" }, el("div", {}, el("h2", { textContent: "함께하는 학과" }), el("ul", {}, ...rows),
      el("p", { textContent: "공통 교양, 동아리, 축제, 체육대회는 모든 학과가 함께합니다." })));
    if (id) { s.classList.add("duo"); s.append(el("img", { src: "img/people/together.webp", width: 832, height: 900, loading: "lazy", alt: "가을 캠퍼스에서 과잠을 입고 나란히 걷는 최요한과 류이준" })); }
    return s;
  }
  function jacket(d) {
    const en = d.back.join(" ");
    return el("section", { className: "jacket" }, el("h2", { textContent: "학과 과잠" }),
      el("img", { src: `img/jacket/${d.no}.webp?v=2`, width: 1280, height: 640, loading: "lazy", alt: `${d.name} 과잠 앞면과 뒷면. 등판에 SEORIM UNIV.와 ${en}, 왼쪽 손목에 ${d.mark} 모노그램` }));
  }

  let first = true;
  function show() {
    const d = departments.find(x => x.file === location.hash.slice(1)) || departments[0];
    const id = Object.keys(characters).find(k => characters[k].dept === d.name);
    document.title = `${d.name} | 서림대학교`;
    $("page").replaceChildren(hero(d), ...(id ? [student(id)] : []), place(d), partners(d, id), jacket(d));
    $("marks").replaceChildren(...departments.map(x => { const a = el("a", { href: `dept.html#${x.file}` }, mark(x, x === d ? "ivory" : "navy"), el("span", { textContent: soft(x.name) })); if (x === d) a.setAttribute("aria-current", "page"); return el("li", {}, a); }));
    if (!first) { scrollTo({ top: 0, behavior: "instant" }); $("page").querySelector("h1").focus({ preventScroll: true }); }
    first = false;
  }
  addEventListener("hashchange", show);
  show();
})();
