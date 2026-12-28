/* 문의 방명록. 글은 아래 주소의 저장 서버(Apps Script 웹 앱)에 쌓이고, 비밀번호도 그쪽에서 확인한다. */
(function () {
  "use strict";
  const INBOX = "https://script.google.com/macros/s/AKfycbwNUA3uBBdMK9maYrxtLMjm-tFfGf_0xuM4Dx-9SRvn9OQBIiMdELXlzD5xSuiYTRJ44g/exec";   // Apps Script 웹 앱 주소. 비우면 글을 받지 않는다

  /* 푸터의 "문의 방명록" 링크로 들어왔을 때 글꼴이 바뀐 뒤에도 그 자리에 맞춘다 */
  const jump = () => { const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView({ behavior: "instant" }); };
  addEventListener("load", () => { jump(); if (document.fonts) document.fonts.ready.then(() => { if (scrollY) jump(); }); });

  const $ = id => document.getElementById(id), form = $("ask-form");
  if (!INBOX) {
    $("closed").hidden = false; $("board").hidden = true;
    form.querySelectorAll("button, input, textarea").forEach(x => { x.disabled = true; });
    return;
  }
  const LOST = "연결이 끊겨 결과를 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
  /* text/plain으로 보내야 Apps Script가 사전 요청 없이 받는다 */
  async function send(data) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetch(INBOX, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data), signal: stop.signal });
      const v = await r.json(); return v.ok ? v : { ok: false, error: v.error || LOST };
    } catch (e) { return { ok: false, error: LOST }; } finally { clearTimeout(t); }
  }
  async function busy(button, label, data) {
    const old = button.textContent; button.disabled = true; button.textContent = label;
    const r = await send(data); button.disabled = false; button.textContent = old; return r;
  }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  const digits = input => input.addEventListener("input", () => { input.value = input.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 4); });

  /* 글쓰기 */
  const need = [["nick", "별명을 적어 주세요."], ["pin", "비밀번호를 숫자 네 자리로 적어 주세요."], ["body", "내용을 적어 주세요."]];
  digits($("pin"));
  $("body").addEventListener("input", () => { $("count").textContent = $("body").value.length.toLocaleString("ko-KR"); });
  need.forEach(([k]) => $(k).addEventListener("input", () => $(k).removeAttribute("aria-invalid")));
  let sid = null;                                            // 다시 눌러도 같은 글이 두 번 쌓이지 않게 하는 번호
  form.addEventListener("input", () => { sid = null; });
  form.addEventListener("submit", async e => {
    e.preventDefault(); $("ask-msg").textContent = "";
    const bad = need.find(([k]) => k === "pin" ? $(k).value.length !== 4 : !$(k).value.trim());
    if (bad) { $("ask-msg").textContent = bad[1]; $(bad[0]).setAttribute("aria-invalid", "true"); $(bad[0]).focus(); return; }
    sid = sid || crypto.randomUUID();
    const r = await busy(form.querySelector("button"), "남기는 중", { action: "write", sid, website: $("website").value, nick: $("nick").value, pin: $("pin").value, body: $("body").value, priv: $("priv").checked });
    if (!r.ok) { $("ask-msg").textContent = r.error; return; }
    form.reset(); sid = null; $("count").textContent = "0";
    if (!posts.some(p => p.id === r.post.id)) { posts.unshift(r.post); total++; }
    render(); $("board-title").focus({ preventScroll: true }); $("board-title").scrollIntoView({ block: "start" });
  });

  /* 남긴 글 */
  let posts = [], total = 0, owner = "";
  const swap = p => { posts = posts.map(x => x.id === p.id ? p : x); render(); };
  function render(note) {
    $("total").textContent = total || "";
    $("board-msg").textContent = note || (posts.length ? "" : "아직 남긴 글이 없습니다.");
    $("posts").replaceChildren(...posts.map(item)); $("more").hidden = posts.length >= total;
  }
  function pinForm(label, button, done) {
    const f = el("form", "ask-pin"), id = "pin-" + crypto.randomUUID(), l = el("label", "", label), row = el("div"), input = el("input"), b = el("button", "", button), msg = el("p", "msg");
    f.noValidate = true; l.htmlFor = input.id = id; b.type = "submit"; msg.setAttribute("role", "alert");
    Object.assign(input, { type: "password", inputMode: "numeric", maxLength: 4, autocomplete: "off" }); digits(input);
    row.append(input, b); f.append(l, row, msg);
    f.addEventListener("submit", async e => {
      e.preventDefault(); msg.textContent = "";
      if (input.value.length !== 4) { msg.textContent = "비밀번호를 숫자 네 자리로 적어 주세요."; input.focus(); return; }
      const error = await done(input.value, b); if (error) { msg.textContent = error; input.value = ""; input.focus(); }
    });
    return f;
  }
  function item(p) {
    const li = el("li"), who = el("div", "who"), acts = el("div", "acts"), slot = el("div"), known = p.body != null;
    who.append(el("b", "", p.nick), el("time", "", p.date));
    if (p.priv) who.append(el("span", "lock", "비공개"));
    if (p.answered && !known) who.append(el("span", "", "답변 있음"));
    li.append(who, el("p", known ? "text" : "text hid", known ? p.body : "비공개 글입니다."));
    if (p.reply) { const a = el("div", "answer"); a.append(el("h4", "", "답변"), el("p", "", p.reply)); li.append(a); }
    const act = (name, make) => {
      const b = el("button", "", name); b.type = "button"; b.setAttribute("aria-expanded", "false");
      b.onclick = () => {
        const on = b.getAttribute("aria-expanded") === "true";
        acts.querySelectorAll("button").forEach(x => x.setAttribute("aria-expanded", "false")); slot.replaceChildren();
        if (!on) { b.setAttribute("aria-expanded", "true"); slot.append(make()); slot.querySelector("input, textarea").focus(); }
      };
      acts.append(b);
    };
    if (!known) act("내 글 열기", () => pinForm("이 글의 비밀번호", "열기", async (pin, b) => {
      const r = await busy(b, "여는 중", { action: "open", id: p.id, pin }); if (!r.ok) return r.error; swap(r.post);
    }));
    if (owner) act(p.reply ? "답변 고치기" : "답변 쓰기", () => answerForm(p));
    act("삭제", () => pinForm("글을 쓸 때 정한 비밀번호. 지운 글은 되돌릴 수 없습니다.", "삭제", async (pin, b) => {
      const r = await busy(b, "지우는 중", { action: "remove", id: p.id, pin }); if (!r.ok) return r.error;
      posts = posts.filter(x => x.id !== p.id); total--; render(); $("board-title").focus({ preventScroll: true });
      if (!posts.length && total) load(true);
    }));
    li.append(acts, slot); return li;
  }
  function answerForm(p) {
    const f = el("form", "ask-pin"), l = el("label", "", "답변"), t = el("textarea"), b = el("button", "", "답변 저장"), msg = el("p", "msg");
    l.htmlFor = t.id = "answer-" + p.id; t.maxLength = 1000; t.value = p.reply || ""; b.type = "submit"; b.style.marginTop = "10px"; msg.setAttribute("role", "alert");
    f.append(l, t, b, msg);
    f.addEventListener("submit", async e => {
      e.preventDefault(); msg.textContent = "";
      const r = await busy(b, "저장 중", { action: "answer", id: p.id, owner, text: t.value });
      if (r.ok) swap(r.post); else msg.textContent = r.error;
    });
    return f;
  }
  function take(r, fresh) { total = r.total; posts = fresh ? r.posts : posts.concat(r.posts.filter(p => !posts.some(x => x.id === p.id))); render(); }
  async function load(fresh) {
    if (fresh) $("board-msg").textContent = "글을 불러오는 중입니다.";
    const r = await busy($("more"), "불러오는 중", { action: "list", from: fresh ? 0 : posts.length, owner });
    if (r.ok) take(r, fresh); else { render(r.error); $("more").hidden = false; }
  }
  $("more").onclick = () => load(!posts.length);

  /* 관리자. 비밀번호는 이 화면을 닫으면 사라진다 */
  $("owner-form").addEventListener("submit", async e => {
    e.preventDefault(); const msg = e.target.querySelector(".msg"), word = $("owner-word").value; msg.textContent = "";
    if (!word) { msg.textContent = "관리자 비밀번호를 적어 주세요."; $("owner-word").focus(); return; }
    const r = await busy(e.target.querySelector("button"), "확인 중", { action: "list", from: 0, owner: word });
    $("owner-word").value = "";
    if (!r.ok) { msg.textContent = r.error; $("owner-word").focus(); return; }
    owner = word; $("owner").hidden = true; take(r, true); $("board-title").focus();
  });

  load(true);
})();
