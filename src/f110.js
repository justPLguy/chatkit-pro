// ChatKit Pro 1.10.0 — kalendarz czatów (zakładka 📅).
// Klikasz dzień i widzisz: czaty ZACZĘTE tego dnia (create_time z listy) oraz czaty, w których tego dnia PISAŁEŚ.
// Dni pisania pochodzą z trzech źródeł (wszystko lokalnie, bez nowych zapytań do API):
//  1) indeks pełnotekstowy (search.js zapisuje dni przy indeksowaniu),
//  2) rozmowa otwarta w ChatGPT (to, co i tak pobiera minimapa/znaczniki czasu: CK.convBus),
//  3) koniec każdej Twojej odpowiedzi w otwartym czacie (CK.onAnswerDone) — dzisiejszy dzień.
// Czaty bez żadnego z tych źródeł mają tylko „ostatnio aktywny” (update_time z listy) — oznaczone „~”.
// Dane per konto: chrome.storage.local „a.<skrót konta>.calDays” = { id: { d: {dzień: liczba}, f: 1 = pełna historia } }.
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const pad = n => String(n).padStart(2, "0");
  const dayKey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const keyOf = x => { const d = CK.toDate(x); return d ? dayKey(d) : null; };
  const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const daysOf = msgs => (CK.search && CK.search.daysOf ? CK.search.daysOf(msgs) : {});
  const cap = x => x ? x.charAt(0).toLocaleUpperCase() + x.slice(1) : x;
  // id ostatniej Twojej wiadomości widocznej na stronie (żeby nie liczyć tej samej wiadomości dwa razy)
  const lastUserDom = () => { const a = document.querySelectorAll('[data-message-author-role="user"][data-message-id]'); return a.length ? a[a.length - 1].getAttribute("data-message-id") : null; };

  // =================== dni zapisywane na bieżąco (per konto) ===================
  const live = { acct: null, data: {}, timer: 0 };
  const lkey = a => "a." + a + ".calDays";
  async function loadLive() {
    const a = CK.store.acct;
    if (!a) return {};
    if (live.acct !== a) { const k = lkey(a); const r = await chrome.storage.local.get(k); live.data = r[k] || {}; live.acct = a; }
    return live.data;
  }
  function saveLive() {
    if (!live.acct) return;
    const k = lkey(live.acct), d = live.data;
    clearTimeout(live.timer);
    live.timer = setTimeout(() => { chrome.storage.local.set({ [k]: d }).catch(() => {}); }, 600);
    changed();
  }
  // poprawka 14.12 (3): otwarty kalendarz odświeża się sam, gdy dopiszą się dni (piszesz w czacie)
  const subs = new Set(); let chT = 0;
  function changed() { clearTimeout(chT); chT = setTimeout(() => subs.forEach(f => { try { f(); } catch (e) { /* widok zamknięty */ } }), 400); }
  // pełna historia dni z otwartej rozmowy
  async function fromConv(id, conv) {
    if (!id || !conv || !CK.store.acctOk || !CK.on()) return;
    const msgs = CK.linearize(conv);
    const d = daysOf(msgs);
    const us = msgs.filter(m => m.role === "user"), lu = us.length ? us[us.length - 1].id : null;
    const L = await loadLive();
    const old = L[id];
    if (old && old.f && old.lu === lu && JSON.stringify(old.d) === JSON.stringify(d)) return;
    // dzisiejsze dopisane na bieżąco mogą być nowsze niż pobrana rozmowa — zostaw większą liczbę
    if (old && old.d) for (const [k, v] of Object.entries(old.d)) if (!(d[k] >= v)) d[k] = v;
    L[id] = { d, f: 1, lu };
    saveLive();
  }
  // koniec odpowiedzi w otwartym czacie = dziś pisałeś w tym czacie
  async function onDone() {
    const id = CK.dom.convId();
    if (!id || !CK.store.acctOk || !CK.on()) return;
    const L = await loadLive();
    const r = L[id] || (L[id] = { d: {} });
    // ta wiadomość jest już policzona (rozmowa pobrana po wysłaniu albo drugi sygnał końca odpowiedzi) → nic nie dodawaj
    const dl = lastUserDom();
    if (dl && dl === r.lu) return;
    const k = dayKey(new Date());
    r.d[k] = (r.d[k] || 0) + 1;
    if (dl) r.lu = dl;
    saveLive();
  }
  CK.ready.then(() => {
    if (CK.convBus) CK.convBus.add(conv => { const id = CK.lastConv && CK.lastConv.id; fromConv(id, conv).catch(() => {}); });
    if (CK.onAnswerDone) CK.onAnswerDone(() => { onDone().catch(() => {}); });
  });

  // =================== model kalendarza ===================
  // items: lista czatów [{key, title, date (update_time), created}]
  async function model(items) {
    const idx = CK.search ? await CK.search.days().catch(() => new Map()) : new Map();
    const L = await loadLive();
    const started = new Map(), wrote = new Map();
    const push = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(v); };
    let full = 0;
    for (const c of items) {
      const sk = keyOf(c.created);
      if (sk) push(started, sk, c);
      const I = idx.get(c.key), Lv = L[c.key];
      const days = {};
      for (const src of [I, Lv && Lv.d]) if (src) for (const [k, v] of Object.entries(src)) days[k] = Math.max(days[k] || 0, v);
      const hasFull = !!I || !!(Lv && Lv.f);
      if (hasFull) full++;
      else { const k = keyOf(c.date); if (k && !(k in days)) days[k] = 0; } // 0 = tylko „ostatnio aktywny”
      for (const [k, n] of Object.entries(days)) push(wrote, k, { c, n, approx: n === 0 });
    }
    return { started, wrote, full, total: items.length };
  }
  CK.calendar = { model, dayKey, fromConv, onDone, loadLive, live, subs };

  // =================== widok ===================
  const CSS = `
    .cal-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 0 0 10px; }
    .cal-top .ttl { font-weight: 600; font-size: 14px; min-width: 150px; text-align: center; color: var(--ck-strong, #fff); }
    .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
    .cal-wd { font-size: 11px; color: var(--ck-mut2, #999); text-align: center; padding: 2px 0; text-transform: capitalize; }
    .cal-d { min-height: 52px; border: 1px solid var(--ck-line, #333); border-radius: 7px; padding: 4px 5px; cursor: pointer; display: flex; flex-direction: column; gap: 2px; background: var(--ck-bg2, #242424); }
    .cal-d.out { opacity: .35; }
    .cal-d.today { outline: 2px solid var(--ck-acc, #ef4444); outline-offset: -2px; }
    .cal-d.sel { border-color: var(--ck-acc, #ef4444); box-shadow: 0 0 0 1px var(--ck-acc, #ef4444) inset; }
    .cal-d b { font-size: 12px; color: var(--ck-strong, #fff); }
    .cal-d span { font-size: 10.5px; color: var(--ck-mut2, #aaa); white-space: nowrap; }
    .cal-d.l1 { background: rgba(239,68,68,.12); } .cal-d.l2 { background: rgba(239,68,68,.24); }
    .cal-d.l3 { background: rgba(239,68,68,.38); } .cal-d.l4 { background: rgba(239,68,68,.55); }
    .cal-year { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, auto); grid-auto-columns: minmax(0, 1fr); gap: 2px; padding: 2px 0 6px; margin: 0 0 10px; }
    .cal-year i { aspect-ratio: 1; max-height: 11px; border-radius: 2px; background: var(--ck-line, #333); cursor: pointer; }
    .cal-year i.l1 { background: rgba(239,68,68,.3); } .cal-year i.l2 { background: rgba(239,68,68,.5); }
    .cal-year i.l3 { background: rgba(239,68,68,.72); } .cal-year i.l4 { background: #ef4444; }
    .cal-year i.sel { outline: 1px solid var(--ck-strong, #fff); }
    .cal-row { display: flex; align-items: center; gap: 6px; padding: 5px 2px; border-bottom: 1px solid var(--ck-line, #333); font-size: 12.5px; }
    .cal-row .n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
    .cal-row .n:hover { text-decoration: underline; }
    .cal-row select { max-width: 130px; font-size: 11.5px; }
    .cal-row .m { font-size: 11px; color: var(--ck-mut2, #999); white-space: nowrap; }
    .cal-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
  `;
  const level = (n, max) => !n ? 0 : n >= max * 0.75 ? 4 : n >= max * 0.45 ? 3 : n >= max * 0.2 ? 2 : 1;
  function weekStart() { // 0 = niedziela, 1 = poniedziałek (wg języka wtyczki)
    try {
      const l = new Intl.Locale(CK.locale || "en-GB");
      const wi = (typeof l.getWeekInfo === "function" ? l.getWeekInfo() : l.weekInfo);
      if (wi && wi.firstDay) return wi.firstDay % 7;
    } catch (e) { /* starsze przeglądarki */ }
    return /^en-US|^ja|^ko|^zh-TW|^pt-BR|^hi|^th/.test(CK.locale || "") ? 0 : 1;
  }

  const now0 = new Date();
  const st = { y: now0.getFullYear(), m: now0.getMonth(), sel: dayKey(now0), building: false, stop: false };

  function render(box, ui) {
    const { el, button } = ui;
    const loc = CK.locale || "en-GB";
    const chats = CK.sources.chats;
    const body = el("div", {}, el("p", { class: "muted" }, "…"));
    box.append(el("style", {}, CSS), el("div", { class: "pane" }, body));
    let M = null;

    const draw = () => {
      const today = dayKey(new Date());
      const count = k => ({ s: (M.started.get(k) || []).length, w: (M.wrote.get(k) || []).filter(x => !x.approx).length, a: (M.wrote.get(k) || []).filter(x => x.approx).length });
      const heat = k => { const c = count(k); return c.s + c.w + c.a; };
      body.replaceChildren();

      // --- nagłówek
      const first = new Date(st.y, st.m, 1);
      const go = dm => { const d = new Date(st.y, st.m + dm, 1); st.y = d.getFullYear(); st.m = d.getMonth(); draw(); };
      body.append(el("div", { class: "cal-top" },
        button("‹", () => go(-1), { title: t("n110.prev") }),
        el("span", { class: "ttl" }, cap(first.toLocaleDateString(loc, { month: "long", year: "numeric" }))),
        button("›", () => go(1), { title: t("n110.next") }),
        button(t("n110.today"), () => { const d = new Date(); st.y = d.getFullYear(); st.m = d.getMonth(); st.sel = dayKey(d); draw(); }),
        el("span", { class: "muted", style: "margin-left:auto;font-size:11.5px" }, "▶ " + t("n110.started") + " · ✎ " + t("n110.wrote"))));

      // --- pasek roku (ostatnie 53 tygodnie), jak na GitHubie
      const ws = weekStart();
      const end = new Date(); end.setHours(0, 0, 0, 0);
      const start = new Date(end); start.setDate(start.getDate() - 52 * 7 - ((end.getDay() - ws + 7) % 7));
      const yearKeys = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) yearKeys.push(dayKey(d));
      const ymax = Math.max(1, ...yearKeys.map(heat));
      const strip = el("div", { class: "cal-year", title: t("n110.yearTip") });
      for (const k of yearKeys) {
        const n = heat(k);
        strip.append(el("i", { class: "l" + level(n, ymax) + (k === st.sel ? " sel" : ""), title: parseKey(k).toLocaleDateString(loc) + " — " + n,
          onclick: () => { const d = parseKey(k); st.y = d.getFullYear(); st.m = d.getMonth(); st.sel = k; draw(); } }));
      }
      body.append(strip);

      // --- siatka miesiąca
      const grid = el("div", { class: "cal-grid" });
      for (let i = 0; i < 7; i++) { const d = new Date(2024, 0, 7 + ((ws + i) % 7)); grid.append(el("div", { class: "cal-wd" }, d.toLocaleDateString(loc, { weekday: "short" }))); }
      const lead = (first.getDay() - ws + 7) % 7;
      const cells = Math.ceil((lead + new Date(st.y, st.m + 1, 0).getDate()) / 7) * 7;
      const keys = []; for (let i = 0; i < cells; i++) keys.push(dayKey(new Date(st.y, st.m, 1 - lead + i)));
      const mmax = Math.max(1, ...keys.map(heat));
      for (const k of keys) {
        const d = parseKey(k), c = count(k);
        const cls = "cal-d l" + level(heat(k), mmax) + (d.getMonth() !== st.m ? " out" : "") + (k === today ? " today" : "") + (k === st.sel ? " sel" : "");
        grid.append(el("div", { class: cls, onclick: () => { st.sel = k; if (d.getMonth() !== st.m) { st.y = d.getFullYear(); st.m = d.getMonth(); } draw(); } },
          el("b", {}, d.getDate()),
          c.s ? el("span", {}, "▶ " + c.s) : null,
          c.w || c.a ? el("span", {}, "✎ " + c.w + (c.a ? " ~" + c.a : "")) : null));
      }
      body.append(grid);

      // --- stan danych
      const missing = M.total - M.full;
      body.append(el("p", { class: "muted", style: "margin:10px 0 4px;font-size:12px" },
        t("n110.status", { full: M.full, all: M.total }) + (missing ? " " + t("n110.approxHint") : "")));
      const tools = el("div", { class: "rowb", style: "margin:0 0 10px" });
      if (!chats.done) tools.append(button("⟳ " + t("n110.loadAll"), async () => {
        await ui.safe(async () => { await chats.loadEverything(n => ui.setMsg(t("ui.loadingN", { n }))); });
        ui.setMsg(""); await refresh();
      }));
      if (missing && CK.search) tools.append(button(st.building ? "⏹ " + t("se.stop") : "⟳ " + t("n110.index"), async () => {
        if (st.building) { st.stop = true; return; }
        st.building = true; st.stop = false; draw();
        try {
          await chats.loadEverything(n => ui.setMsg(t("ui.loadingN", { n })));
          const r = await CK.search.build(chats.items, (d, a) => ui.setMsg(t("se.indexing", { d, a })), () => st.stop);
          ui.setMsg(t("se.built", { n: r.indexed, skipped: r.skipped }));
        } catch (e) { ui.setMsg(t("msg.error", { e: e.message })); }
        finally { st.building = false; await refresh(); }
      }, { title: t("n110.indexTip") }));
      if (tools.childNodes.length) body.append(tools);

      // --- wybrany dzień
      if (st.sel) body.append(dayView(st.sel));
    };

    function dayView(k) {
      const box = el("div", {});
      const s = [...(M.started.get(k) || [])].sort((a, b) => (CK.toDate(a.created)?.getTime() || 0) - (CK.toDate(b.created)?.getTime() || 0));
      const w = [...(M.wrote.get(k) || [])].sort((a, b) => (b.approx ? 0 : 1) - (a.approx ? 0 : 1) || b.n - a.n);
      box.append(el("h3", {}, cap(parseKey(k).toLocaleDateString(loc, { weekday: "long", year: "numeric", month: "long", day: "numeric" }))));
      if (!s.length && !w.length) { box.append(el("div", { class: "empty" }, t("n110.empty"))); return box; }
      box.append(section("▶ " + t("n110.startedDay", { n: s.length }), s.map(c => row(c, CK.toDate(c.created)?.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" }) || ""))));
      box.append(section("✎ " + t("n110.wroteDay", { n: w.length }), w.map(x => row(x.c, x.approx ? "~ " + t("n110.lastActive") : t("n110.msgs", { n: x.n }), x.approx))));
      return box;
    }
    function section(title, rows) {
      const keys = rows.map(r => r.dataset.key);
      const head = el("div", { class: "rowb", style: "margin:12px 0 4px;align-items:center" }, el("b", { style: "flex:1" }, title),
        keys.length ? button("☑ " + t("n110.selectAll"), () => {
          keys.forEach(x => ui.sel.chats.add(x)); ui.saveSel("chats"); ui.switchTab("chats");
          ui.setMsg(t("n110.selected", { n: keys.length }));
        }, { title: t("n110.selectTip") }) : null);
      const list = el("div", {}, rows.slice(0, 300));
      if (rows.length > 300) list.append(el("p", { class: "muted" }, t("n110.more", { n: rows.length - 300 })));
      return el("div", {}, head, list);
    }
    function row(c, meta, approx) {
      const fid = CK.store.data.chatFolder[c.key], f = fid && CK.folders.get(fid);
      const opts = [["", "📁 " + t("n110.toFolder")], ...CK.folders.flat().map(x => [x.id, " ".repeat(x.depth * 2) + x.name])];
      const sel = ui.select(opts, fid || "", async v => {
        if (!v) return;
        await CK.folders.assign([c.key], v);
        ui.setMsg(t("fold.moved", { n: 1, name: CK.folders.get(v)?.name }));
        draw();
      }, { title: t("n110.toFolder") });
      const r = el("div", { class: "cal-row" + (approx ? " muted" : "") },
        el("span", { class: "cal-dot", style: "background:" + (f ? f.color : "transparent") }),
        el("span", { class: "n", title: c.title, onclick: e => CK.openChat(c.key, e) }, c.title),
        el("span", { class: "m" }, meta),
        sel,
        button("↗", e => CK.openChat(c.key, e), { title: t("ui.open") }));
      r.dataset.key = c.key;
      return r;
    }

    async function refresh() {
      M = await model(chats.items.length ? chats.items : []);
      // zachowaj przewinięcie panelu przy przerysowaniu
      let sc = box.parentElement; while (sc && !(sc.scrollTop > 0)) sc = sc.parentElement;
      const top = sc ? sc.scrollTop : 0;
      draw();
      if (sc) sc.scrollTop = top;
    }
    // dociągnij górę listy (nowy czat / nowa data) — najwyżej raz na 5 s
    let lastTop = 0;
    async function pullTop() {
      if (Date.now() - lastTop < 5000) return false;
      lastTop = Date.now();
      try { const n0 = chats.items.length, before = JSON.stringify(chats.items.slice(0, 30).map(c => [c.key, c.date])); await chats.refreshTop(true);
        return chats.items.length !== n0 || JSON.stringify(chats.items.slice(0, 30).map(c => [c.key, c.date])) !== before; } catch (e) { return false; }
    }
    const onChange = async () => {
      if (!box.isConnected) { subs.delete(onChange); return; }
      const id = CK.dom.convId();
      if (id && !chats.items.some(c => c.key === id)) await pullTop(); // nowy czat, którego nie ma jeszcze na liście
      else pullTop(); // w tle — zaktualizuje „ostatnio aktywny”
      if (box.isConnected) await refresh();
    };
    subs.add(onChange);
    (async () => {
      try { await ui.ensureChats(); } catch (e) { /* brak sesji — pokażemy to, co jest */ }
      await refresh();
      // poprawka 14.12: czaty utworzone/pisane dziś mogą jeszcze nie być na zapamiętanej liście → dociągnij górę listy i odśwież
      if (await pullTop()) await refresh();
    })();
  }

  CK.ready.then(() => {
    CK.ui.registerTab({ id: "calendar", label: () => "📅 " + t("n110.tab"), render });
  });
})();
