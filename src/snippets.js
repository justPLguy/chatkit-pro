// ChatKit Pro 1.10.0 — skróty tekstowe: wpisz np. ;podpis w polu wiadomości i naciśnij spację albo Tab → skrót zamienia się w zapisany tekst.
// Zmienne w tekście: {date}, {time}. Dane wspólne dla wszystkich kont (jak prompty): CK.store.data.snippets = [{id, key, text, uses}].
// Zarządzanie: zakładka Prompty → „⚡ Skróty”. Włącznik: ustawienie „snippets” (domyślnie włączone; bez zapisanych skrótów nic się nie dzieje).
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const S = () => CK.store.data.settings;
  const list = () => (Array.isArray(CK.store.data.snippets) ? CK.store.data.snippets : (CK.store.data.snippets = []));
  const normKey = k => String(k || "").trim().replace(/\s+/g, "").slice(0, 32);
  const find = key => key ? list().find(s => s.key === key && s.text) || null : null;
  function vars(text, now = new Date()) {
    const loc = CK.locale || "en-GB";
    return String(text)
      .replace(/\{date\}/g, now.toLocaleDateString(loc, { year: "numeric", month: "2-digit", day: "2-digit" }))
      .replace(/\{time\}/g, now.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" }));
  }
  const inComposer = target => { const c = CK.dom.composer(); return c && target && (target === c || c.contains(target)) ? c : null; };

  // tekst przed kursorem: {before, apply(text)} albo null
  function caret(c) {
    if (c.tagName === "TEXTAREA") {
      const s = c.selectionStart, e = c.selectionEnd;
      if (s == null || s !== e) return null;
      return {
        before: c.value.slice(0, s),
        replace(n, text) {
          const v = c.value, setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
          setter.call(c, v.slice(0, s - n) + text + v.slice(s));
          try { c.selectionStart = c.selectionEnd = s - n + text.length; } catch {}
          c.dispatchEvent(new Event("input", { bubbles: true }));
        }
      };
    }
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !sel.isCollapsed) return null;
    const node = sel.anchorNode, off = sel.anchorOffset;
    if (!node || node.nodeType !== 3 || !c.contains(node)) return null;
    return {
      before: node.data.slice(0, off),
      replace(n, text) {
        const r = document.createRange(); r.setStart(node, off - n); r.setEnd(node, off);
        sel.removeAllRanges(); sel.addRange(r);
        const lines = text.split("\n");
        lines.forEach((line, i) => {
          if (i === 0 && !line) { document.execCommand("delete", false); return; }
          if (i > 0) { if (CK.composerNewline) CK.composerNewline(c); else if (!document.execCommand("insertLineBreak", false)) document.execCommand("insertText", false, "\n"); }
          if (line) document.execCommand("insertText", false, line);
        });
      }
    };
  }

  // zwraca true, gdy skrót został rozwinięty
  function tryExpand(e) {
    if (!CK.on() || S().snippets === false || !list().length) return false;
    if (e.isComposing || e.keyCode === 229 || e.ctrlKey || e.altKey || e.metaKey) return false;
    if (e.key !== " " && e.key !== "Tab") return false;
    const c = inComposer(e.target); if (!c) return false;
    const cur = caret(c); if (!cur) return false;
    const m = cur.before.match(/(^|\s)(\S+)$/); if (!m) return false;
    const sn = find(m[2]); if (!sn) return false;
    e.preventDefault(); e.stopPropagation();
    const text = vars(sn.text) + (e.key === " " && !/\n$/.test(sn.text) ? " " : "");
    cur.replace(m[2].length, text);
    sn.uses = (sn.uses || 0) + 1;
    clearTimeout(tryExpand.t); tryExpand.t = setTimeout(() => CK.store.save("snippets").catch(() => {}), 800);
    return true;
  }
  document.addEventListener("keydown", e => { try { tryExpand(e); } catch (err) { console.debug("[ChatKit Pro] skrót:", err.message); } }, true);

  // =================== widok (zakładka Prompty → ⚡ Skróty) ===================
  const EXAMPLES = () => [[";tldr", t("n110.snEx1")], [";step", t("n110.snEx2")], [";today", t("n110.snEx3")]];
  function view(ui) {
    const { el, button } = ui;
    const box = el("div");
    let saveT = 0;
    const save = () => { clearTimeout(saveT); saveT = setTimeout(() => CK.store.save("snippets"), 500); };
    const dupes = () => { const seen = new Map(); for (const s of list()) if (s.key) seen.set(s.key, (seen.get(s.key) || 0) + 1); return seen; };
    const draw = () => {
      box.replaceChildren();
      const on = S().snippets !== false;
      box.append(
        el("p", { class: "muted", style: "margin:0 0 8px" }, t("n110.snHow")),
        el("label", { class: "chk" }, el("input", { type: "checkbox", checked: on, onchange: async e => { CK.store.data.settings.snippets = e.target.checked; await CK.store.save("settings"); } }), t("n110.snOn")),
        el("div", { class: "rowb", style: "margin:8px 0 10px" },
          button("＋ " + t("n110.snAdd"), () => { list().unshift({ id: CK.uid("s"), key: ";", text: "", uses: 0 }); save(); draw(); setTimeout(() => box.querySelector("input.snk")?.focus(), 0); }, { class: "primary" }),
          !list().length ? button(t("n110.snExamples"), async () => { for (const [k, x] of EXAMPLES()) list().push({ id: CK.uid("s"), key: k, text: x, uses: 0 }); await CK.store.save("snippets"); draw(); }) : null));
      if (!list().length) { box.append(el("div", { class: "empty" }, t("n110.snEmpty"))); return; }
      const dup = dupes();
      for (const s of list()) {
        const bad = !s.key || /\s/.test(s.key) || dup.get(s.key) > 1;
        const key = el("input", { class: "snk", type: "text", value: s.key, placeholder: ";podpis", maxLength: 32, style: "width:120px;font-family:monospace" + (bad ? ";border-color:#ef4444" : ""),
          onchange: e => { s.key = normKey(e.target.value); save(); draw(); } });
        const txt = el("textarea", { rows: 2, value: s.text, placeholder: t("n110.snTextPh"), style: "flex:1;min-width:0;resize:vertical",
          oninput: e => { s.text = e.target.value; save(); } });
        box.append(el("div", { class: "card", style: "display:flex;gap:8px;align-items:flex-start" },
          el("div", {}, key, el("div", { class: "muted", style: "font-size:11px;margin-top:4px" }, bad ? (dup.get(s.key) > 1 ? t("n110.snDup") : t("n110.snBad")) : "×" + (s.uses || 0))),
          txt,
          button("✕", async () => { if (!s.text || confirm(t("n110.snDel", { key: s.key }))) { CK.store.data.snippets = list().filter(x => x !== s); await CK.store.save("snippets"); draw(); } }, { title: t("ui.delete") })));
      }
    };
    draw();
    return box;
  }

  CK.snippets = { list, find, vars, tryExpand, view, normKey };
})();
