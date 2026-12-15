// ChatKit Pro 1.9.0 — nowe funkcje w czacie (każda do wyłączenia w ⚙ Ustawieniach):
//  1) dźwięk po zakończeniu odpowiedzi (WebAudio, generowany w kodzie — bez plików i bez nowych uprawnień),
//  2) zwijanie długich odpowiedzi (przycisk + opcjonalnie automatycznie starsze; minimapa rozwija),
//  3) Enter = nowa linia, Ctrl/Cmd+Enter = wyślij (opcja, z obsługą IME),
//  4) ↑/↓ w PUSTYM polu wiadomości = poprzednie/następne prompty z historii (opcja),
//  5) wskaźnik długości rozmowy (~tokeny) + „Kontynuuj w nowym czacie”.
// Bez zapytań do API (poza tym, co i tak pobiera minimapa/znaczniki czasu: CK.lastConv).
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const S = () => CK.store.data.settings;
  const on = () => CK.on();

  // =================== wspólne: koniec odpowiedzi ===================
  // Jedno źródło prawdy: CK.dom.generating() (to samo, czego używa kolejka). Odpowiedź skończona =
  // przez min. 1,2 s nic się nie generuje po tym, jak się generowało.
  const doneListeners = new Set();
  CK.onAnswerDone = fn => { doneListeners.add(fn); return () => doneListeners.delete(fn); };
  let wasGen = false, quietSince = 0;
  const QUIET_MS = 1200;
  function watchTick() {
    if (!on()) { wasGen = false; return; }
    const g = CK.dom.generating();
    if (g) { wasGen = true; quietSince = 0; return; }
    if (!wasGen) return;
    if (!quietSince) { quietSince = Date.now(); return; }
    if (Date.now() - quietSince < QUIET_MS) return;
    wasGen = false; quietSince = 0;
    doneListeners.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  }
  CK.answerWatch = { tick: watchTick, QUIET_MS };

  // =================== 1) dźwięk ===================
  let actx = null;
  const AC = () => window.AudioContext || window.webkitAudioContext;
  function audio() {
    if (!actx && AC()) { try { actx = new (AC())(); } catch { actx = null; } }
    return actx;
  }
  // przeglądarka pozwala na dźwięk dopiero po geście użytkownika — przygotuj kontekst przy pierwszym kliknięciu/klawiszu
  const unlock = () => { if (S().doneSound && S().doneSound !== "off") { const a = audio(); if (a && a.state === "suspended") a.resume().catch(() => {}); } };
  function chime(vol) {
    const a = audio(); if (!a) return false;
    try {
      if (a.state === "suspended") a.resume().catch(() => {});
      const v = Math.max(0.02, Math.min(1, +vol || 0.5)) * 0.35, now = a.currentTime;
      [[880, 0], [1318.5, 0.12]].forEach(([f, dt]) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + dt);
        g.gain.exponentialRampToValueAtTime(v, now + dt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.35);
        o.connect(g); g.connect(a.destination); o.start(now + dt); o.stop(now + dt + 0.4);
      });
      return true;
    } catch (e) { return false; }
  }
  const tabInBackground = () => document.hidden || (typeof document.hasFocus === "function" && !document.hasFocus());
  CK.sound = {
    chime, played: 0,
    test() { const ok = chime(S().doneVol); if (ok) this.played++; return ok; },
    onDone() {
      const m = S().doneSound || "off";
      if (m === "off") return false;
      if (m === "bg" && !tabInBackground()) return false;
      const ok = chime(S().doneVol); if (ok) this.played++; return ok;
    }
  };
  CK.onAnswerDone(() => CK.sound.onDone());

  // =================== 2) zwijanie długich odpowiedzi ===================
  const style = document.createElement("style");
  style.id = "chatkit-pro-f19";
  style.textContent = `[data-ck-fold="1"]{max-height:240px!important;overflow:hidden!important;cursor:zoom-in;
    -webkit-mask-image:linear-gradient(#000 55%,transparent);mask-image:linear-gradient(#000 55%,transparent)}`;
  const folded = new Set(); // id wiadomości zwiniętych (ChatGPT podmienia elementy przy przewijaniu)
  const userOpened = new Set(); // rozwinięte ręcznie — auto-zwijanie ich nie rusza
  const foldOn = () => on() && S().collapseBtn !== false;
  const isLong = el => el.scrollHeight > window.innerHeight * 2;
  // Na prawdziwym ChatGPT kontener wiadomości bywa „przegródką” bez własnego pudełka (display: contents, wysokość 0) —
  // mierzymy i zwijamy pierwszy element, który naprawdę ma wysokość: sam kontener, element z ID wiadomości albo najwyższe dziecko.
  const tall = el => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0;
  function boxOf(el) {
    if (!el || tall(el)) return el;
    const h = el.matches(CK.dom.HOLDER_SEL) ? el : el.querySelector(CK.dom.HOLDER_SEL);
    if (tall(h)) return h;
    let best = null, bh = 0;
    for (const c of el.children) { const hh = tall(c) ? c.getBoundingClientRect().height : 0; if (hh > bh) { bh = hh; best = c; } }
    return best || h || el;
  }
  const B = m => boxOf(m.el);
  const msgById = id => CK.dom.messages().find(m => m.ids.includes(id)) || null;
  const Fold = CK.fold = {
    folded,
    isFolded: id => folded.has(id),
    fold(id) { const m = msgById(id); folded.add(id); userOpened.delete(id); if (m) B(m).setAttribute("data-ck-fold", "1"); btnSoon(); return !!m; },
    expand(id, byUser = true) {
      folded.delete(id); if (byUser) userOpened.add(id);
      const m = msgById(id); if (m) { m.el.removeAttribute("data-ck-fold"); m.el.querySelectorAll('[data-ck-fold]').forEach(x => x.removeAttribute("data-ck-fold")); }
      btnSoon(); return !!m;
    },
    toggle(id) { return folded.has(id) ? this.expand(id) : this.fold(id); },
    expandAll() { for (const id of [...folded]) this.expand(id, false); },
    // nałóż stan na aktualne elementy + auto-zwijanie starszych odpowiedzi
    apply() {
      if (!foldOn()) { if (folded.size) { document.querySelectorAll('[data-ck-fold="1"]').forEach(e => e.removeAttribute("data-ck-fold")); } return; }
      if (!style.isConnected) CK.keepAttached(style);
      const msgs = CK.dom.messages();
      for (const m of msgs) {
        const want = m.ids.some(i => folded.has(i));
        const bx = B(m);
        if (want && bx.getAttribute("data-ck-fold") !== "1") bx.setAttribute("data-ck-fold", "1");
        else if (!want && bx.hasAttribute("data-ck-fold")) bx.removeAttribute("data-ck-fold");
      }
      if (S().autoCollapse) {
        const ans = msgs.filter(m => m.role === "assistant");
        if (ans.length >= 6) for (const m of ans.slice(0, -2)) {
          if (folded.has(m.id) || userOpened.has(m.id) || m.el.dataset.ckAuto) continue;
          m.el.dataset.ckAuto = "1";
          const bx = B(m);
          if (isLong(bx)) { folded.add(m.id); bx.setAttribute("data-ck-fold", "1"); }
        }
      }
    }
  };
  // klik w zwiniętą odpowiedź = rozwiń
  document.addEventListener("click", e => {
    const el = e.target && e.target.closest && e.target.closest('[data-ck-fold="1"]');
    if (!el) return;
    const m = CK.dom.messages().find(x => x.el === el || x.el.contains(el)); if (!m) return;
    e.preventDefault(); e.stopPropagation(); Fold.expand(m.id);
  }, true);
  // minimapa / wyszukiwanie: przewinięcie do wiadomości rozwija ją
  const origScroll = CK.dom.scrollToMessage;
  CK.dom.scrollToMessage = async function (id, order) {
    if (folded.has(id)) Fold.expand(id);
    const r = await origScroll.call(this, id, order);
    if (folded.has(id)) { Fold.expand(id); const el = this.findMessageEl(id); if (el) boxOf(el).scrollIntoView({ block: "start" }); }
    return r;
  };
  // pływający przycisk „Zwiń / Rozwiń” przy długiej odpowiedzi pod kursorem (w Shadow DOM — nic nie wkładamy do drzewa Reacta)
  const fhost = document.createElement("div"); fhost.id = "chatkit-pro-fold";
  const froot = fhost.attachShadow({ mode: "open" });
  froot.innerHTML = `<style>:host{all:initial}button{position:fixed;z-index:2147483645;display:none;font:600 11.5px/1 system-ui,-apple-system,"Segoe UI",sans-serif;
    color:#e5e5e5;background:rgba(32,32,32,.92);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:5px 9px;cursor:pointer}
    button:hover{background:#ef4444;color:#fff;border-color:#ef4444}</style><button type="button"></button>`;
  const fbtn = froot.querySelector("button");
  let hoverMsg = null, btnMsg = null, btnT = 0;
  // bez najechania myszą: długa odpowiedź, która zajmuje środek ekranu (łatwiej znaleźć przycisk)
  function centerMsg() {
    const mid = window.innerHeight * 0.45;
    for (const m of msgsNow()) {
      if (m.role !== "assistant" || !m.el.isConnected) continue;
      const r = B(m).getBoundingClientRect();
      if (r.top < mid && r.bottom > mid) return m;
    }
    return null;
  }
  function placeBtn() {
    const m = foldOn() ? ((hoverMsg && hoverMsg.el.isConnected && hoverMsg) || centerMsg()) : null;
    btnMsg = m;
    if (!m) { fbtn.style.display = "none"; return; }
    const el = B(m), f = folded.has(m.id);
    if (!f && !isLong(el)) { fbtn.style.display = "none"; return; }
    const r = el.getBoundingClientRect();
    if (r.bottom < 40 || r.top > window.innerHeight - 20) { fbtn.style.display = "none"; return; }
    if (!fhost.isConnected) CK.keepAttached(fhost);
    fbtn.textContent = f ? "▾ " + t("n19.expand") : "▴ " + t("n19.collapse");
    fbtn.style.display = "block";
    fbtn.style.top = Math.max(8, Math.min(r.top + 6, window.innerHeight - 40)) + "px";
    fbtn.style.left = Math.max(8, r.right - 110) + "px";
  }
  function btnSoon() { clearTimeout(btnT); btnT = setTimeout(placeBtn, 60); }
  fbtn.addEventListener("click", e => {
    e.stopPropagation(); const m = btnMsg; if (!m) return;
    const wasFolded = folded.has(m.id);
    Fold.toggle(m.id);
    if (!wasFolded) B(m).scrollIntoView({ block: "start" });
  });
  let mmT = 0, mCache = null, mAt = 0;
  const msgsNow = () => { if (!mCache || Date.now() - mAt > 800) { mCache = CK.dom.messages(); mAt = Date.now(); } return mCache; };
  const msgAt = node => (node && node.nodeType === 1 ? msgsNow().find(m => m.el.isConnected && m.el.contains(node)) : null) || null;
  CK.foldDebug = () => { const ms = CK.dom.messages(); return { wlaczone: foldOn(), wiadomosci: ms.length, odpowiedzi: ms.filter(m => m.role === "assistant").map(m => ({ id: m.id, wys: B(m).scrollHeight, dluga: isLong(B(m)), zwinieta: folded.has(m.id) })), okno: window.innerHeight, podKursorem: hoverMsg && hoverMsg.id, przycisk: btnMsg && btnMsg.id, widoczny: fbtn.style.display }; };
  document.addEventListener("mousemove", e => {
    if (!foldOn() || Date.now() - mmT < 120) return; mmT = Date.now();
    if (e.target === fhost) return;
    let m = msgAt(e.target);
    if (m && m.role !== "assistant") m = null;
    if (m || !hoverMsg || !hoverMsg.el.contains(e.target)) { hoverMsg = m; placeBtn(); }
  }, { passive: true, capture: true });
  window.addEventListener("scroll", () => { if (foldOn()) btnSoon(); }, { passive: true, capture: true });

  // =================== 3) Enter = nowa linia, 4) ↑/↓ historia ===================
  const inComposer = target => { const c = CK.dom.composer(); return !!(c && target && (target === c || c.contains(target))); };
  function newline(c) {
    // najpierw tak, jak robi to sam ChatGPT (Shift+Enter), potem awaryjnie wstawienie znaku nowej linii
    const ev = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, shiftKey: true, bubbles: true, cancelable: true });
    ev.ckSynthetic = true;
    const handled = !c.dispatchEvent(ev);
    if (handled) return;
    if (c.tagName === "TEXTAREA") {
      const s = c.selectionStart ?? c.value.length, e2 = c.selectionEnd ?? s;
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
      setter.call(c, c.value.slice(0, s) + "\n" + c.value.slice(e2));
      try { c.selectionStart = c.selectionEnd = s + 1; } catch {}
      c.dispatchEvent(new Event("input", { bubbles: true }));
    } else if (!document.execCommand("insertLineBreak", false)) document.execCommand("insertText", false, "\n");
  }
  CK.composerNewline = newline; // od 1.10.0: skróty tekstowe wieloliniowe (snippets.js)
  function send() {
    const text = CK.dom.composerText().trim(); if (!text) return;
    if (CK.dom.generating() && CK.queue && CK.store.data.settings.queue !== false) { if (CK.queue.add(text)) CK.dom.insertIntoComposer("", true); return; }
    const b = CK.dom.sendButton();
    if (b && !b.disabled && b.getAttribute("aria-disabled") !== "true") { b.click(); return; }
    const c = CK.dom.composer(); if (!c) return;
    const ev = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true });
    ev.ckSynthetic = true; c.dispatchEvent(ev);
  }
  const hist = { idx: -1, shown: null };
  const resetHist = () => { hist.idx = -1; hist.shown = null; };
  CK.f19keys = { newline, send, hist, resetHist };

  // na window w fazie przechwytywania → przed kolejką (document) i przed ChatGPT
  window.addEventListener("keydown", e => {
    if (!on() || e.ckSynthetic || !inComposer(e.target)) return;
    const ime = e.isComposing || e.keyCode === 229;
    if (e.key === "Enter" && !ime && S().enterNewline) {
      if (e.altKey || e.shiftKey) return; // Shift+Enter = jak zawsze; Ctrl+Shift+Enter = kolejka
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.ctrlKey || e.metaKey) { resetHist(); send(); } else newline(e.target.closest("textarea, [contenteditable='true']") || CK.dom.composer());
      return;
    }
    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !ime && S().arrowHistory && !e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      const cur = CK.dom.composerText().replace(/\n$/, "");
      const isShown = hist.shown !== null && cur.trim() === hist.shown.trim();
      if (cur.trim() && !isShown) { resetHist(); return; } // w polu jest Twój tekst → strzałki działają normalnie
      const list = (CK.store.data.history || []).filter(x => x && x.text);
      if (!list.length) return;
      if (e.key === "ArrowUp") { if (hist.idx >= list.length - 1) { e.preventDefault(); return; } hist.idx++; }
      else { if (hist.idx < 0) return; hist.idx--; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (hist.idx < 0) { hist.shown = null; CK.dom.insertIntoComposer("", true); return; }
      hist.shown = list[hist.idx].text;
      CK.dom.insertIntoComposer(hist.shown, true);
    }
  }, true);

  // =================== 5) długość rozmowy + kontynuuj w nowym czacie ===================
  const CTX_WARN = 32000, CTX_LONG = 60000; // ~tokeny — progi orientacyjne (limit zależy od modelu i planu)
  const chost = document.createElement("div"); chost.id = "chatkit-pro-ctx";
  const croot = chost.attachShadow({ mode: "open" });
  croot.innerHTML = `<style>:host{all:initial}.b{position:fixed;z-index:2147483646;display:none;align-items:center;gap:6px;
    font:500 11px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#9a9a9a;background:rgba(32,32,32,.88);border:1px solid rgba(255,255,255,.08);
    border-radius:8px;padding:2px 4px 2px 8px;white-space:nowrap}.b.warn{color:#fbbf24}.b.long{color:#fb923c}
    button{font:600 11px/1.3 inherit;font-family:inherit;color:#fff;background:#ef4444;border:0;border-radius:6px;padding:2px 7px;cursor:pointer}
    button:hover{filter:brightness(1.1)}.b:not(.btn) button{display:none}.b:not(.btn){padding-right:8px}</style>
    <div class="b"><span class="tx"></span><button type="button"></button></div>`;
  const cbar = croot.querySelector(".b"), ctx = croot.querySelector(".tx"), cbtn = croot.querySelector("button");
  const ctxOn = () => on() && S().ctxBar !== false;
  let ctxConvId = null, ctxTokens = 0, ctxMsgs = 0;
  function measure(conv) {
    const msgs = conv ? CK.linearize(conv) : [];
    let tok = 0; for (const m of msgs) tok += CK.countText(m.text).tokens;
    return { tokens: tok, msgs: msgs.length, ids: new Set(msgs.map(m => m.id)) };
  }
  let base = { tokens: 0, msgs: 0, ids: new Set() };
  // nowe wiadomości (wysłane/odebrane po pobraniu rozmowy) liczymy z tekstu na stronie — bez dodatkowych zapytań
  function liveExtra() {
    let tok = 0, n = 0;
    for (const m of CK.dom.messages()) {
      if (m.ids.some(i => base.ids.has(i))) continue;
      const tx = (m.el.innerText ?? m.el.textContent ?? "").trim(); if (!tx) continue;
      tok += CK.countText(tx).tokens; n++;
    }
    return { tokens: tok, msgs: n };
  }
  // menu ChatGPT (np. „⋯” pod wiadomością) otwarte → chowamy pasek, żeby niczego nie zasłaniał
  const menuOpen = () => !![...document.querySelectorAll('[role="menu"], [data-radix-popper-content-wrapper], [role="dialog"], [role="listbox"]')].find(x => !x.closest("#chatkit-pro-host") && x.getClientRects().length);
  function ctxUpdate() {
    const id = CK.dom.convId();
    const lc = CK.lastConv && CK.lastConv.id === id ? CK.lastConv : null;
    if (!ctxOn() || !id) { cbar.style.display = "none"; return; }
    if (ctxConvId !== id || (lc && lc.conv !== ctxUpdate.last)) { base = measure(lc && lc.conv); ctxConvId = id; ctxUpdate.last = lc && lc.conv; }
    const ex = liveExtra();
    ctxTokens = base.tokens + ex.tokens; ctxMsgs = base.msgs + ex.msgs;
    const c = CK.dom.composer();
    if (!c || !ctxTokens || menuOpen()) { cbar.style.display = "none"; return; }
    const r = CK.composerCount ? CK.composerCount.boxOf(c) : c.getBoundingClientRect();
    if (!r.width || !r.height) { cbar.style.display = "none"; return; }
    if (!chost.isConnected) CK.keepAttached(chost);
    ctx.textContent = t("n19.ctxLine", { t: CK.fmtNum(ctxTokens), n: CK.fmtNum(ctxMsgs) });
    cbar.title = t("n19.ctxTip");
    cbar.classList.toggle("warn", ctxTokens >= CTX_WARN && ctxTokens < CTX_LONG);
    cbar.classList.toggle("long", ctxTokens >= CTX_LONG);
    cbar.classList.toggle("btn", ctxTokens >= CTX_WARN);
    cbtn.textContent = "⤴ " + t("n19.cont");
    cbtn.title = t("n19.contTip");
    cbar.style.display = "flex";
    cbar.style.left = Math.max(4, r.left + 14) + "px";
    cbar.style.top = Math.max(4, r.top - 24) + "px";
  }
  const CARRY = "ckp.carry";
  async function continueInNew() {
    const id = CK.dom.convId(); if (!id) return false;
    const ui = CK.ui;
    let mode = "all";
    if (ui && ui.modal) {
      mode = await ui.modal("⤴ " + t("n19.cont"), () => ui.el("p", { class: "muted", style: "margin:0" }, t("n19.contHow")),
        [{ label: t("ui.cancel"), result: null }, { label: t("ctx.mine"), result: "mine" }, { label: t("ctx.all"), cls: "primary", result: "all" }]);
      if (!mode) return false;
    }
    let conv = null;
    try { conv = await CK.getConversation(id, { fresh: true }); } catch (e) { conv = CK.lastConv && CK.lastConv.id === id ? CK.lastConv.conv : null; }
    if (!conv) return false;
    const r = CK.context.build(conv, mode);
    if (!r.n) return false;
    try { sessionStorage.setItem(CARRY, JSON.stringify({ text: r.text, at: Date.now(), n: r.n, cut: r.cut })); } catch { return false; }
    ui && ui.close && ui.close();
    CK.f19go("/");
    return true;
  }
  CK.f19go = url => location.assign(url); // osobno, żeby testy mogły to podmienić
  // po przejściu do nowego czatu: wstaw kontekst, gdy pojawi się pole wiadomości (bez wysyłania)
  async function carryIn() {
    let j = null;
    try { j = JSON.parse(sessionStorage.getItem(CARRY) || "null"); } catch {}
    if (!j || !j.text || Date.now() - j.at > 120000) { try { sessionStorage.removeItem(CARRY); } catch {} return false; }
    if (CK.dom.convId()) return false; // to nie jest nowy czat
    for (let i = 0; i < 40 && !CK.dom.composer(); i++) await CK.sleep(250);
    try { sessionStorage.removeItem(CARRY); } catch {}
    if (!CK.dom.insertIntoComposer(j.text, true)) { try { await navigator.clipboard.writeText(j.text); } catch {} return false; }
    return true;
  }
  CK.ctxBar = { update: ctxUpdate, continueInNew, carryIn, measure, CTX_WARN, CTX_LONG };
  cbtn.addEventListener("click", e => { e.stopPropagation(); continueInNew(); });

  // =================== start ===================
  CK.ready.then(() => {
    CK.keepAttached(style);
    setInterval(watchTick, 700);
    let applyT = 0;
    const applySoon = () => { clearTimeout(applyT); applyT = setTimeout(() => { Fold.apply(); ctxUpdate(); }, 200); };
    setInterval(() => { if (foldOn()) placeBtn(); if (foldOn() && (folded.size || S().autoCollapse)) Fold.apply(); if (cbar.style.display !== "none" || (ctxOn() && CK.dom.convId())) ctxUpdate(); }, 1500);
    CK.convBus.add(applySoon);
    CK.onAnswerDone(() => { mCache = null; setTimeout(ctxUpdate, 300); });
    let moT = 0;
    new MutationObserver(() => { if (!ctxOn()) return; clearTimeout(moT); moT = setTimeout(ctxUpdate, 80); }).observe(document.body, { childList: true });
    CK.store.onChange(applySoon);
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
    document.addEventListener("focusin", e => { if (inComposer(e.target)) ctxUpdate(); }, true);
    document.addEventListener("input", e => { if (inComposer(e.target) && hist.shown !== null && CK.dom.composerText().trim() !== hist.shown.trim()) resetHist(); }, true);
    window.addEventListener("resize", () => ctxUpdate(), { passive: true });
    // zmiana czatu (SPA): czyścimy stan zwinięć i historii
    let lastPath = location.pathname;
    setInterval(() => { if (location.pathname !== lastPath) { lastPath = location.pathname; folded.clear(); userOpened.clear(); resetHist(); hoverMsg = null; placeBtn(); ctxUpdate(); } }, 800);
    carryIn();
  });
})();
