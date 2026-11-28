// ChatKit Pro — kolejka wiadomości i łańcuchy promptów (od 1.6.0).
// Kolejka: kiedy ChatGPT odpowiada, Enter w polu wiadomości dopisuje tekst do kolejki (Ctrl+Shift+Enter — zawsze).
// Po zakończeniu odpowiedzi wtyczka sama wpisuje następny tekst i klika „Wyślij” — tak jak zrobiłbyś to ręcznie.
// Bez zapytań do API. Kolejka żyje w tej jednej karcie (sessionStorage), więc dwie karty nigdy nie wyślą tego samego.
// Łańcuch = zapisana lista promptów, którą jednym kliknięciem wrzucasz do kolejki (zmienne {{…}} uzupełniasz raz).
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const KEY = "ckp.queue", MAX = 50, MAX_STEPS = 30;
  const IDLE_MS = 1500, ACCEPT_MS = 6000, FAIL_MS = 15000;

  const enabled = () => CK.on() && CK.store.data.settings.queue !== false;
  // przyciski „Wyślij” / „Zatrzymaj” rozpoznaje dom.js (ikona, opis w wielu językach, stary data-testid)
  const generating = () => CK.dom.generating();
  const sendBtn = () => CK.dom.sendButton();
  const inComposer = target => { const c = CK.dom.composer(); return !!(c && target && (target === c || c.contains(target))); };

  // ---------- stan ----------
  function load() {
    try {
      const j = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (j && Array.isArray(j.items)) return { conv: j.conv ?? null, items: j.items.filter(i => i && typeof i.text === "string" && i.text.trim()).slice(0, MAX), paused: !!j.paused };
    } catch {}
    return { conv: null, items: [], paused: false };
  }
  let Q = load();
  let phase = "idle", idleSince = 0, sentAt = 0, busy = false, lastError = "", status = "", timer = null, editing = null, collapsed = false;

  function persist() {
    try { if (Q.items.length) sessionStorage.setItem(KEY, JSON.stringify(Q)); else sessionStorage.removeItem(KEY); } catch {}
    if (!Q.items.length) { lastError = ""; editing = null; }
    schedule(); render();
  }
  function schedule() {
    const need = enabled() && Q.items.length > 0 && !Q.paused;
    if (need && !timer) timer = setInterval(() => { tick().catch(e => console.warn("[ChatKit Pro] kolejka", e)); }, 700);
    else if (!need && timer) { clearInterval(timer); timer = null; }
  }
  const convMatch = () => (Q.conv || null) === (CK.dom.convId() || null);

  // ---------- pole wiadomości ----------
  function clearComposer() {
    const c = CK.dom.composer(); if (!c) return;
    c.focus();
    if (c.tagName === "TEXTAREA") { CK.dom.insertIntoComposer("", true); return; }
    document.execCommand("selectAll", false);
    if (!document.execCommand("delete", false)) { c.textContent = ""; c.dispatchEvent(new InputEvent("input", { bubbles: true })); }
  }
  function pressEnter() {
    const c = CK.dom.composer(); if (!c) return;
    for (const type of ["keydown", "keypress", "keyup"]) c.dispatchEvent(new KeyboardEvent(type, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }

  // ---------- wysyłanie ----------
  async function sendNext() {
    const item = Q.items[0];
    if (!item || busy) return false;
    busy = true;
    try {
      if (!CK.dom.insertIntoComposer(item.text, true)) { status = "nocomposer"; return false; }
      await CK.sleep(400);
      const b = sendBtn();
      if (b && !b.disabled && b.getAttribute("aria-disabled") !== "true") b.click(); else pressEnter();
      sentAt = Date.now(); phase = "sent"; status = "sending"; lastError = "";
      Q.items.shift();
      persist();
      return true;
    } finally { busy = false; }
  }

  async function tick() {
    if (busy) return;
    if (!enabled() || Q.paused || !Q.items.length) { schedule(); return render(); }
    const cur = CK.dom.convId();
    // nowy czat: po pierwszym wysłaniu adres zmienia się z / na /c/<id> — kolejka „przechodzi” razem z nim
    if (!Q.conv && cur && sentAt && Date.now() - sentAt < 120000) { Q.conv = cur; persist(); }
    if (!convMatch()) { status = "other"; return render(); }
    const gen = generating();
    if (phase === "sent") {
      const left = CK.dom.composerText().trim();
      if (gen) { phase = "answering"; status = "wait"; return render(); }
      if (!left && Date.now() - sentAt > ACCEPT_MS) { phase = "idle"; idleSince = Date.now(); return; }
      if (left && Date.now() - sentAt > FAIL_MS) { phase = "idle"; Q.paused = true; lastError = t("q.sendFail"); persist(); }
      return;
    }
    if (gen) { phase = "answering"; idleSince = 0; status = "wait"; return render(); }
    if (phase === "answering") { phase = "idle"; idleSince = Date.now(); }
    if (!idleSince) idleSince = Date.now();
    status = "wait";
    if (Date.now() - idleSince < IDLE_MS) return render();
    if (!CK.dom.composer()) { status = "nocomposer"; return render(); }
    if (CK.dom.composerText().trim()) { status = "typing"; return render(); }
    await sendNext();
  }

  // ---------- API ----------
  const Qapi = CK.queue = {
    get items() { return Q.items; }, get paused() { return Q.paused; }, get conv() { return Q.conv; },
    generating,
    // texts: string albo tablica; zwraca liczbę dodanych
    add(texts, { quiet = false } = {}) {
      const arr = [].concat(texts).map(s => String(s || "").trim()).filter(Boolean);
      if (!arr.length) return 0;
      if (Q.items.length && !convMatch()) {
        if (!confirm(t("q.replaceOther", { n: Q.items.length }))) return 0;
        Q.items = [];
      }
      if (!Q.items.length) { Q.conv = CK.dom.convId() || null; Q.paused = false; phase = generating() ? "answering" : "idle"; idleSince = 0; }
      const room = MAX - Q.items.length;
      const add = arr.slice(0, Math.max(0, room)).map(text => ({ id: CK.uid("q"), text }));
      Q.items.push(...add);
      if (add.length < arr.length) toast(t("q.full", { n: MAX }));
      else if (!quiet) toast(t("q.added", { n: Q.items.length }));
      collapsed = false;
      persist();
      return add.length;
    },
    remove(id) { Q.items = Q.items.filter(i => i.id !== id); persist(); },
    edit(id, text) { const i = Q.items.find(x => x.id === id); if (!i) return; if (String(text).trim()) i.text = String(text).trim(); else return Qapi.remove(id); persist(); },
    move(id, dir) {
      const i = Q.items.findIndex(x => x.id === id), j = i + dir;
      if (i < 0 || j < 0 || j >= Q.items.length) return;
      [Q.items[i], Q.items[j]] = [Q.items[j], Q.items[i]]; persist();
    },
    clear() { Q.items = []; persist(); },
    pause() { Q.paused = true; persist(); },
    resume() { Q.paused = false; lastError = ""; idleSince = 0; if (phase === "sent") phase = "idle"; persist(); },
    moveHere() { Q.conv = CK.dom.convId() || null; idleSince = 0; persist(); },
    tick, sendNext,
    _reset() { Q = { conv: null, items: [], paused: false }; phase = "idle"; idleSince = 0; sentAt = 0; persist(); }
  };

  // ---------- łańcuchy ----------
  const splitSteps = s => String(s || "").split(/^[ \t]*---[ \t]*$/m).map(x => x.trim()).filter(Boolean).slice(0, MAX_STEPS);
  const C = CK.chains = {
    list: () => CK.store.data.chains || (CK.store.data.chains = []),
    splitSteps,
    async save(ch) {
      const arr = C.list();
      const i = arr.findIndex(x => x.id === ch.id);
      if (i >= 0) arr[i] = { ...arr[i], ...ch }; else arr.unshift({ id: CK.uid("ch"), added: Date.now(), uses: 0, ...ch });
      await CK.store.save("chains");
    },
    async remove(id) { CK.store.data.chains = C.list().filter(x => x.id !== id); await CK.store.save("chains"); },
    async run(ch) {
      let steps = ch.steps.slice();
      const P = CK.prompts, ui = CK.ui;
      const vars = P && P.vars ? P.vars(steps.join("\n\n")) : [];
      if (vars.length && ui) {
        const inputs = {};
        const values = await ui.modal(t("pr.fillTitle", { title: ch.name }), () => ui.el("div", { class: "form" },
          vars.map(v => ui.el("label", {}, v.name, inputs[v.name] = v.name.length > 14 || /tekst|text|texte|code|kod/i.test(v.name)
            ? ui.el("textarea", { rows: 4, value: v.def }) : ui.el("input", { type: "text", value: v.def })))),
          [{ label: t("ui.cancel"), result: null }, { label: t("ch.run"), cls: "primary", value: () => Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value])) }]);
        if (!values) return 0;
        steps = steps.map(s => P.fill(s, values));
      }
      const n = Qapi.add(steps, { quiet: true });
      if (n) {
        toast(t("ch.started", { name: ch.name, n }));
        const it = C.list().find(x => x.id === ch.id); if (it) { it.uses = (it.uses || 0) + 1; await CK.store.save("chains"); }
      }
      return n;
    },
    async edit(ch = {}) {
      const ui = CK.ui; if (!ui) return;
      const f = { name: ui.el("input", { type: "text", value: ch.name || "" }), steps: ui.el("textarea", { rows: 12, value: (ch.steps || []).join("\n---\n") }) };
      const res = await ui.modal(ch.id ? t("ch.edit") : t("ch.new"), () => ui.el("div", { class: "form" },
        ui.el("label", {}, t("ch.fName"), f.name), ui.el("label", {}, t("ch.fSteps"), f.steps),
        ui.el("p", { class: "muted" }, t("ch.stepsHint")), ui.el("p", { class: "muted" }, t("pr.varsHint"))),
        [{ label: t("ui.cancel"), result: null }, { label: t("ui.save"), cls: "primary", value: () => {
          const steps = splitSteps(f.steps.value);
          return steps.length ? { name: f.name.value.trim() || steps[0].split("\n")[0].slice(0, 50), steps } : false;
        } }]);
      if (res) { await C.save({ ...ch, ...res }); ui.setMsg(t("ch.saved", { name: res.name })); }
    },
    async saveQueue() {
      if (!Q.items.length) return;
      const name = prompt(t("ch.namePrompt"), "");
      if (name === null) return;
      const steps = Q.items.map(i => i.text);
      await C.save({ name: name.trim() || steps[0].split("\n")[0].slice(0, 50), steps });
      toast(t("ch.saved", { name: name.trim() || steps[0].split("\n")[0].slice(0, 50) }));
    },
    async picker() {
      const ui = CK.ui; if (!ui) return;
      const items = C.list().slice().sort((a, b) => (b.uses || 0) - (a.uses || 0));
      let chosen = null, closeFn;
      const body = () => ui.el("div", { style: "max-height:50vh;overflow:auto" },
        items.length ? items.map(ch => ui.el("div", { class: "card", style: "cursor:pointer", onclick: () => { chosen = ch; closeFn(true); } },
          ui.el("div", { class: "h" }, ui.el("b", {}, "⛓ " + ch.name), ui.el("span", { class: "badge" }, t("ch.steps", { n: ch.steps.length }))),
          ui.el("div", { class: "body" }, ch.steps[0].slice(0, 160))))
          : ui.el("p", { class: "muted" }, t("ch.empty") + " " + t("ch.howTo")));
      await ui.modal(t("ch.pick"), close => { closeFn = close; return body(); }, [{ label: t("ui.cancel"), result: null }, { label: "＋ " + t("ch.new"), value: () => { setTimeout(() => C.edit(), 0); return null; } }]);
      if (chosen) await C.run(chosen);
    },
    // sekcja w zakładce „Prompty”
    section(ui) {
      const { el, button } = ui;
      const card = ch => el("div", { class: "card pr" },
        el("div", { class: "h" }, el("b", {}, "⛓ " + ch.name), el("span", { class: "badge" }, t("ch.steps", { n: ch.steps.length })),
          el("span", { class: "muted" }, "×" + (ch.uses || 0)),
          button("▶ " + t("ch.run"), () => C.run(ch), { class: "primary" }),
          el("span", { class: "ic", title: t("ch.edit"), onclick: () => C.edit(ch) }, "✎"),
          el("span", { class: "ic", title: t("ui.delete"), onclick: async () => { if (confirm(t("ch.confirmDelete", { name: ch.name }))) await C.remove(ch.id); } }, "✕")),
        el("div", { class: "body" }, ch.steps.map((s, i) => (i + 1) + ". " + s.split("\n")[0].slice(0, 120)).join("\n")));
      const list = C.list();
      return el("div", { style: "margin-top:16px" },
        el("div", { class: "rowb", style: "margin:0 0 6px" }, el("h3", { style: "margin:0;flex:1" }, "⛓ " + t("ch.title")), button("＋ " + t("ch.new"), () => C.edit())),
        el("p", { class: "muted", style: "margin:0 0 10px" }, t("ch.howTo")),
        ...(list.length ? list.map(card) : [el("div", { class: "empty" }, t("ch.empty"))]));
    }
  };

  // ---------- widżet nad polem wiadomości ----------
  const host = document.createElement("div");
  host.id = "chatkit-pro-queue";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
    .q { position: fixed; z-index: 2147483645; display: none; flex-direction: column; max-height: 42vh; font-size: 12.5px;
         background: var(--ck-bg, #1f1f1f); color: var(--ck-tx, #eee); border: 1px solid var(--ck-line2, #444); border-radius: 12px; box-shadow: 0 6px 22px rgba(0,0,0,.35); }
    .q.on { display: flex; }
    .hd { display: flex; align-items: center; gap: 6px; padding: 6px 8px 6px 10px; }
    .hd b { white-space: nowrap; }
    .st { flex: 1; color: var(--ck-mut2, #999); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .st.err { color: #fca5a5; white-space: normal; }
    .st a { color: var(--ck-acctx, #f87171); cursor: pointer; text-decoration: underline; margin-left: 4px; }
    .ib { background: none; border: none; color: var(--ck-mut, #bbb); cursor: pointer; font-size: 14px; padding: 2px 4px; border-radius: 6px; }
    .ib:hover { color: var(--ck-strong, #fff); background: var(--ck-bg3, #2a2a2a); }
    .list { overflow-y: auto; border-top: 1px solid var(--ck-line, #333); }
    .q.min .list, .q.min .hint { display: none; }
    .it { display: flex; gap: 6px; align-items: flex-start; padding: 5px 8px 5px 10px; border-bottom: 1px solid var(--ck-bg2, #262626); }
    .it:last-child { border-bottom: none; }
    .it .n { color: var(--ck-mut3, #777); min-width: 16px; font-size: 11px; padding-top: 2px; }
    .it .tx { flex: 1; cursor: text; white-space: pre-wrap; word-break: break-word; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.4; }
    .it .tx:hover { color: var(--ck-strong, #fff); }
    .it .ac { display: flex; gap: 0; opacity: .45; }
    .it:hover .ac { opacity: 1; }
    textarea { flex: 1; min-height: 56px; resize: vertical; background: var(--ck-bg3, #2a2a2a); border: 1px solid var(--ck-line2, #444); color: var(--ck-tx, #eee); border-radius: 6px; padding: 5px 7px; font: inherit; line-height: 1.4; }
    .hint { color: var(--ck-mut3, #777); font-size: 11px; padding: 4px 10px 6px; border-top: 1px solid var(--ck-bg2, #262626); }
    #toast { position: fixed; z-index: 2147483646; display: none; background: #16a34a; color: #fff; border-radius: 8px; padding: 6px 12px; font-size: 12.5px; font-weight: 600; box-shadow: 0 4px 14px rgba(0,0,0,.4); }
  </style><div class="q"></div><div id="toast"></div>`;
  const box = root.querySelector(".q"), toastEl = root.querySelector("#toast");
  const h = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (v == null) continue; if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (k === "class") n.className = v; else n.setAttribute(k, v); }
    for (const c of kids.flat()) if (c != null) n.append(c);
    return n;
  };
  const ib = (txt, title, fn) => h("button", { class: "ib", title, onclick: e => { e.stopPropagation(); fn(); } }, txt);

  let toastTimer;
  function toast(msg) {
    if (!host.isConnected) CK.keepAttached(host);
    toastEl.textContent = msg; toastEl.style.display = "block";
    const r = composerRect();
    toastEl.style.left = (r ? r.left + 12 : 20) + "px";
    toastEl.style.top = (r ? Math.max(8, r.top - 44 - (box.classList.contains("on") ? box.getBoundingClientRect().height + 8 : 0)) : 80) + "px";
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.style.display = "none"; }, 2200);
  }
  function composerRect() {
    const c = CK.dom.composer(); if (!c) return null;
    const r = CK.composerCount && CK.composerCount.boxOf ? CK.composerCount.boxOf(c) : c.getBoundingClientRect();
    return r && r.width ? r : null;
  }
  function place() {
    const r = composerRect();
    if (r) {
      const w = Math.min(r.width, 680);
      box.style.left = (r.left + (r.width - w) / 2) + "px"; box.style.width = w + "px";
      box.style.bottom = Math.max(8, window.innerHeight - r.top + 30) + "px";
    } else { box.style.left = "50%"; box.style.width = "min(680px, 90vw)"; box.style.transform = "translateX(-50%)"; box.style.bottom = "120px"; }
  }

  function statusLine() {
    if (lastError) return h("span", { class: "st err" }, lastError);
    if (Q.paused) return h("span", { class: "st" }, "⏸ " + t("q.paused"));
    if (!convMatch()) return h("span", { class: "st" }, t("q.otherChat"), h("a", { onclick: () => Qapi.moveHere() }, t("q.moveHere")));
    const txt = { sending: t("q.sending"), typing: t("q.typing"), nocomposer: t("q.noComposer") }[status] || t("q.waiting");
    return h("span", { class: "st", title: txt }, txt);
  }
  function itemRow(it, i) {
    if (editing === it.id) {
      const ta = h("textarea", {}); ta.value = it.text;
      const done = ok => { editing = null; if (ok) Qapi.edit(it.id, ta.value); else render(); };
      ta.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") done(false); else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) done(true); });
      setTimeout(() => ta.focus(), 0);
      return h("div", { class: "it" }, h("span", { class: "n" }, i + 1 + "."), ta, h("span", { class: "ac" }, ib("✓", t("ui.save"), () => done(true)), ib("↺", t("ui.cancel"), () => done(false))));
    }
    return h("div", { class: "it" }, h("span", { class: "n" }, i + 1 + "."),
      h("span", { class: "tx", title: t("q.editTip"), onclick: () => { editing = it.id; render(); } }, it.text),
      h("span", { class: "ac" },
        i > 0 ? ib("↑", t("q.up"), () => Qapi.move(it.id, -1)) : null,
        i < Q.items.length - 1 ? ib("↓", t("q.down"), () => Qapi.move(it.id, 1)) : null,
        ib("✕", t("ui.delete"), () => Qapi.remove(it.id))));
  }
  function render() {
    const show = enabled() && Q.items.length > 0;
    box.classList.toggle("on", show);
    if (!show) return;
    if (!host.isConnected) CK.keepAttached(host);
    CK.applyTheme(host, root);
    if (editing && box.querySelector("textarea")) { const st = box.querySelector(".hd .st"); if (st) st.replaceWith(statusLine()); return; } // nie psuj edycji
    box.classList.toggle("min", collapsed);
    box.replaceChildren(
      h("div", { class: "hd" }, h("b", {}, "⏳ " + t("q.title") + " · " + Q.items.length), statusLine(),
        Q.paused ? ib("▶", t("q.resume"), () => Qapi.resume()) : ib("⏸", t("q.pause"), () => Qapi.pause()),
        ib("💾", t("q.saveChain"), () => C.saveQueue()),
        ib("🗑", t("q.clear"), () => { if (Q.items.length < 2 || confirm(t("q.confirmClear", { n: Q.items.length }))) Qapi.clear(); }),
        ib(collapsed ? "▴" : "▾", t("q.collapse"), () => { collapsed = !collapsed; render(); })),
      h("div", { class: "list" }, Q.items.map(itemRow)),
      h("div", { class: "hint" }, t("q.hint")));
    place();
  }

  // ---------- klawiatura ----------
  document.addEventListener("keydown", e => {
    if (!enabled() || e.key !== "Enter" || e.isComposing || e.altKey || !inComposer(e.target)) return;
    const always = (e.ctrlKey || e.metaKey) && e.shiftKey;
    const plain = !e.ctrlKey && !e.metaKey && !e.shiftKey;
    if (!always && !(plain && generating())) return;
    const text = CK.dom.composerText().trim();
    if (!text) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (Qapi.add(text)) clearComposer();
  }, true);
  // Alt+Shift+Q — uruchom łańcuch
  document.addEventListener("keydown", e => {
    if (CK.on() && e.altKey && e.shiftKey && e.code === "KeyQ") { e.preventDefault(); C.picker(); }
  }, true);

  // diagnostyka w konsoli: CK.queueDebug()
  CK.queueDebug = () => ({ wlaczona: enabled(), elementy: Q.items.length, pauza: Q.paused, czat: Q.conv, tenCzat: CK.dom.convId(), faza: phase, status,
    odpowiada: generating(), przyciskWyslij: !!sendBtn(), przyciskStop: !!CK.dom.stopButton(), przyciskiPola: CK.dom.composerButtons().map(b => b.getAttribute("aria-label") || "?"), pole: !!CK.dom.composer(), blad: lastError });

  CK.ready.then(() => {
    window.addEventListener("resize", () => { if (box.classList.contains("on")) place(); }, { passive: true });
    CK.store.onChange(() => { schedule(); render(); });
    schedule(); render();
  });
})();
