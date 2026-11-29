// ChatKit Pro — wiedza o budowie strony ChatGPT w jednym miejscu.
// Układ z XI 2026: każda wiadomość ma element [data-chatgpt-search-message-ids="<id>"],
// a rola (user/assistant) siedzi na niewidocznym nagłówku h4.sr-only[data-conversation-role].
// Starszy układ: [data-message-id] + [data-message-author-role].
// ChatGPT renderuje tylko część wiadomości (resztę dokłada przy przewijaniu).
(() => {
  const CK = window.CK;
  const ROLE_SEL = "[data-conversation-role], [data-message-author-role]";
  const HOLDER_SEL = "[data-chatgpt-search-message-ids], [data-message-id]";
  const roleOf = el => (el && (el.getAttribute("data-conversation-role") || el.getAttribute("data-message-author-role"))) || "";
  const idsIn = v => String(v || "").split(/[\s,;"'[\]{}]+/).filter(Boolean);
  const holderIds = h => idsIn(h.getAttribute("data-chatgpt-search-message-ids") || h.getAttribute("data-message-id"));

  // Wspina się od elementu z ID do największego kontenera, który zawiera tylko tę jedną wiadomość.
  function containerOf(holder) {
    const myIds = holderIds(holder).join(",");
    let el = holder;
    for (let i = 0; i < 14; i++) {
      const p = el.parentElement;
      if (!p || p === document.body || p.matches("main, [role='main']")) break;
      const hs = p.querySelectorAll(HOLDER_SEL);
      if ([...hs].some(h => holderIds(h).join(",") !== myIds)) break; // zawiera inną wiadomość
      if (new Set([...p.querySelectorAll(ROLE_SEL)].map(roleOf)).size > 1) break; // zawiera wiadomości dwóch ról
      el = p;
    }
    return el;
  }

  CK.dom = {
    ROLE_SEL, HOLDER_SEL, roleOf, idsIn,

    convId() {
      const m = location.pathname.match(/\/c\/([0-9a-f-]{36})/i);
      return m ? m[1] : null;
    },

    // Wiadomości aktualnie obecne na stronie: [{ el, id, ids, role }], bez duplikatów, w kolejności DOM.
    // Od 1.3.0: kontenery liczone w jednym przejściu (mapa przodków), a nie querySelectorAll na każdym poziomie
    // dla każdej wiadomości — przy 1000 wiadomościach to było ~0,5 s na wywołanie (wynik ten sam, patrz containerOf).
    messages() {
      const out = [], seenIds = new Set(), seenEls = new Set();
      const holders = [...document.querySelectorAll(HOLDER_SEL)];
      const hInfo = new Map(), rInfo = new Map(); // przodek -> { v: pierwsza wartość, multi: czy są różne }
      const mark = (map, start, v) => {
        for (let p = start.parentElement; p && p !== document.documentElement; p = p.parentElement) {
          const x = map.get(p);
          if (!x) map.set(p, { v, multi: false });
          else if (!x.multi && x.v !== v) x.multi = true;
          else break; // nic się nie zmienia — przodkowie wyżej mają już tę wartość (albo są „multi”)
        }
      };
      const keys = new Map();
      for (const h of holders) { const k = holderIds(h).join(","); keys.set(h, k); mark(hInfo, h, k); }
      for (const r of document.querySelectorAll(ROLE_SEL)) mark(rInfo, r, roleOf(r));
      const containerFast = holder => {
        const myIds = keys.get(holder);
        let el = holder;
        for (let i = 0; i < 14; i++) {
          const p = el.parentElement;
          if (!p || p === document.body || p.matches("main, [role='main']")) break;
          const hi = hInfo.get(p);
          if (hi && (hi.multi || hi.v !== myIds)) break; // zawiera inną wiadomość
          const ri = rInfo.get(p);
          if (ri && ri.multi) break; // zawiera wiadomości dwóch ról
          el = p;
        }
        return el;
      };
      for (const h of holders) {
        if (h.closest("#chatkit-pro-host, nav")) continue;
        const ids = holderIds(h);
        if (!ids.length || ids.some(id => seenIds.has(id))) continue;
        const el = containerFast(h);
        if (seenEls.has(el)) continue;
        ids.forEach(id => seenIds.add(id)); seenEls.add(el);
        const r = el.matches(ROLE_SEL) ? el : el.querySelector(ROLE_SEL);
        out.push({ el, id: ids[0], ids, role: roleOf(r) || roleOf(h) || "assistant" });
      }
      return out;
    },

    findMessageEl(id) {
      return this.messages().find(m => m.ids.includes(id))?.el || null;
    },

    scroller() {
      const any = document.querySelector(HOLDER_SEL) || document.querySelector("main");
      let el = any;
      while (el && el !== document.body) {
        const s = getComputedStyle(el);
        if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 10) return el;
        el = el.parentElement;
      }
      return document.scrollingElement;
    },

    // Przewija do wiadomości; gdy nie jest wyrenderowana, szuka krokami (order = kolejność w gałęzi rozmowy).
    async scrollToMessage(id, order = null) {
      const flash = el => {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.animate([{ outline: "2px solid #ef4444", outlineOffset: "4px" }, { outline: "2px solid transparent", outlineOffset: "4px" }], { duration: 1600 });
        return true;
      };
      let el = this.findMessageEl(id);
      if (el) return flash(el);
      const sc = this.scroller(); if (!sc) return false;
      // kierunek: porównaj z kolejnością widocznych wiadomości
      for (let step = 0; step < 60; step++) {
        const vis = this.messages();
        let dir = -1;
        if (order && order.size && vis.length) {
          const idx = order.get(id);
          const visIdx = vis.map(m => order.get(m.id)).filter(n => n != null);
          if (idx != null && visIdx.length) dir = idx > Math.max(...visIdx) ? 1 : -1;
        }
        const before = sc.scrollTop;
        sc.scrollTop += dir * sc.clientHeight * 0.85;
        await CK.sleep(180);
        el = this.findMessageEl(id);
        if (el) return flash(el);
        if (sc.scrollTop === before) break; // koniec przewijania
      }
      return false;
    },

    composer() {
      return document.querySelector("#prompt-textarea, #mobile-composer-prompt, textarea[name='prompt'], [contenteditable='true'].ProseMirror, form textarea");
    },

    // Wstawia tekst do pola wiadomości ChatGPT (ProseMirror albo textarea).
    insertIntoComposer(text, replace = false) {
      const c = this.composer();
      if (!c) return false;
      c.focus();
      if (c.tagName === "TEXTAREA") {
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
        setter.call(c, replace ? text : c.value + text);
        c.dispatchEvent(new Event("input", { bubbles: true }));
        return true;
      }
      if (replace) document.execCommand("selectAll", false);
      const ok = document.execCommand("insertText", false, text);
      if (!ok) { c.textContent = (replace ? "" : c.textContent) + text; c.dispatchEvent(new InputEvent("input", { bubbles: true })); }
      return true;
    },

    // Przycisk w rogu pola wiadomości (od XI 2026 jeden przycisk, bez data-testid, opis w języku interfejsu):
    // puste pole = „rozmowa głosowa”, tekst = „Wyślij” (strzałka w górę), ChatGPT pisze = „Zatrzymaj” (kwadrat).
    // Rozpoznajemy po kolei: stary data-testid → ikona (nie zależy od języka) → opis w kilkunastu językach.
    STOP_TESTID: '[data-testid="stop-button"], button[data-testid*="stop" i]',
    SEND_TESTID: '[data-testid="send-button"], #composer-submit-button, button[data-testid*="send-button" i]',
    STREAM_SEL: '.result-streaming, [data-is-streaming="true"], .streaming-animation',
    STOP_LABEL: /^(stop|zatrzymaj|arr[eê]ter|stopper|anhalten|stoppen|detener|parar|interromp|interrompi|zastavit|зупинити|остановить|durdur|停止|中止|중지|멈추기|hentikan|dừng|रोकें|หยุด)/i,
    SEND_LABEL: /^(send|wyślij|envoyer|senden|absenden|enviar|invia|verzend|versturen|odeslat|надіслати|отправить|gönder|送信|发送|發送|傳送|보내기|kirim|gửi|भेजें|ส่ง)/i,
    iconOf(b) {
      const u = b.querySelector("svg use"), p = b.querySelector("svg path, svg rect");
      return { href: (u && (u.getAttribute("href") || u.getAttribute("xlink:href"))) || "", d: p ? (p.tagName.toLowerCase() === "rect" ? "rect" : (p.getAttribute("d") || "")) : "" };
    },
    composerButtons() {
      const c = this.composer(); if (!c) return [];
      const box = c.closest("form") || c.closest('[data-testid*="composer" i], [class*="composer" i]') || c.parentElement;
      const all = box ? [...box.querySelectorAll("button")].filter(b => !b.closest("#chatkit-pro-host, #chatkit-pro-queue")) : [];
      const prim = all.filter(b => /composer-primary|button-composer/.test(String(b.className)));
      return prim.length ? prim : all;
    },
    isStopButton(b) {
      if (!b) return false;
      if (b.matches(this.STOP_TESTID)) return true;
      const i = this.iconOf(b);
      return /stop/i.test(i.href) || i.d.startsWith("M4.5 5.75") || this.STOP_LABEL.test((b.getAttribute("aria-label") || "").trim());
    },
    isSendButton(b) {
      if (!b || this.isStopButton(b)) return false;
      if (b.matches(this.SEND_TESTID)) return true;
      const i = this.iconOf(b);
      return /arrow-up|send/i.test(i.href) || i.d.startsWith("M9.33467 16.66") || this.SEND_LABEL.test((b.getAttribute("aria-label") || "").trim());
    },
    stopButton() {
      const old = document.querySelector(this.STOP_TESTID);
      if (old && !old.closest("#chatkit-pro-host, #chatkit-pro-queue")) return old;
      return this.composerButtons().find(b => this.isStopButton(b)) || null;
    },
    sendButton() {
      const old = [...document.querySelectorAll(this.SEND_TESTID)].find(b => !b.closest("#chatkit-pro-host, #chatkit-pro-queue"));
      return old || this.composerButtons().find(b => this.isSendButton(b)) || null;
    },
    // ChatGPT właśnie pisze odpowiedź?
    generating() { return !!(this.stopButton() || document.querySelector(this.STREAM_SEL)); },

    composerText() {
      const c = this.composer();
      return c ? (c.tagName === "TEXTAREA" ? c.value : c.innerText) : "";
    }
  };
})();
