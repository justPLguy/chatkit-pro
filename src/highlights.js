// ChatKit Pro — zakreślenia z adnotacjami (od 1.6.0).
// Zaznacz tekst w wiadomości → wybierz kolor (pasek pod zaznaczeniem). Kliknij zakreślenie → dymek: adnotacja, kolor, kopiuj, usuń.
// Malujemy przez CSS Custom Highlight API (CSS.highlights + ::highlight) — NIE zmieniamy drzewa DOM ChatGPT,
// więc nic nie gryzie się z Reactem. Zakreślenie jest zakotwiczone w tekście wiadomości (bez białych znaków)
// + kilka znaków przed i po — wraca po przeładowaniu, przewinięciu i przerysowaniu odpowiedzi.
// Dane: chrome.storage.local „highlights” (tylko ten komputer). Wymaga Chrome 105+ / Firefox 140+.
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const COLORS = { yellow: "#facc15", green: "#4ade80", blue: "#60a5fa", pink: "#f472b6" };
  const PRE = 24, MAXQ = 4000, MAX = 3000;
  const supported = () => !!(window.CSS && CSS.highlights && typeof window.Highlight === "function");
  const enabled = () => CK.on() && CK.store.data.settings.highlights !== false;
  const isWs = c => c === " " || c === "\n" || c === "\t" || c === "\r" || c === " " || /\s/.test(c);
  const SKIP = "button, svg, style, script, .sr-only, [aria-hidden='true'], #chatkit-pro-host";
  const FILTER = { acceptNode: n => (n.parentElement && n.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) };

  // Tekst elementu bez białych znaków + mapa: indeks znaku → (węzeł tekstowy, przesunięcie).
  function textMap(root) {
    const nodes = [], ni = [], off = [], chars = [];
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, FILTER);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const v = n.nodeValue, k = nodes.push(n) - 1;
      for (let i = 0; i < v.length; i++) if (!isWs(v[i])) { chars.push(v[i]); ni.push(k); off.push(i); }
    }
    return { s: chars.join(""), nodes, ni, off };
  }
  const rangeOf = (m, a, b) => { const r = document.createRange(); r.setStart(m.nodes[m.ni[a]], m.off[a]); r.setEnd(m.nodes[m.ni[b - 1]], m.off[b - 1] + 1); return r; };
  const commonTail = (x, y) => { let n = 0; while (n < x.length && n < y.length && x[x.length - 1 - n] === y[y.length - 1 - n]) n++; return n; };
  const commonHead = (x, y) => { let n = 0; while (n < x.length && n < y.length && x[n] === y[n]) n++; return n; };
  // Znajdź zakreślenie w mapie wiadomości (przy powtórzeniach wybierz to z najlepiej pasującym otoczeniem).
  function locate(h, m) {
    if (!h.q) return null;
    let best = -1, score = -1;
    for (let i = m.s.indexOf(h.q), guard = 0; i >= 0 && guard < 200; i = m.s.indexOf(h.q, i + 1), guard++) {
      const sc = commonTail(m.s.slice(Math.max(0, i - PRE), i), h.pre || "") + commonHead(m.s.slice(i + h.q.length, i + h.q.length + PRE), h.suf || "");
      if (sc > score) { score = sc; best = i; }
    }
    return best < 0 ? null : rangeOf(m, best, best + h.q.length);
  }

  // ---------- dane ----------
  const H = CK.highlights = {
    COLORS, supported, textMap, locate,
    list: () => CK.store.data.highlights || (CK.store.data.highlights = []),
    forConv: id => H.list().filter(h => h.conv === id),
    get: id => H.list().find(h => h.id === id),
    // Zakreślenie z bieżącego zaznaczenia (musi być w jednej wiadomości).
    async fromSelection(color = "yellow") {
      const sel = document.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
      const r = sel.getRangeAt(0);
      const msg = CK.dom.messages().find(m => m.el.contains(r.startContainer) && m.el.contains(r.endContainer));
      if (!msg) { toast(t("hl.oneMsg"), true); return null; }
      const m = textMap(msg.el);
      let a = -1, b = -1;
      for (let i = 0; i < m.s.length; i++) {
        const n = m.nodes[m.ni[i]], o = m.off[i];
        if (r.comparePoint(n, o) >= 0 && r.comparePoint(n, o + 1) <= 0) { if (a < 0) a = i; b = i + 1; }
        else if (a >= 0) break;
      }
      if (a < 0) return null;
      const q = m.s.slice(a, Math.min(b, a + MAXQ));
      const h = { id: CK.uid("hl"), conv: CK.dom.convId(), convTitle: (document.title || "").replace(/\s*[-|–]\s*ChatGPT\s*$/i, "").replace(/^ChatGPT$/i, ""),
        msg: msg.id, role: msg.role, q, pre: m.s.slice(Math.max(0, a - PRE), a), suf: m.s.slice(a + q.length, a + q.length + PRE),
        text: sel.toString().replace(/\s+/g, " ").trim().slice(0, 1000), color: COLORS[color] ? color : "yellow", note: "", added: Date.now() };
      const arr = H.list(); arr.unshift(h); if (arr.length > MAX) arr.length = MAX;
      await CK.store.save("highlights");
      sel.removeAllRanges();
      apply();
      toast(t("hl.saved"));
      return h;
    },
    async update(id, patch) { const h = H.get(id); if (!h) return; Object.assign(h, patch, { edited: Date.now() }); await CK.store.save("highlights"); apply(); },
    async remove(id) { CK.store.data.highlights = H.list().filter(h => h.id !== id); await CK.store.save("highlights"); apply(); },
    async editNote(h) {
      const ui = CK.ui; if (!ui) return;
      const ta = ui.el("textarea", { rows: 5, value: h.note || "", placeholder: t("hl.notePh") });
      const res = await ui.modal(t("hl.note"), () => ui.el("div", { class: "form" }, ui.el("div", { class: "quote" }, "„" + (h.text || h.q).slice(0, 400) + "”"), ta),
        [{ label: t("ui.cancel"), result: null }, { label: t("ui.save"), cls: "primary", value: () => ({ note: ta.value.trim() }) }]);
      if (res) await H.update(h.id, res);
    },
    // Przejdź do zakreślenia (otwiera czat, przewija do wiadomości i do samego fragmentu).
    async scrollTo(h) {
      if (CK.dom.convId() !== h.conv) { await CK.goto(h.conv, h.msg); return; }
      await CK.dom.scrollToMessage(h.msg);
      await CK.sleep(450); apply();
      const hit = painted.find(p => p.h.id === h.id);
      if (hit) { const el = hit.range.startContainer.parentElement; el && el.scrollIntoView({ behavior: "smooth", block: "center" }); }
      else toast(t("hl.notFound"), true);
    },
    apply: () => apply(),
    get painted() { return painted.map(p => p.h.id); }
  };

  // ---------- malowanie ----------
  let painted = []; // [{ h, range }]
  const NAMES = [...Object.keys(COLORS).map(c => "ckp-hl-" + c), "ckp-hl-note"];
  const style = document.createElement("style");
  style.id = "chatkit-pro-hl-style";
  style.textContent = Object.entries(COLORS).map(([c, v]) => `::highlight(ckp-hl-${c}) { background-color: ${v}66; }`).join("\n") +
    "\n::highlight(ckp-hl-note) { text-decoration: underline dotted 2px; text-decoration-color: #ef4444; }";
  function clear() { if (supported()) for (const n of NAMES) CSS.highlights.delete(n); painted = []; }
  function apply() {
    clearTimeout(applyTimer); applyTimer = null;
    if (!supported()) return;
    clear();
    const conv = CK.dom.convId();
    if (!enabled() || !conv) { hidePop(); return; }
    const hs = H.forConv(conv);
    if (!hs.length) { hidePop(); return; }
    if (!style.isConnected) CK.keepAttached(style);
    const maps = new Map(), groups = {};
    for (const h of hs) {
      const el = CK.dom.findMessageEl(h.msg);
      if (!el) continue;
      if (!maps.has(el)) maps.set(el, textMap(el));
      const range = locate(h, maps.get(el));
      if (!range) continue;
      painted.push({ h, range });
      (groups["ckp-hl-" + (COLORS[h.color] ? h.color : "yellow")] ||= []).push(range);
      if (h.note) (groups["ckp-hl-note"] ||= []).push(range);
    }
    for (const [name, ranges] of Object.entries(groups)) CSS.highlights.set(name, new Highlight(...ranges));
    if (pop.h && !painted.some(p => p.h.id === pop.h.id)) hidePop();
  }
  let applyTimer = null, applyAt = 0;
  // odśwież za chwilę; krótszy termin wygrywa z już zaplanowanym dłuższym
  const applySoon = (ms = 500) => { const at = Date.now() + ms; if (applyTimer && applyAt <= at) return; clearTimeout(applyTimer); applyAt = at; applyTimer = setTimeout(apply, ms); };

  // ---------- dymek po kliknięciu w zakreślenie ----------
  const host = document.createElement("div");
  host.id = "chatkit-pro-hl";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
    .pop { position: fixed; z-index: 2147483645; display: none; width: 300px; font-size: 12.5px; padding: 8px; flex-direction: column; gap: 6px;
           background: var(--ck-bg, #1f1f1f); color: var(--ck-tx, #eee); border: 1px solid var(--ck-line2, #444); border-radius: 10px; box-shadow: 0 6px 22px rgba(0,0,0,.45); }
    .pop.on { display: flex; }
    .row { display: flex; align-items: center; gap: 6px; }
    .dot { width: 16px; height: 16px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
    .dot.on { border-color: var(--ck-strong, #fff); }
    .sp { flex: 1; }
    .ib { background: none; border: none; color: var(--ck-mut, #bbb); cursor: pointer; font-size: 13px; padding: 2px 5px; border-radius: 6px; }
    .ib:hover { color: var(--ck-strong, #fff); background: var(--ck-bg3, #2a2a2a); }
    .note { white-space: pre-wrap; word-break: break-word; line-height: 1.45; color: var(--ck-tx2, #ddd); max-height: 160px; overflow: auto; }
    .muted { color: var(--ck-mut3, #777); }
    textarea { width: 100%; min-height: 70px; resize: vertical; background: var(--ck-bg3, #2a2a2a); border: 1px solid var(--ck-line2, #444); color: var(--ck-tx, #eee); border-radius: 6px; padding: 5px 7px; font: inherit; line-height: 1.4; }
    .btn { background: var(--ck-bg4, #2f2f2f); color: var(--ck-tx, #eee); border: 1px solid var(--ck-line2, #444); border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 12px; }
    .btn.pri { background: var(--ck-acc2, #dc2626); border-color: var(--ck-acc2, #dc2626); color: #fff; }
    #toast { position: fixed; z-index: 2147483646; display: none; left: 50%; transform: translateX(-50%); bottom: 110px; background: #16a34a; color: #fff; border-radius: 8px; padding: 6px 12px; font-size: 12.5px; font-weight: 600; }
    #toast.err { background: #b45309; }
  </style><div class="pop"></div><div id="toast"></div>`;
  const popEl = root.querySelector(".pop"), toastEl = root.querySelector("#toast");
  const pop = { h: null, editing: false };
  const h_ = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (v == null) continue; if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (k === "class") n.className = v; else if (k === "style") n.style.cssText = v; else n.setAttribute(k, v); }
    for (const c of kids.flat()) if (c != null) n.append(c);
    return n;
  };
  let toastT;
  function toast(msg, warn = false) {
    if (!host.isConnected) CK.keepAttached(host);
    toastEl.textContent = (warn ? "" : "✓ ") + msg; toastEl.className = warn ? "err" : ""; toastEl.style.display = "block";
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.display = "none"; }, 2200);
  }
  function hidePop() { pop.h = null; pop.editing = false; popEl.classList.remove("on"); }
  function drawPop() {
    const h = pop.h && H.get(pop.h.id); if (!h) return hidePop();
    pop.h = h;
    const dots = Object.entries(COLORS).map(([c, v]) => h_("button", { class: "dot" + (h.color === c ? " on" : ""), style: "background:" + v, title: t("hl.color"), onclick: () => H.update(h.id, { color: c }).then(drawPop) }));
    const head = h_("div", { class: "row" }, ...dots, h_("span", { class: "sp" }),
      h_("button", { class: "ib", title: t("ui.copy"), onclick: async () => { try { await navigator.clipboard.writeText(h.text || h.q); toast(t("msg.copied")); } catch {} } }, "⧉"),
      h_("button", { class: "ib", title: t("ui.delete"), onclick: async () => { await H.remove(h.id); hidePop(); } }, "🗑"),
      h_("button", { class: "ib", title: t("nb.close"), onclick: hidePop }, "✕"));
    if (pop.editing) {
      const ta = h_("textarea", { placeholder: t("hl.notePh") }); ta.value = h.note || "";
      const save = async () => { pop.editing = false; await H.update(h.id, { note: ta.value.trim() }); drawPop(); };
      ta.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") { pop.editing = false; drawPop(); } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); });
      popEl.replaceChildren(head, ta, h_("div", { class: "row" }, h_("span", { class: "sp" }),
        h_("button", { class: "btn", onclick: () => { pop.editing = false; drawPop(); } }, t("ui.cancel")), h_("button", { class: "btn pri", onclick: save }, t("ui.save"))));
      setTimeout(() => ta.focus(), 0);
    } else {
      popEl.replaceChildren(head,
        h.note ? h_("div", { class: "note" }, h.note) : h_("div", { class: "muted" }, t("hl.noNote")),
        h_("div", { class: "row" }, h_("button", { class: "btn", onclick: () => { pop.editing = true; drawPop(); } }, "✎ " + (h.note ? t("nb.edit") : t("hl.addNote")))));
    }
  }
  function showPop(h, x, y) {
    if (!host.isConnected) CK.keepAttached(host);
    CK.applyTheme(host, root);
    pop.h = h; pop.editing = false; drawPop();
    popEl.classList.add("on");
    const w = 300, ht = popEl.getBoundingClientRect().height || 120;
    popEl.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + "px";
    popEl.style.top = (y + 16 + ht < window.innerHeight ? y + 16 : Math.max(8, y - ht - 16)) + "px";
  }
  const caretAt = (x, y) => {
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); return p && { node: p.offsetNode, offset: p.offset }; }
    if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r && { node: r.startContainer, offset: r.startOffset }; }
    return null;
  };
  H.hitAt = (node, offset) => { const p = painted.find(({ range }) => { try { return range.isPointInRange(node, offset); } catch { return false; } }); return p ? p.h : null; };
  H.openPop = (h, x = window.innerWidth / 2, y = 200) => showPop(h, x, y);

  document.addEventListener("click", e => {
    if (e.composedPath().includes(host)) return;
    if (!painted.length) return;
    const sel = document.getSelection();
    if (sel && !sel.isCollapsed) return;
    if (e.target.closest && e.target.closest("a, button, input, textarea, [contenteditable='true']")) { hidePop(); return; }
    const pos = caretAt(e.clientX, e.clientY);
    const h = pos && H.hitAt(pos.node, pos.offset);
    if (h) showPop(h, e.clientX, e.clientY); else hidePop();
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && pop.h && !pop.editing) hidePop(); }, true);

  CK.ready.then(() => {
    let lastPath = location.pathname;
    CK.store.onChange(() => { CK.applyTheme(host, root); applySoon(50); });
    // ChatGPT dokłada/przerysowuje wiadomości (przewijanie, pisanie odpowiedzi) — odśwież zakotwiczenia, ale tylko gdy w tym czacie coś jest
    new MutationObserver(() => {
      if (location.pathname !== lastPath) { lastPath = location.pathname; hidePop(); applySoon(800); return; }
      const c = CK.dom.convId();
      if (c && (painted.length || H.forConv(c).length)) applySoon(600);
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    setTimeout(apply, 1200);
  });
})();
