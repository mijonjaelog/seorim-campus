/* 학번 입력 문: 숫자 6자리면 누구나 들어간다. 번호는 저장하거나 보내지 않고, 이 탭에서 들어왔다는 표시만 남긴다.
 * 분위기를 위한 장치이며 보안 기능은 아니다. */
(function () {
  "use strict";
  const KEY = "seorim-entered", root = document.documentElement, map = /map\.html$/.test(location.pathname);
  let open = false;
  try { open = sessionStorage.getItem(KEY) === "1"; } catch (e) { open = map; }      // 저장소가 막힌 브라우저에서 지도가 되돌아가지 않게
  if (open) return;
  if (map) { location.replace("index.html?map" + location.hash); return; }

  root.classList.add("locked");
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("gate"), box = document.getElementById("student-no"), msg = document.getElementById("gate-msg"), hint = msg.textContent;
    const say = bad => { msg.textContent = bad ? "숫자 6자리를 입력해 주세요." : hint; msg.classList.toggle("bad", bad); box.setAttribute("aria-invalid", String(bad)); };
    const clean = () => { const v = box.value.normalize("NFKC").replace(/\D/g, "").slice(0, 6); if (v !== box.value) box.value = v; };
    box.addEventListener("input", e => { if (!e.isComposing) clean(); say(false); });
    box.addEventListener("compositionend", clean);
    form.addEventListener("submit", e => {
      e.preventDefault(); clean();
      if (!/^\d{6}$/.test(box.value)) { say(true); box.focus(); return; }
      box.value = ""; box.blur();
      try { sessionStorage.setItem(KEY, "1"); } catch (err) { /* 저장하지 못해도 들어간다 */ }
      if (location.search === "?map") { location.replace("map.html" + location.hash); return; }
      root.classList.remove("locked");
      const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)) || document.getElementById("symbol");
      requestAnimationFrame(() => to.scrollIntoView());
    });
  });
})();
