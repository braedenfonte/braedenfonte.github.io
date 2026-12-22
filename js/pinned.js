/* Pinned tasks at the very top of the Morning brief (data/pinned.json).
   Tap the circle to check one off. Checked tasks stay crossed out for a day, then disappear.
   Checkmarks are saved in this browser (localStorage "bf-pinned-done"). */
(function(){
  const brief = document.querySelector("#v-brief .page-h");
  if (!brief) return;
  const box = document.createElement("div");
  box.className = "panel tdo pin"; box.id = "pinCard"; box.hidden = true;
  box.style.borderLeft = "4px solid var(--accent)"; box.style.borderRadius = "0 16px 16px 0";
  brief.insertAdjacentElement("afterend", box);

  const load = () => { try { return JSON.parse(localStorage.getItem("bf-pinned-done")) || {}; } catch(e){ return {}; } };
  const save = d => { try { localStorage.setItem("bf-pinned-done", JSON.stringify(d)); } catch(e){} };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const ck = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  let TASKS = [];

  function render(){
    const done = load(), now = Date.now();
    const show = TASKS.filter(t => !done[t.id] || now - done[t.id] < 864e5);   // hide a day after checking off
    if (!show.length){ box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<span class="eyebrow">Pinned task</span>' + show.map(t =>
      '<div class="td' + (done[t.id] ? " done" : "") + '" data-pin="' + esc(t.id) + '" style="margin-top:10px;grid-template-columns:auto minmax(0,1fr)">' +
        '<button type="button" class="td-ck" aria-pressed="' + !!done[t.id] + '" aria-label="' + (done[t.id] ? "Mark not done: " : "Mark done: ") + esc(t.title) + '">' + ck + '</button>' +
        '<div><div class="td-t">' + esc(t.title) + '</div></div></div>').join("");
  }
  box.addEventListener("click", e => {
    const row = e.target.closest("[data-pin]"); if (!row || !e.target.closest(".td-ck")) return;
    const d = load(), id = row.dataset.pin;
    if (d[id]) delete d[id]; else d[id] = Date.now();
    save(d); render();
  });
  try { fetch("/data/pinned.json", {cache:"no-store"}).then(r => r.ok ? r.json() : null).then(j => { if (j && Array.isArray(j.tasks)){ TASKS = j.tasks; render(); } }).catch(() => {}); } catch(e){}
})();
