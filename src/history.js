// ChatKit Pro — historia promptów (od 1.6.0).
// Każda wiadomość, którą wysyłasz w ChatGPT (Enter, przycisk „Wyślij”, kolejka, łańcuch), trafia do lokalnej historii
// (chrome.storage.local, tylko na tym komputerze; maks. 500 różnych tekstów — powtórzony tekst wskakuje na górę z licznikiem ×N).
// Bez zapytań do API: zapisujemy tekst z pola wiadomości w chwili wysłania. Wyłączysz to w ⚙ Ustawieniach.
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const MAX = 500, MAXLEN = 20000;
  const enabled = () => CK.on() && CK.store.data.settings.promptHistory !== false;

  const H = CK.history = {
    list: () => CK.store.data.history || (CK.store.data.history = []),
    async add(text, conv = null) {
      text = String(text || "").trim();
      if (!text || !enabled()) return null;
      if (text.length > MAXLEN) text = text.slice(0, MAXLEN);
      const arr = H.list(), now = Date.now();
      const i = arr.findIndex(x => x.text === text);
      if (i === 0 && now - arr[0].at < 5000) return arr[0]; // ten sam Enter/klik złapany dwa razy
      let it;
      if (i >= 0) { it = arr.splice(i, 1)[0]; it.n = (it.n || 1) + 1; it.at = now; if (conv) it.conv = conv; }
      else it = { id: CK.uid("h"), text, conv: conv || null, at: now, n: 1 };
      arr.unshift(it);
      if (arr.length > MAX) arr.length = MAX;
      await CK.store.save("history");
      // nowy czat: adres /c/<id> pojawia się dopiero po wysłaniu
      if (!it.conv) setTimeout(async () => {
        const c = CK.dom.convId(), x = H.list().find(y => y.id === it.id);
        if (c && x && !x.conv) { x.conv = c; await CK.store.save("history"); }
      }, 5000);
      return it;
    },
    async remove(id) { CK.store.data.history = H.list().filter(x => x.id !== id); await CK.store.save("history"); },
    async clear() { CK.store.data.history = []; await CK.store.save("history"); },

    // widok w zakładce „Prompty” (przełącznik Biblioteka | Historia)
    view(ui) {
      const { el, button } = ui;
      const titles = new Map();
      for (const i of (CK.ui && CK.ui.chatItems && CK.ui.chatItems()) || []) titles.set(i.key, i.title);
      document.querySelectorAll('nav a[href*="/c/"]').forEach(a => {
        const m = a.getAttribute("href").match(/\/c\/([0-9a-f-]{36})/i);
        if (m && !titles.has(m[1]) && a.textContent.trim()) titles.set(m[1], a.textContent.trim());
      });
      const q = el("input", { type: "search", placeholder: t("hi.search"), value: hs.q });
      const listBox = el("div");
      const card = h => el("div", { class: "card pr" },
        el("div", { class: "h" },
          el("span", { class: "muted", style: "white-space:nowrap" }, CK.fmtDate(h.at, true)),
          h.n > 1 ? el("span", { class: "badge", title: t("hi.timesTip") }, "×" + h.n) : null,
          h.conv ? el("a", { href: "#", class: "muted", title: t("ui.open"), style: "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:240px",
            onclick: e => { e.preventDefault(); CK.goto ? CK.goto(h.conv) : CK.openChat(h.conv, e); } }, "💬 " + (titles.get(h.conv) || t("hi.chat"))) : null,
          el("span", { style: "flex:1" }),
          button("▶ " + t("pr.insert"), async () => { if (!CK.dom.insertIntoComposer(h.text)) await ui.copy(h.text, t("pr.copiedNoComposer")); }, { class: "primary" }),
          CK.queue ? el("span", { class: "ic", title: t("hi.toQueue"), onclick: () => CK.queue.add(h.text) }, "⏳") : null,
          el("span", { class: "ic", title: t("ui.copy"), onclick: () => ui.copy(h.text) }, "⧉"),
          CK.prompts ? el("span", { class: "ic", title: t("hi.saveAsPrompt"), onclick: () => CK.prompts.addFromText(h.text) }, "💾") : null,
          el("span", { class: "ic", title: t("ui.delete"), onclick: () => H.remove(h.id) }, "✕")),
        el("div", { class: "body" }, h.text.length > 600 ? h.text.slice(0, 600) + "…" : h.text));
      const draw = () => {
        const s = hs.q.trim().toLowerCase(), cur = CK.dom.convId();
        const all = H.list();
        const arr = all.filter(h => (!hs.here || (cur && h.conv === cur)) && (!s || h.text.toLowerCase().includes(s)));
        listBox.replaceChildren(...arr.slice(0, hs.limit).map(card));
        if (arr.length > hs.limit) listBox.append(button(t("ui.loadMore"), () => { hs.limit += 100; draw(); }));
        if (!arr.length) listBox.append(el("div", { class: "empty" }, all.length ? t("ui.noResults") : enabled() ? t("hi.empty") : t("hi.off")));
      };
      q.addEventListener("input", e => { hs.q = e.target.value; hs.limit = 100; draw(); });
      draw();
      return el("div", {},
        el("div", { class: "rowb", style: "margin:0 0 10px" }, q,
          el("label", { class: "chk", style: "white-space:nowrap" }, el("input", { type: "checkbox", checked: hs.here, onchange: e => { hs.here = e.target.checked; draw(); } }), t("hi.thisChat")),
          button("🗑 " + t("hi.clear"), async () => { const n = H.list().length; if (n && confirm(t("hi.confirmClear", { n }))) await H.clear(); })),
        el("p", { class: "muted", style: "margin:0 0 10px" }, enabled() ? t("hi.howTo") : t("hi.off")),
        listBox);
    }
  };
  const hs = { q: "", here: false, limit: 100 };

  // ---------- łapanie wysłanych wiadomości ----------
  // Kolejka (queue.js) przechwytuje swój Enter wcześniej (stopImmediatePropagation), więc tekst dopisany do kolejki
  // NIE trafia tu od razu — trafi, kiedy kolejka naprawdę go wyśle (kliknięcie „Wyślij” albo Enter).
  const grab = () => {
    if (!enabled() || CK.dom.generating()) return;
    const text = CK.dom.composerText().trim();
    if (text) H.add(text, CK.dom.convId()).catch(e => console.warn("[ChatKit Pro] historia", e));
  };
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.shiftKey || e.altKey || e.isComposing) return;
    const c = CK.dom.composer();
    if (c && e.target && (e.target === c || c.contains(e.target))) grab();
  }, true);
  document.addEventListener("click", e => {
    const b = e.target && e.target.closest ? e.target.closest("button") : null;
    if (b && !b.closest("#chatkit-pro-host, #chatkit-pro-queue") && CK.dom.isSendButton(b)) grab();
  }, true);
})();
