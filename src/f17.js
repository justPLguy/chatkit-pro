// ChatKit Pro 1.7.0 — auto-foldery (reguła „Do folderu” w zakładce Sprzątanie) i „Wstaw czat jako kontekst”.
// Wszystko lokalnie: auto-foldery zmieniają tylko przypisania folderów w pamięci wtyczki; kontekst to jedno pobranie czatu (jak eksport).
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");

  // =================== auto-foldery ===================
  // Reguła: { target: "sort", words: "faktura, rachunek", gpt: "g-abc123", folder: "f_…", auto: true }
  const wordsOf = r => String(r.words || "").split(/[,;\n]/).map(w => fold(w).trim()).filter(Boolean);
  // z linku https://chatgpt.com/g/g-abc123-nazwa albo z samego ID → "g-abc123" (projekty: g-p-…)
  const gizmoOf = s => { const m = String(s || "").match(/\bg-p-[0-9a-f]{20,}|\bg-[A-Za-z0-9]+/); return m ? m[0] : ""; };
  function matches(r, it) {
    const ws = wordsOf(r), g = gizmoOf(r.gpt);
    if (!ws.length && !g) return false;
    if (ws.length) { const ti = fold(it.title); if (!ws.some(w => ti.includes(w))) return false; }
    if (g && !(it.gizmo && String(it.gizmo).startsWith(g))) return false;
    return true;
  }
  CK.autoFolders = {
    wordsOf, gizmoOf, matches,
    // czaty bez folderu, które pasują do reguły (podgląd i „Uruchom”)
    candidates(r, items) {
      const { chatFolder } = CK.store.data;
      if (!CK.folders.get(r.folder)) return [];
      return items.filter(i => !chatFolder[i.key] && matches(r, i));
    },
    // automatycznie po odświeżeniu listy czatów: tylko czaty bez folderu i niewyjęte ręcznie z folderu
    async apply(items) {
      const d = CK.store.data;
      const rules = (d.rules || []).filter(r => r.target === "sort" && r.auto && CK.folders.get(r.folder));
      if (!rules.length || !items || !items.length) return 0;
      const off = d.autoOff || {};
      let n = 0;
      for (const it of items) {
        if (d.chatFolder[it.key] || off[it.key]) continue;
        const r = rules.find(x => matches(x, it));
        if (r) { d.chatFolder[it.key] = r.folder; n++; }
      }
      if (n) await CK.store.save("chatFolder");
      return n;
    }
  };

  // =================== czat jako kontekst ===================
  const LIMIT = 40000; // znaków — długie czaty: ostatnie wiadomości
  function build(conv, mode) {
    let msgs = CK.linearize(conv).filter(m => m.text && m.text.trim());
    if (mode === "mine") msgs = msgs.filter(m => m.role === "user");
    const line = m => (m.role === "user" ? t("exp.you") : "ChatGPT") + ":\n" + m.text.trim();
    const parts = msgs.map(line);
    let cut = 0;
    while (parts.length > 1 && parts.join("\n\n").length > LIMIT) { parts.shift(); cut++; }
    let body = parts.join("\n\n");
    if (body.length > LIMIT) body = "…" + body.slice(-LIMIT);
    const text = t("ctx.head", { title: conv.title || t("untitled") }) + "\n\n\"\"\"\n" + body + "\n\"\"\"\n\n";
    return { text, n: msgs.length - cut, cut };
  }

  let toastT = 0;
  function toast(msg, err) {
    let d = document.getElementById("ck17-toast");
    if (!d) { d = document.createElement("div"); d.id = "ck17-toast"; document.body.appendChild(d); }
    d.textContent = msg;
    d.style.cssText = "position:fixed;z-index:2147483646;left:50%;transform:translateX(-50%);bottom:110px;max-width:min(560px,90vw);" +
      "background:" + (err ? "#b45309" : "#16a34a") + ";color:#fff;border-radius:8px;padding:7px 13px;font:600 12.5px/1.4 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35)";
    clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 4500);
  }

  CK.context = {
    build, LIMIT,
    async insert(id, title) {
      const ui = CK.ui; if (!ui) return false;
      const mode = await ui.modal("⤵ " + t("ctx.title", { title: title || t("untitled") }),
        () => ui.el("p", { class: "muted", style: "margin:0" }, t("ctx.howTo")),
        [{ label: t("ui.cancel"), result: null }, { label: t("ctx.mine"), result: "mine" }, { label: t("ctx.all"), cls: "primary", result: "all" }]);
      if (!mode) return false;
      try {
        toast(t("ctx.loading"));
        const conv = await CK.getConversation(id);
        const r = build(conv, mode);
        if (!r.n) { toast(t("ctx.empty"), true); return false; }
        ui.close && ui.close();
        if (!CK.dom.insertIntoComposer(r.text)) {
          try { await navigator.clipboard.writeText(r.text); } catch (e) { /* bez schowka — trudno */ }
          toast(t("ctx.copied"), true); return false;
        }
        toast(r.cut ? t("ctx.cut", { n: r.n, cut: r.cut }) : t("ctx.done", { n: r.n }));
        return true;
      } catch (e) { toast(t("msg.error", { e: e.message }), true); return false; }
    }
  };
})();
