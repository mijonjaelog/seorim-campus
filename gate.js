/* 학번 입력 문: 숫자 6자리면 누구나 들어간다. 번호는 저장하거나 보내지 않고, 이 탭에서 들어왔다는 표시만 남긴다.
 * 분위기를 위한 장치이며 보안 기능은 아니다. */
(function () {
  "use strict";
  const KEY = "seorim-entered", root = document.documentElement, page = (/\/(map|contact|dept)(\.html)?$/.exec(location.pathname) || [])[1];
  let open = false;
  try { open = sessionStorage.getItem(KEY) === "1"; } catch (e) { open = !!page; }      // 저장소가 막힌 브라우저에서 안쪽 페이지가 되돌아가지 않게
  if (open) return;
  if (page) { location.replace("index.html?" + page + location.hash); return; }

  root.classList.add("locked");
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("gate"), box = document.getElementById("student-no"), msg = document.getElementById("gate-msg"), hint = msg.textContent;
    const say = bad => { msg.textContent = bad ? "숫자 6자리를 입력해 주세요." : hint; msg.classList.toggle("bad", bad); box.setAttribute("aria-invalid", String(bad)); };
    const clean = () => { const v = box.value.normalize("NFKC").replace(/\D/g, "").slice(0, 6); if (v !== box.value) box.value = v; };
    let going = 0;                                             // 6자리를 다 적으면 마지막 숫자를 잠깐 보여 주고 바로 들어간다
    const typed = () => { clean(); clearTimeout(going); if (box.value.length === 6) going = setTimeout(() => form.requestSubmit(), 200); };
    box.addEventListener("input", e => { if (!e.isComposing) typed(); say(false); });
    box.addEventListener("compositionend", typed);
    form.addEventListener("submit", e => {
      e.preventDefault(); clearTimeout(going); clean();
      if (!/^\d{6}$/.test(box.value)) { say(true); box.focus(); return; }
      box.value = ""; box.blur();
      try { sessionStorage.setItem(KEY, "1"); } catch (err) { /* 저장하지 못해도 들어간다 */ }
      const next = { "?map": "map.html", "?contact": "contact.html", "?dept": "dept.html" }[location.search];
      if (next) { location.replace(next + location.hash); return; }
      root.classList.remove("locked");
      const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)) || document.getElementById("symbol");
      requestAnimationFrame(() => to.scrollIntoView());
    });
  });
})();
