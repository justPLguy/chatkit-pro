// ChatKit Pro — notatnik (notatka globalna) i edycja notatek (od 1.6.0).
// Notatnik: jedna notatka dostępna w każdym czacie — pływające okno (przeciągnij za nagłówek, rozmiar w rogu),
// Alt+Shift+N albo przycisk w zakładce „Zakładki i notatki”. Zapisuje się sam (chrome.storage.local, tylko ten komputer).
// Menedżer (tabs-extra.js) korzysta stąd z edycji notatek oraz eksportu/importu JSON.
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const LS = "ckp.notepad", MAXLEN = 200000;

  // ---------- dane ----------
  let saveTimer = null;
  const N = CK.notes = {
    global: () => CK.store.data.globalNote || "",
    async saveGlobal(text) {
      CK.store.data.globalNote = String(text || "").slice(0, MAXLEN);
      await CK.store.save("globalNote");
    },
    saveGlobalSoon(text, done) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => { saveTimer = null; await N.saveGlobal(text); done && done(); }, 500);
    },
    async updateNote(id, text) {
      const n = CK.store.data.notes.find(x => x.id === id); if (!n) return false;
      n.text = String(text || "").trim(); n.edited = Date.now();
      await CK.store.save("notes"); return true;
    },
    async setChatNote(conv, text) {
      if (String(text || "").trim()) CK.store.data.chatNotes[conv] = String(text); else delete CK.store.data.chatNotes[conv];
      await CK.store.save("chatNotes");
    },
    async editNote(n) {
      const ui = CK.ui; if (!ui) return;
      const ta = ui.el("textarea", { rows: 6, value: n.text || "" });
      const text = await ui.modal(t("nb.editTitle"), () => ui.el("div", { class: "form" }, n.quote ? ui.el("div", { class: "quote" }, "„" + n.quote.slice(0, 400) + "”") : null, ta),
        [{ label: t("ui.cancel"), result: null }, { label: t("ui.save"), cls: "primary", value: () => ta.value.trim() || false }]);
      if (text) await N.updateNote(n.id, text);
    },
    async editChatNote(conv, title) {
      const ui = CK.ui; if (!ui) return;
      const ta = ui.el("textarea", { rows: 8, value: CK.store.data.chatNotes[conv] || "" });
      const res = await ui.modal(t("nb.chatNoteTitle", { title: title || conv.slice(0, 8) + "…" }), () => ui.el("div", { class: "form" }, ta),
        [{ label: t("ui.cancel"), result: null }, { label: t("ui.save"), cls: "primary", value: () => ({ text: ta.value }) }]);
      if (res) await N.setChatNote(conv, res.text);
    },
    exportJson() {
      const d = CK.store.data;
      CK.download(`chatkit-notes-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify({ app: "ChatKit Pro", type: "notes", version: CK.VERSION, exported: new Date().toISOString(), globalNote: d.globalNote || "", notes: d.notes, chatNotes: d.chatNotes, bookmarks: d.bookmarks, highlights: d.highlights || [] }, null, 2), "application/json");
    },
    // Scala z tym, co już jest (niczego nie kasuje). Zwraca liczbę dodanych/uzupełnionych elementów.
    async importJson(file) {
      const j = JSON.parse(await file.text());
      if (!j || typeof j !== "object") throw new Error("JSON");
      const d = CK.store.data; let n = 0;
      if (j.bookmarks && typeof j.bookmarks === "object") for (const [k, b] of Object.entries(j.bookmarks)) if (b && b.conv && !d.bookmarks[k]) { d.bookmarks[k] = b; n++; }
      if (Array.isArray(j.notes)) {
        const have = new Set(d.notes.map(x => x.id)), same = new Set(d.notes.map(x => x.conv + "\u0000" + x.quote + "\u0000" + x.text));
        for (const x of j.notes) if (x && x.text && !have.has(x.id) && !same.has(x.conv + "\u0000" + x.quote + "\u0000" + x.text)) { d.notes.push({ ...x, id: x.id || CK.uid("n") }); n++; }
        d.notes.sort((a, b) => (b.added || 0) - (a.added || 0));
      }
      if (j.chatNotes && typeof j.chatNotes === "object") for (const [k, v] of Object.entries(j.chatNotes)) {
        if (!v || !String(v).trim()) continue;
        const cur = d.chatNotes[k];
        if (!cur) { d.chatNotes[k] = v; n++; } else if (!cur.includes(v)) { d.chatNotes[k] = cur + "\n\n---\n" + v; n++; }
      }
      if (typeof j.globalNote === "string" && j.globalNote.trim()) {
        const cur = d.globalNote || "";
        if (!cur.trim()) { d.globalNote = j.globalNote; n++; } else if (!cur.includes(j.globalNote)) { d.globalNote = (cur + "\n\n---\n" + j.globalNote).slice(0, MAXLEN); n++; }
      }
      if (Array.isArray(j.highlights)) {
        d.highlights = d.highlights || [];
        const have = new Set(d.highlights.map(x => x.id)), same = new Set(d.highlights.map(x => x.conv + "\u0000" + x.msg + "\u0000" + x.q));
        for (const x of j.highlights) if (x && x.conv && x.q && !have.has(x.id) && !same.has(x.conv + "\u0000" + x.msg + "\u0000" + x.q)) { d.highlights.push({ ...x, id: x.id || CK.uid("hl") }); n++; }
        d.highlights.sort((a, b) => (b.added || 0) - (a.added || 0));
      }
      await CK.store.save("bookmarks", "notes", "chatNotes", "globalNote", "highlights");
      return n;
    },
    toggleNotepad(open) { return toggle(open); },
    get notepadOpen() { return box.classList.contains("on"); }
  };

  // ---------- okno notatnika ----------
  const host = document.createElement("div");
  host.id = "chatkit-pro-notepad";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
    .np { position: fixed; z-index: 2147483644; display: none; flex-direction: column; width: 380px; height: 360px; min-width: 260px; min-height: 180px;
          max-width: 95vw; max-height: 90vh; resize: both; overflow: hidden; font-size: 12.5px;
          background: var(--ck-bg, #1f1f1f); color: var(--ck-tx, #eee); border: 1px solid var(--ck-line2, #444); border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.4); }
    .np.on { display: flex; }
    .hd { display: flex; align-items: center; gap: 6px; padding: 7px 8px 7px 12px; border-bottom: 1px solid var(--ck-line, #333); cursor: move; user-select: none; }
    .hd b { flex: 1; font-size: 13px; }
    .st { color: var(--ck-mut3, #777); font-size: 11px; }
    .ib { background: none; border: none; color: var(--ck-mut, #bbb); cursor: pointer; font-size: 14px; padding: 2px 5px; border-radius: 6px; }
    .ib:hover { color: var(--ck-strong, #fff); background: var(--ck-bg3, #2a2a2a); }
    textarea { flex: 1; width: 100%; resize: none; border: none; outline: none; padding: 10px 12px; background: var(--ck-bg2, #242424); color: var(--ck-tx, #eee);
               font: 13px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
    .ft { color: var(--ck-mut3, #777); font-size: 11px; padding: 5px 12px 6px; border-top: 1px solid var(--ck-line, #333); }
  </style>
  <div class="np"><div class="hd"><b></b><span class="st"></span><button class="ib" data-a="md"></button><button class="ib" data-a="x">✕</button></div>
  <textarea spellcheck="true"></textarea><div class="ft"></div></div>`;
  const box = root.querySelector(".np"), ta = root.querySelector("textarea"), st = root.querySelector(".st");
  const ls = { get() { try { return JSON.parse(localStorage.getItem(LS) || "{}"); } catch { return {}; } }, set(v) { try { localStorage.setItem(LS, JSON.stringify({ ...ls.get(), ...v })); } catch {} } };

  function labels() {
    root.querySelector(".hd b").textContent = "📒 " + t("nb.title");
    root.querySelector('[data-a="md"]').textContent = "⬇";
    root.querySelector('[data-a="md"]').title = t("nb.download");
    root.querySelector('[data-a="x"]').title = t("nb.close");
    root.querySelector(".ft").textContent = t("nb.hint");
    ta.placeholder = t("nb.ph");
  }
  function place() {
    const p = ls.get();
    const w = Math.min(p.w || 380, window.innerWidth - 20), h = Math.min(p.h || 360, window.innerHeight - 20);
    box.style.width = w + "px"; box.style.height = h + "px";
    const x = p.x != null ? p.x : window.innerWidth - w - 24, y = p.y != null ? p.y : 80;
    box.style.left = Math.max(4, Math.min(window.innerWidth - 120, x)) + "px";
    box.style.top = Math.max(4, Math.min(window.innerHeight - 60, y)) + "px";
  }
  function toggle(open) {
    const on = open == null ? !box.classList.contains("on") : !!open;
    if (on) {
      if (!host.isConnected) CK.keepAttached(host);
      CK.applyTheme(host, root); labels(); place();
      ta.value = N.global(); st.textContent = "";
      box.classList.add("on");
      setTimeout(() => ta.focus(), 0);
    } else {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; N.saveGlobal(ta.value); }
      box.classList.remove("on");
    }
    ls.set({ open: on });
    return on;
  }

  ta.addEventListener("input", () => { st.textContent = "…"; N.saveGlobalSoon(ta.value, () => { st.textContent = "✓ " + t("nb.saved"); }); });
  ta.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") toggle(false); }); // skróty ChatGPT nie łapią pisania w notatniku
  root.querySelector('[data-a="x"]').addEventListener("click", () => toggle(false));
  root.querySelector('[data-a="md"]').addEventListener("click", () => CK.download(`chatkit-notepad-${new Date().toISOString().slice(0, 10)}.md`, "# " + t("nb.title") + "\n\n" + ta.value + "\n", "text/markdown"));
  // przeciąganie za nagłówek
  root.querySelector(".hd").addEventListener("mousedown", e => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = ev => { box.style.left = Math.max(0, Math.min(window.innerWidth - 80, ev.clientX - dx)) + "px"; box.style.top = Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - dy)) + "px"; };
    const up = () => { document.removeEventListener("mousemove", move, true); document.removeEventListener("mouseup", up, true); const b = box.getBoundingClientRect(); ls.set({ x: Math.round(b.left), y: Math.round(b.top) }); };
    document.addEventListener("mousemove", move, true); document.addEventListener("mouseup", up, true);
  });
  // zapamiętaj rozmiar (róg „resize”)
  box.addEventListener("mouseup", () => { const b = box.getBoundingClientRect(); if (box.classList.contains("on") && b.width) ls.set({ w: Math.round(b.width), h: Math.round(b.height) }); });

  CK.ready.then(() => {
    labels();
    // zmiana z innej karty / importu — tylko gdy akurat nie piszesz w notatniku
    CK.store.onChange(() => {
      if (!CK.on() && box.classList.contains("on")) { box.classList.remove("on"); return; }
      CK.applyTheme(host, root); labels();
      if (box.classList.contains("on") && root.activeElement !== ta && !saveTimer && ta.value !== N.global()) ta.value = N.global();
    });
    if (CK.on() && ls.get().open) toggle(true);
    document.addEventListener("keydown", e => {
      if (CK.on() && e.altKey && e.shiftKey && e.code === "KeyN") { e.preventDefault(); toggle(); }
    }, true);
    window.addEventListener("resize", () => { if (box.classList.contains("on")) place(); }, { passive: true });
  });
})();
