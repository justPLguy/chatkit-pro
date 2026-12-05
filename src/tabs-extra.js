// ChatKit Pro — dodatkowe zakładki panelu: Zakładki i notatki, Szukaj w treści, Sprzątanie (reguły), Statystyki.
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);

  // Otwórz czat i przewiń do wiadomości (po przeładowaniu obsłuży to minimapa).
  CK.goto = async (conv, msg) => {
    if (CK.dom.convId() === conv) { if (msg) CK.dom.scrollToMessage(msg); return; }
    try { localStorage.setItem("ckp.goto", JSON.stringify({ conv, msg, at: Date.now() })); } catch {}
    const how = CK.openChat(conv);
    if (how === "spa" && msg) {
      // bez przeładowania: poczekaj, aż ChatGPT pokaże rozmowę, i przewiń do wiadomości
      for (let i = 0; i < 30 && (CK.dom.convId() !== conv || !CK.dom.messages().length); i++) await CK.sleep(300);
      localStorage.removeItem("ckp.goto");
      CK.dom.scrollToMessage(msg);
    }
  };

  // =================== Zakładki i notatki ===================
  const nState = { view: "bookmarks", q: "" };
  function renderNotes(box, ui) {
    const { el, button, select } = ui;
    const d = CK.store.data, N = CK.notes;
    const q = el("input", { type: "search", placeholder: t("ui.searchName"), value: nState.q });
    const listBox = el("div");
    const match = s => !nState.q || String(s).toLowerCase().includes(nState.q.toLowerCase());
    const fileIn = el("input", { type: "file", accept: ".json", style: "display:none", onchange: async e => {
      try { const n = await N.importJson(e.target.files[0]); ui.setMsg(t("nb.imported", { n })); } catch (err) { ui.setMsg(t("msg.badFile", { e: err.message })); }
      e.target.value = "";
    } });
    const draw = () => {
      listBox.replaceChildren();
      if (nState.view === "bookmarks") {
        const arr = Object.entries(d.bookmarks).map(([k, b]) => ({ k, ...b })).filter(b => match(b.snippet + " " + b.convTitle)).sort((a, b) => b.added - a.added);
        for (const b of arr) listBox.append(el("div", { class: "card" },
          el("div", { class: "h" }, el("b", {}, b.convTitle || t("untitled")), el("span", { class: "muted" }, CK.fmtDate(b.time || b.added, true)),
            button("↗ " + t("ui.open"), () => CK.goto(b.conv, b.msg)),
            el("span", { class: "ic", title: t("ui.delete"), onclick: async () => { delete d.bookmarks[b.k]; await CK.store.save("bookmarks"); } }, "✕")),
          el("div", { class: "body" }, (b.role === "user" ? "👤 " : "🤖 ") + b.snippet)));
        if (!arr.length) listBox.append(el("div", { class: "empty" }, t("nt.noBookmarks")));
      } else if (nState.view === "notes") {
        const arr = d.notes.filter(n => match(n.text + " " + n.quote + " " + n.convTitle));
        for (const n of arr) listBox.append(el("div", { class: "card" },
          el("div", { class: "h" }, el("b", {}, n.convTitle || t("untitled")), el("span", { class: "muted" }, CK.fmtDate(n.added, true)),
            button("↗ " + t("ui.open"), () => CK.goto(n.conv, n.msg)),
            N ? el("span", { class: "ic", title: t("nb.edit"), onclick: () => N.editNote(n) }, "✎") : null,
            el("span", { class: "ic", title: t("ui.delete"), onclick: async () => { d.notes = d.notes.filter(x => x.id !== n.id); await CK.store.save("notes"); } }, "✕")),
          n.quote ? el("div", { class: "quote" }, "„" + n.quote + "”") : null,
          el("div", { class: "body", style: "color:var(--ck-tx, #eee)" }, n.text)));
        if (!arr.length) listBox.append(el("div", { class: "empty" }, t("nt.noNotes")));
      } else if (nState.view === "hl" && CK.highlights) {
        const HL = CK.highlights;
        const arr = HL.list().filter(h => match((h.text || h.q) + " " + (h.note || "") + " " + (h.convTitle || "")));
        for (const h of arr) listBox.append(el("div", { class: "card" },
          el("div", { class: "h" }, el("span", { style: "display:inline-block;width:10px;height:10px;border-radius:50%;flex:none;background:" + (HL.COLORS[h.color] || "#facc15") }),
            el("b", {}, h.convTitle || t("untitled")), el("span", { class: "muted" }, CK.fmtDate(h.added, true)),
            button("↗ " + t("ui.open"), () => HL.scrollTo(h)),
            el("span", { class: "ic", title: t("hl.note"), onclick: () => HL.editNote(h) }, "✎"),
            el("span", { class: "ic", title: t("ui.delete"), onclick: () => HL.remove(h.id) }, "✕")),
          el("div", { class: "quote", style: "border-left-color:" + (HL.COLORS[h.color] || "#facc15") }, "„" + (h.text || h.q) + "”"),
          h.note ? el("div", { class: "body", style: "color:var(--ck-tx, #eee)" }, h.note) : null));
        if (!arr.length) listBox.append(el("div", { class: "empty" }, HL.supported() ? t("hl.empty") + " " + t("hl.howTo") : t("hl.unsupported")));
      } else if (nState.view === "global" && N) {
        // notatnik: edycja na miejscu (panel nie przerysowuje się, kiedy piszesz w polu tekstowym)
        const st = el("span", { class: "muted" });
        const ta = el("textarea", { rows: 16, style: "width:100%;min-height:260px", placeholder: t("nb.ph"), value: N.global() });
        ta.addEventListener("input", () => { st.textContent = "…"; N.saveGlobalSoon(ta.value, () => { st.textContent = "✓ " + t("nb.saved"); }); });
        listBox.append(el("p", { class: "muted", style: "margin:0 0 8px" }, t("nb.howTo")), ta,
          el("div", { class: "rowb", style: "margin-top:6px" }, st, el("span", { style: "flex:1" }), button("📒 " + t("nb.asWindow"), () => N.toggleNotepad(true))));
      } else {
        const titles = new Map((CK.sources.chats.items || []).map(c => [c.key, c.title]));
        const arr = Object.entries(d.chatNotes).filter(([id, txt]) => match(txt + " " + (titles.get(id) || "")));
        for (const [id, txt] of arr) listBox.append(el("div", { class: "card" },
          el("div", { class: "h" }, el("b", {}, titles.get(id) || id.slice(0, 8) + "…"), button("↗ " + t("ui.open"), () => CK.goto(id)),
            N ? el("span", { class: "ic", title: t("nb.edit"), onclick: () => N.editChatNote(id, titles.get(id)) }, "✎") : null,
            N ? el("span", { class: "ic", title: t("ui.delete"), onclick: async () => { if (confirm(t("nb.confirmDelChat"))) await N.setChatNote(id, ""); } }, "✕") : null),
          el("div", { class: "body", style: "color:var(--ck-tx, #eee)" }, txt)));
        if (!arr.length) listBox.append(el("div", { class: "empty" }, t("nt.noChatNotes")));
      }
    };
    q.addEventListener("input", e => { nState.q = e.target.value; draw(); });
    const exportMd = () => {
      const lines = ["# ChatKit Pro — " + t("tab.notes"), ""];
      if ((d.globalNote || "").trim()) lines.push("## " + t("nb.title"), "", d.globalNote, "");
      lines.push("## " + t("nt.bookmarks"), "");
      for (const b of Object.values(d.bookmarks)) lines.push(`- **${b.convTitle}** — ${b.snippet}  \n  https://chatgpt.com/c/${b.conv}`);
      lines.push("", "## " + t("nt.notes"), "");
      for (const n of d.notes) lines.push(`### ${n.convTitle} (${CK.fmtDate(n.added, true)})`, n.quote ? "> " + n.quote.replace(/\n/g, "\n> ") : "", "", n.text, "", `https://chatgpt.com/c/${n.conv}`, "");
      if ((d.highlights || []).length) {
        lines.push("## " + t("hl.title"), "");
        for (const h of d.highlights) lines.push(`### ${h.convTitle || h.conv} (${CK.fmtDate(h.added, true)})`, "> " + (h.text || h.q), "", h.note || "", "", `https://chatgpt.com/c/${h.conv}`, "");
      }
      lines.push("## " + t("nt.chatNotes"), "");
      for (const [id, txt] of Object.entries(d.chatNotes)) lines.push(`### https://chatgpt.com/c/${id}`, "", txt, "");
      CK.download(`chatkit-notes-${new Date().toISOString().slice(0, 10)}.md`, lines.join("\n"), "text/markdown");
    };
    const views = [["bookmarks", `🔖 ${t("nt.bookmarks")} (${Object.keys(d.bookmarks).length})`], ["notes", `📝 ${t("nt.notes")} (${d.notes.length})`], ["chat", `🗒 ${t("nt.chatNotes")} (${Object.keys(d.chatNotes).length})`]];
    if (CK.highlights) views.splice(2, 0, ["hl", `🖍 ${t("hl.title")} (${(d.highlights || []).length})`]);
    if (N) views.unshift(["global", `📒 ${t("nb.title")}`]);
    box.append(el("div", { class: "pane" },
      el("div", { class: "rowb", style: "margin:0 0 10px" },
        select(views, nState.view, v => { nState.view = v; ui.rerender(); }),
        nState.view === "global" ? null : q, button("⬇ Markdown", exportMd),
        N ? button("⬇ JSON", () => N.exportJson(), { title: t("nb.exportJson") }) : null,
        N ? button("⬆ JSON", () => fileIn.click(), { title: t("nb.importJson") }) : null, fileIn),
      el("p", { class: "muted", style: "margin:0 0 10px" }, t("nt.howTo") + (N ? " " + t("nb.hintShort") : "")),
      listBox));
    draw();
  }

  // =================== Szukaj w treści ===================
  const sState = { q: "", results: null, building: false, stop: false };
  function renderSearch(box, ui) {
    const { el, button } = ui;
    const statsLine = el("p", { class: "muted" }, "…");
    CK.search.stats().then(s => { statsLine.textContent = t("se.stats", { n: s.count, date: s.last ? CK.fmtDate(s.last, true) : "—" }); });
    const q = el("input", { type: "search", placeholder: t("se.placeholder"), value: sState.q });
    const res = el("div");
    const drawResults = () => {
      res.replaceChildren();
      if (!sState.results) return;
      if (!sState.results.length) { res.append(el("div", { class: "empty" }, t("ui.noResults"))); return; }
      res.append(el("p", { class: "muted" }, t("se.found", { n: sState.results.length })));
      const hq = sState.q.split(/\s+/).filter(w => w.length > 1).join(" ");
      for (const r of sState.results) {
        const sn = el("div", { class: "body" }, CK.highlight(r.snippet, hq, "span", "hl"));
        res.append(el("div", { class: "card" },
          el("div", { class: "h" }, el("b", {}, r.title), el("span", { class: "muted" }, CK.fmtDate(r.updated)), button("↗ " + t("ui.open"), () => CK.goto(r.id))), sn));
      }
    };
    const run = async () => { sState.q = q.value; sState.results = await CK.search.query(sState.q); drawResults(); };
    q.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
    const build = async () => {
      if (sState.building) { sState.stop = true; return; }
      sState.building = true; sState.stop = false; ui.rerender();
      try {
        const src = CK.sources.chats;
        await src.loadEverything(n => ui.setMsg(t("ui.loadingN", { n })));
        const r = await CK.search.build(src.items, (d, a) => ui.setMsg(t("se.indexing", { d, a })), () => sState.stop);
        ui.setMsg(t("se.built", { n: r.indexed, skipped: r.skipped }));
      } catch (e) { ui.setMsg(t("msg.error", { e: e.message })); }
      finally { sState.building = false; ui.rerender(); }
    };
    box.append(el("div", { class: "pane" },
      el("div", { class: "rowb", style: "margin:0 0 6px" }, q, button("🔍 " + t("se.search"), run, { class: "primary" })),
      statsLine,
      el("div", { class: "rowb", style: "margin:4px 0 12px" },
        button(sState.building ? "⏹ " + t("se.stop") : "⟳ " + t("se.build"), build),
        button(t("se.clear"), async () => { if (confirm(t("se.confirmClear"))) { await CK.search.clear(); ui.rerender(); } })),
      el("p", { class: "muted", style: "margin:0 0 10px" }, t("se.howTo")),
      res));
    drawResults();
  }

  // =================== Sprzątanie (reguły) ===================
  const PRESETS = () => [
    { name: t("cl.preset1"), target: "chats", olderDays: 90, keepStarred: true, keepFoldered: true, action: "archive" },
    { name: t("cl.preset2"), target: "files", olderDays: 30, onlyAI: true, action: "delete" }
  ];

  // od 1.8: szablony reguł — gotowe reguły do zaznaczenia (słowa i nazwy folderów w języku wtyczki)
  const TEMPLATES = () => [
    { id: "gifts", icon: "🎁", sort: "Gifts" }, { id: "work", icon: "💼", sort: "Work" }, { id: "code", icon: "💻", sort: "Code" }, { id: "study", icon: "📚", sort: "Study" },
    { id: "oldChats", icon: "🗄", rule: { target: "chats", olderDays: 90, keepStarred: true, keepFoldered: true, action: "archive" } },
    { id: "oldImages", icon: "🖼", rule: { target: "files", olderDays: 30, onlyAI: true, action: "delete" } }
  ];
  async function templateFlow(ui) {
    const { el } = ui;
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    const items = TEMPLATES().map(x => ({ ...x, name: x.icon + " " + t("n18.tpl" + cap(x.id)), cb: el("input", { type: "checkbox" }) }));
    const sub = x => x.sort ? t("af.dWords", { words: t("n18.tplW" + cap(x.id)) }) + " → 📁 " + t("n18.tplF" + cap(x.id)) : describe({ ...x.rule });
    const ok = await ui.modal("📋 " + t("n18.tplTitle"), () => el("div", { class: "form" },
      el("p", { class: "muted", style: "margin:0 0 6px" }, t("n18.tplHow")),
      ...items.map(x => el("label", { class: "chk", style: "align-items:flex-start" }, x.cb, el("span", {}, el("b", {}, x.name), el("br"), el("span", { class: "muted", style: "font-size:12px" }, sub(x)))))),
      [{ label: t("ui.cancel"), result: null }, { label: t("n18.tplAdd"), cls: "primary", value: () => items.filter(x => x.cb.checked) }]);
    if (!ok || !ok.length) return;
    const rules = CK.store.data.rules;
    for (const x of ok) {
      if (x.sort) {
        const fname = t("n18.tplF" + cap(x.id));
        let f = CK.folders.flat().find(z => z.name.toLowerCase() === fname.toLowerCase());
        if (!f) f = await CK.folders.create(fname);
        rules.push({ id: CK.uid("r"), name: x.name, target: "sort", words: t("n18.tplW" + cap(x.id)), gpt: "", folder: f.id, auto: true, olderDays: 0 });
      } else rules.push({ id: CK.uid("r"), name: x.name, ...x.rule });
    }
    await CK.store.save("rules");
    ui.setMsg(t("n18.tplAdded", { n: ok.length }));
  }

  function matchesRule(r) {
    const lim = Date.now() - (+r.olderDays || 0) * 864e5;
    const old = i => { const d = CK.toDate(i.date); return d && d.getTime() < lim; };
    if (r.target === "sort") return CK.autoFolders.candidates(r, CK.sources.chats.items);
    if (r.target === "files") return CK.sources.lib.items.filter(i => old(i) && (!r.onlyAI || i.generated) && (!r.onlyOutsideProjects || !i.project));
    const { stars, chatFolder } = CK.store.data;
    return CK.sources.chats.items.filter(i => old(i) && !(r.keepStarred && stars[i.key]) && !(r.keepFoldered && chatFolder[i.key]));
  }

  async function previewRule(r, ui, run = false) {
    const tab = r.target === "files" ? "lib" : "chats";
    const src = CK.sources[tab];
    await ui.safe(async () => { await src.loadEverything(n => ui.setMsg(t("ui.loadingN", { n }))); });
    const hits = matchesRule(r);
    if (!hits.length) { ui.setMsg(t("cl.nothing", { name: r.name })); return; }
    ui.sel[tab].clear(); hits.forEach(i => ui.sel[tab].add(i.key)); ui.saveSel(tab);
    if (run && r.target === "sort") {
      await CK.folders.assign(hits.map(i => i.key), r.folder);
      ui.switchTab("chats"); ui.rerender();
      ui.setMsg(t("fold.moved", { n: hits.length, name: CK.folders.get(r.folder)?.name }));
      return;
    }
    if (run) {
      if (tab === "lib") await ui.libDelete(hits.map(i => i.key));
      else await ui.chatBulk(r.action === "archive" ? "archive" : "delete", hits.map(i => i.key), "chats");
    } else {
      ui.switchTab(tab);
      ui.setMsg(t("cl.selected", { n: hits.length, name: r.name }));
    }
  }

  async function editRule(r = {}, ui) {
    const { el, select } = ui;
    const f = {
      name: el("input", { type: "text", value: r.name || "" }),
      target: select([["chats", t("cl.tChats")], ["files", t("cl.tFiles")], ["sort", "📁 " + t("af.target")]], r.target || "chats", v => sync(v)),
      words: el("input", { type: "text", value: r.words || "", placeholder: t("af.wordsPh") }),
      gpt: el("input", { type: "text", value: r.gpt || "", placeholder: t("af.gptPh") }),
      folder: select(CK.folders.flat().map(x => [x.id, "\u00a0\u00a0".repeat(x.depth) + x.name]), r.folder || (CK.folders.flat()[0] || {}).id || "", () => {}),
      auto: el("input", { type: "checkbox", checked: r.auto ?? true }),
      err: el("p", { style: "color:#e5484d;margin:4px 0 0" }),
      olderDays: el("input", { type: "number", min: 0, value: r.olderDays ?? 90 }),
      keepStarred: el("input", { type: "checkbox", checked: r.keepStarred ?? true }),
      keepFoldered: el("input", { type: "checkbox", checked: r.keepFoldered ?? true }),
      onlyAI: el("input", { type: "checkbox", checked: r.onlyAI ?? false }),
      onlyOutsideProjects: el("input", { type: "checkbox", checked: r.onlyOutsideProjects ?? false }),
      action: select([["archive", t("cl.aArchive")], ["delete", t("cl.aDelete")]], r.action || "archive", () => {})
    };
    const chatOpts = el("div", { class: "form" },
      el("label", { class: "chk" }, f.keepStarred, t("cl.keepStarred")), el("label", { class: "chk" }, f.keepFoldered, t("cl.keepFoldered")),
      el("label", {}, t("cl.action"), f.action));
    const fileOpts = el("div", { class: "form" },
      el("label", { class: "chk" }, f.onlyAI, t("cl.onlyAI")), el("label", { class: "chk" }, f.onlyOutsideProjects, t("cl.onlyOutside")),
      el("p", { class: "muted" }, t("cl.filesDelete")));
    const sortOpts = el("div", { class: "form" },
      el("label", {}, t("af.words"), f.words), el("label", {}, t("af.gpt"), f.gpt),
      CK.folders.flat().length ? el("label", {}, t("af.folder"), f.folder) : el("p", { class: "muted" }, t("af.noFolders")),
      el("label", { class: "chk" }, f.auto, t("af.auto")), el("p", { class: "muted" }, t("af.howTo")), f.err);
    const olderRow = el("label", {}, t("cl.older"), f.olderDays);
    function sync(v) { chatOpts.style.display = v === "chats" ? "" : "none"; fileOpts.style.display = v === "files" ? "" : "none"; sortOpts.style.display = v === "sort" ? "" : "none"; olderRow.style.display = v === "sort" ? "none" : ""; }
    sync(r.target || "chats");
    const sortValue = () => {
      if (!CK.folders.get(f.folder.value)) { f.err.textContent = t("af.noFolders"); return false; }
      if (!CK.autoFolders.wordsOf({ words: f.words.value }).length && !CK.autoFolders.gizmoOf(f.gpt.value)) { f.err.textContent = t("af.need"); return false; }
      return { name: f.name.value.trim() || t("af.target"), target: "sort", words: f.words.value.trim(), gpt: f.gpt.value.trim(), folder: f.folder.value, auto: f.auto.checked, olderDays: 0 };
    };
    const res = await ui.modal(r.id ? t("cl.edit") : t("cl.new"), () => el("div", { class: "form" },
      el("label", {}, t("cl.name"), f.name), el("label", {}, t("cl.target"), f.target),
      olderRow, chatOpts, fileOpts, sortOpts),
      [{ label: t("ui.cancel"), result: null }, { label: t("ui.save"), cls: "primary", value: () => f.target.value === "sort" ? sortValue() : ({
        name: f.name.value.trim() || t("cl.unnamed"), target: f.target.value, olderDays: +f.olderDays.value || 0,
        keepStarred: f.keepStarred.checked, keepFoldered: f.keepFoldered.checked, onlyAI: f.onlyAI.checked,
        onlyOutsideProjects: f.onlyOutsideProjects.checked, action: f.target.value === "files" ? "delete" : f.action.value }) }]);
    if (!res) return;
    const rules = CK.store.data.rules;
    if (r.id) Object.assign(rules.find(x => x.id === r.id), res); else rules.push({ id: CK.uid("r"), ...res });
    await CK.store.save("rules");
  }

  const describe = r => r.target === "sort"
    ? [CK.autoFolders.wordsOf(r).length ? t("af.dWords", { words: r.words }) : "", CK.autoFolders.gizmoOf(r.gpt) ? t("af.dGpt", { gpt: CK.autoFolders.gizmoOf(r.gpt) }) : ""].filter(Boolean).join(" + ")
      + " → 📁 " + (CK.folders.get(r.folder)?.name || "?") + (r.auto ? " · " + t("af.dAuto") : "")
    : r.target === "files"
    ? t("cl.descFiles", { d: r.olderDays }) + (r.onlyAI ? ", " + t("cl.onlyAI").toLowerCase() : "") + (r.onlyOutsideProjects ? ", " + t("cl.onlyOutside").toLowerCase() : "") + " → " + t("cl.aDelete").toLowerCase()
    : t("cl.descChats", { d: r.olderDays }) + (r.keepStarred ? ", " + t("cl.keepStarred").toLowerCase() : "") + (r.keepFoldered ? ", " + t("cl.keepFoldered").toLowerCase() : "") + " → " + (r.action === "archive" ? t("cl.aArchive") : t("cl.aDelete")).toLowerCase();

  function renderClean(box, ui) {
    const { el, button } = ui;
    const rules = CK.store.data.rules;
    const listBox = el("div");
    for (const r of rules) listBox.append(el("div", { class: "card" },
      el("div", { class: "h" }, el("b", {}, r.name),
        button("👁 " + t("cl.preview"), () => previewRule(r, ui)),
        button("▶ " + t("cl.run"), () => previewRule(r, ui, true), { class: "danger" }),
        el("span", { class: "ic", title: t("pr.edit"), onclick: () => editRule(r, ui) }, "✎"),
        el("span", { class: "ic", title: t("ui.delete"), onclick: async () => { CK.store.data.rules = rules.filter(x => x.id !== r.id); await CK.store.save("rules"); } }, "✕")),
      el("div", { class: "body" }, describe(r))));
    if (!rules.length) listBox.append(el("div", { class: "empty" }, t("cl.empty")));
    box.append(el("div", { class: "pane" },
      el("p", { class: "muted", style: "margin:0 0 10px" }, t("cl.howTo")),
      el("div", { class: "rowb", style: "margin:0 0 12px" },
        button("＋ " + t("cl.new"), () => editRule({}, ui), { class: "primary" }),
        button("📋 " + t("n18.tplBtn"), () => templateFlow(ui))),
      listBox, renderShares(ui)));
  }

  // ---------- udostępnione linki (prywatność) ----------
  const sh = { items: null, sel: new Set(), loading: false };
  function renderShares(ui) {
    const { el, button } = ui;
    const card = el("div", { class: "card", style: "margin-top:16px" });
    const draw = () => {
      const prevScroll = card.querySelector(".shlist")?.scrollTop || 0;
      card.replaceChildren(el("div", { class: "h" }, el("b", {}, "🔗 " + t("sh.title")),
        button(sh.items ? "⟳ " + t("sh.reload") : t("sh.load"), load, { class: sh.items ? "" : "primary", disabled: sh.loading })));
      card.append(el("p", { class: "muted", style: "margin:6px 0" }, t("sh.howTo")));
      if (!sh.items) return;
      if (!sh.items.length) { card.append(el("div", { class: "empty" }, t("sh.none"))); return; }
      const all = sh.items.every(x => sh.sel.has(x.id));
      card.append(el("div", { class: "rowb", style: "margin:4px 0 6px;gap:6px" },
        button(all ? t("ui.deselect") : t("sh.selectAll"), () => { if (all) sh.sel.clear(); else sh.items.forEach(x => sh.sel.add(x.id)); draw(); }),
        el("span", { class: "muted" }, t("sh.count", { n: sh.items.length, sel: sh.sel.size })), el("span", { class: "sp" }),
        CK.shares.remove ? button("🗑 " + t("sh.delete"), removeSel, { class: "danger", disabled: !sh.sel.size || sh.loading }) : null));
      const list = el("div", { class: "shlist", style: "max-height:40vh;overflow:auto" });
      for (const x of sh.items) {
        // jak w liście czatów: klik w wiersz zaznacza (pole wyboru w .item nie łapie kliknięć)
        const cb = el("input", { type: "checkbox", checked: sh.sel.has(x.id), tabIndex: -1 });
        const toggle = e => { if (e.target.closest("a, .ic")) return; sh.sel.has(x.id) ? sh.sel.delete(x.id) : sh.sel.add(x.id); draw(); };
        list.append(el("div", { class: "item" + (sh.sel.has(x.id) ? " sel" : ""), style: "cursor:pointer", onclick: toggle }, cb,
          el("span", { class: "t", title: x.url }, x.title, el("span", { class: "badge", style: "margin-left:6px" }, x.kind === "doc" ? t("sh.typeDoc") : t("sh.typeChat"))),
          el("span", { class: "d" }, CK.fmtDate(x.created, true)),
          el("span", { class: "ic", title: t("sh.copy"), onclick: () => ui.copy(x.url, t("msg.linkCopied")) }, "📋"),
          el("a", { class: "ic", href: x.url, target: "_blank", rel: "noopener", title: t("sh.open") }, "↗")));
      }
      card.append(list);
      list.scrollTop = prevScroll;
    };
    async function load() {
      sh.loading = true; draw();
      try { sh.items = await CK.shares.all(n => ui.setMsg(t("ui.loadingN", { n }))); sh.sel = new Set([...sh.sel].filter(id => sh.items.some(x => x.id === id))); ui.setMsg(""); }
      catch (e) { ui.setMsg(t("msg.error", { e: e.message })); }
      sh.loading = false; draw();
    }
    async function removeSel() {
      const pick = sh.items.filter(x => sh.sel.has(x.id)), ids = pick.map(x => x.id);
      if (!ids.length || !confirm(t("sh.confirm", { n: ids.length }))) return;
      let ok = 0, fail = 0;
      sh.loading = true;
      await ui.safe(async () => {
        for (const { id, kind } of pick) {
          if (await CK.shares.remove(id, kind)) { ok++; sh.sel.delete(id); sh.items = sh.items.filter(x => x.id !== id); } else fail++;
          ui.progress(ok + fail, ids.length, t("sh.deleting"));
          await CK.sleep(400);
        }
      });
      sh.loading = false; draw();
      ui.setMsg(t("sh.done", { ok, fail: fail ? t("msg.failPart", { n: fail }) : "" }));
    }
    draw();
    return card;
  }

  // =================== Statystyki ===================
  function renderStats(box, ui) {
    const { el, button } = ui;
    const d = CK.store.data, chats = CK.sources.chats, arch = CK.sources.archive, lib = CK.sources.lib;
    const kpi = (v, label) => el("div", { class: "kpi" }, el("b", {}, v), el("span", {}, label));
    const libSize = lib.items.reduce((s, i) => s + (i.size || 0), 0);
    const aiSize = lib.items.filter(i => i.generated).reduce((s, i) => s + (i.size || 0), 0);
    const pane = el("div", { class: "pane" },
      el("div", { class: "rowb", style: "margin:0 0 12px" },
        button("⟳ " + t("st.countAll"), async () => {
          await ui.safe(async () => {
            await chats.loadEverything(n => ui.setMsg(t("ui.loadingN", { n })));
            await arch.loadEverything();
            await lib.loadEverything(n => ui.setMsg(t("ui.loadingN", { n })));
          });
          ui.setMsg(t("st.counted"));
        }, { class: "primary" }),
        el("span", { class: "muted" }, chats.done && lib.done ? t("st.complete") : t("st.partial"))),
      el("div", { class: "kpis" },
        kpi(chats.total ?? chats.items.length, t("st.chats")),
        kpi(arch.done ? arch.items.length : (arch.total ?? "…"), t("st.archived")),
        kpi(Object.keys(d.stars).length, t("st.starred")),
        kpi(d.folders.length, t("st.folders")),
        kpi(lib.items.length + (lib.done ? "" : "+"), t("st.files")),
        kpi(CK.fmtSize(libSize) || "0 B", t("st.libSize")),
        kpi(CK.fmtSize(aiSize) || "0 B", t("st.aiSize")),
        kpi((d.prompts || []).length, t("st.prompts")),
        kpi(Object.keys(d.bookmarks).length + " / " + d.notes.length, t("st.marksNotes"))));

    // czaty wg miesięcy (ostatnie 12)
    const months = new Map();
    const now = new Date();
    for (let i = 11; i >= 0; i--) { const m = new Date(now.getFullYear(), now.getMonth() - i, 1); months.set(m.getFullYear() + "-" + String(m.getMonth() + 1).padStart(2, "0"), 0); }
    for (const c of chats.items) { const dt = CK.toDate(c.created || c.date); if (!dt) continue; const k = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0"); if (months.has(k)) months.set(k, months.get(k) + 1); }
    const max = Math.max(1, ...months.values());
    pane.append(el("h3", {}, t("st.perMonth")));
    for (const [k, v] of months) pane.append(el("div", { class: "barrow" }, el("span", { class: "muted" }, k), el("div", {}, el("div", { class: "bar", style: `width:${(v / max) * 100}%` })), el("span", {}, v)));

    if (lib.items.length) {
      pane.append(el("h3", {}, t("st.biggest")));
      const top = [...lib.items].sort((a, b) => b.size - a.size).slice(0, 10);
      const tmax = Math.max(1, top[0]?.size || 1);
      for (const f of top) pane.append(el("div", { class: "barrow", style: "grid-template-columns: 1fr 120px 64px" },
        el("span", { style: "overflow:hidden;white-space:nowrap;text-overflow:ellipsis" }, f.title), el("div", {}, el("div", { class: "bar", style: `width:${(f.size / tmax) * 100}%` })), el("span", {}, CK.fmtSize(f.size))));
    }
    if (d.folders.length) {
      pane.append(el("h3", {}, t("st.byFolder")));
      const rows = CK.folders.flat().map(f => [f, CK.folders.chatsIn(f.id).length]).sort((a, b) => b[1] - a[1]).slice(0, 10);
      const fmax = Math.max(1, ...rows.map(r => r[1]));
      for (const [f, n] of rows) pane.append(el("div", { class: "barrow", style: "grid-template-columns: 1fr 120px 40px" },
        el("span", {}, "  ".repeat(f.depth) + f.name), el("div", {}, el("div", { class: "bar", style: `width:${(n / fmax) * 100}%;background:${f.color}` })), el("span", {}, n)));
    }
    box.append(pane);
  }

  CK.ready.then(() => {
    CK.ui.registerTab({ id: "notes", label: () => t("tab.notes"), render: renderNotes });
    CK.ui.registerTab({ id: "search", label: () => t("tab.search"), render: renderSearch });
    CK.ui.registerTab({ id: "clean", label: () => t("tab.clean"), render: renderClean });
    CK.ui.registerTab({ id: "stats", label: () => t("tab.stats"), render: renderStats });

    // Po przejściu z zakładki/notatki: przewiń do wiadomości.
    const tryGoto = async () => {
      let g = null; try { g = JSON.parse(localStorage.getItem("ckp.goto") || "null"); } catch {}
      if (!g || Date.now() - g.at > 60000 || g.conv !== CK.dom.convId() || !g.msg) return;
      localStorage.removeItem("ckp.goto");
      for (let i = 0; i < 20 && !CK.dom.messages().length; i++) await CK.sleep(500);
      let order = null;
      try { const conv = CK.lastConv?.id === g.conv ? CK.lastConv.conv : await CK.getConversation(g.conv); order = new Map(CK.linearize(conv).map((m, i) => [m.id, i])); } catch {}
      CK.dom.scrollToMessage(g.msg, order);
    };
    setTimeout(tryGoto, 1500);
  });
})();
