/* 1:1 문의. 글은 아래 주소의 문의함(구글 시트에 연결한 Apps Script)으로 보낸다. */
(function () {
  "use strict";
  const INBOX = "";   // Apps Script 웹 앱 주소. 비어 있으면 접수를 받지 않는다

  /* 푸터의 "1:1 문의" 링크로 들어왔을 때 글꼴이 바뀐 뒤에도 그 자리에 맞춘다 */
  const jump = () => { const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView({ behavior: "instant" }); };
  addEventListener("load", () => { jump(); if (document.fonts) document.fonts.ready.then(() => { if (scrollY) jump(); }); });

  const $ = id => document.getElementById(id), form = $("ask-form"), KEY = "seorim-ticket";
  const need = { nick: "별명을 적어 주세요.", title: "제목을 적어 주세요.", body: "내용을 적어 주세요." };
  if (!INBOX) {
    $("closed").hidden = false;
    document.querySelectorAll(".contact form button, .contact form input, .contact form textarea, .contact form select").forEach(x => { x.disabled = true; });
    return;
  }
  /* text/plain으로 보내야 Apps Script가 사전 요청 없이 받는다 */
  async function send(data) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetch(INBOX, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data), signal: stop.signal });
      return await r.json();
    } finally { clearTimeout(t); }
  }
  async function busy(button, label, work) {
    const old = button.textContent; button.disabled = true; button.textContent = label;
    try { return await work(); } finally { button.disabled = false; button.textContent = old; }
  }
  const LOST = "연결이 끊겨 결과를 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.";

  $("body").addEventListener("input", () => { $("count").textContent = $("body").value.length.toLocaleString("ko-KR"); });
  for (const id in need) $(id).addEventListener("input", () => $(id).removeAttribute("aria-invalid"));

  let id = null;                                             // 다시 눌러도 같은 글이 두 번 쌓이지 않게 하는 번호
  form.addEventListener("input", () => { id = null; });
  form.addEventListener("submit", async e => {
    e.preventDefault(); $("ask-msg").textContent = "";
    const bad = Object.keys(need).find(k => !$(k).value.trim());
    if (bad) { $("ask-msg").textContent = need[bad]; $(bad).setAttribute("aria-invalid", "true"); $(bad).focus(); return; }
    id = id || crypto.randomUUID();
    const data = { action: "write", id, website: $("website").value };
    for (const k of ["kind", "nick", "title", "body"]) data[k] = $(k).value.trim();
    try {
      const r = await busy(form.querySelector("button"), "보내는 중", () => send(data));
      if (!r.ok) { $("ask-msg").textContent = r.error || LOST; return; }
      $("code").textContent = $("ticket").value = r.ticket;
      try { localStorage.setItem(KEY, r.ticket); } catch (err) { /* 저장하지 못해도 화면의 번호로 확인할 수 있다 */ }
      form.reset(); id = null; $("count").textContent = "0"; form.hidden = true; $("done").hidden = false; $("done").focus();
    } catch (err) { $("ask-msg").textContent = LOST; }
  });
  $("again").onclick = () => { $("done").hidden = true; form.hidden = false; $("kind").focus(); };
  $("copy").onclick = async () => {
    try { await navigator.clipboard.writeText($("code").textContent); $("copy").textContent = "복사됨"; }
    catch (e) { getSelection().selectAllChildren($("code")); $("copy").textContent = "번호를 선택했습니다"; }
    setTimeout(() => { $("copy").textContent = "복사"; }, 2000);
  };

  try { $("ticket").value = localStorage.getItem(KEY) || ""; } catch (e) { /* 직접 입력하면 된다 */ }
  $("find-form").addEventListener("submit", async e => {
    e.preventDefault(); $("find-note").textContent = ""; $("reply").hidden = true;
    const ticket = $("ticket").value.normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (ticket.length !== 10) { $("find-note").textContent = "접수번호 10자리를 확인해 주세요."; $("ticket").focus(); return; }
    try {
      const r = await busy(e.target.querySelector("button"), "찾는 중", () => send({ action: "read", ticket }));
      if (!r.ok) { $("find-note").textContent = r.error || LOST; return; }
      $("r-meta").textContent = `${r.date} · ${r.kind}`; $("r-title").textContent = r.title; $("r-body").textContent = r.body;
      $("r-answer").textContent = r.answer || "아직 답변이 없습니다."; $("reply").hidden = false; $("reply").focus();
    } catch (err) { $("find-note").textContent = LOST; }
  });
})();
