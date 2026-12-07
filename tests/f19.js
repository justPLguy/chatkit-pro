// 1.9.0: dźwięk po odpowiedzi, zwijanie, Enter = nowa linia, ↑/↓ historia, długość rozmowy + „Kontynuuj w nowym czacie” (src/f19.js).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });
const CID = "11111111-2222-3333-4444-555555555555";

const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><body><nav></nav><main>
  <div data-message-id="m1" data-message-author-role="user">Pytanie</div>
  <div data-message-id="m2" data-message-author-role="assistant">Bardzo długa odpowiedź</div></main>
  <form><textarea id="prompt-textarea"></textarea><button data-testid="send-button" id="send">↑</button></form></body></html>`,
  { url: "https://chatgpt.com/c/" + CID, runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const storage = { welcomeSeen: 1, gui18Seen: 1, settings: { lang: "pl", queue: true },
  history: [{ id: "h1", text: "drugi prompt", at: 2, n: 1 }, { id: "h2", text: "pierwszy prompt", at: 1, n: 1 }] };
w.fetch = async url => String(url).includes("/api/auth/session") ? { ok: true, status: 200, json: async () => ({ accessToken: "T", user: { id: "u1" } }) } : { ok: false, status: 404, json: async () => ({}) };
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.9.0" }), sendMessage: async () => ({ ok: true }), onMessage: { addListener() {} }, getURL: x => x },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))), remove: async ks => { for (const k of [].concat(ks)) delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.confirm = () => true; w.TextEncoder = TextEncoder;
w.Element.prototype.scrollIntoView = function () { this.__scrolled = (this.__scrolled || 0) + 1; };
w.Element.prototype.animate = () => ({});
// WebAudio: liczymy zagrane dźwięki
let tones = 0;
w.AudioContext = class { constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; }
  resume() { return Promise.resolve(); }
  createOscillator() { return { type: "", frequency: {}, connect() {}, start() { tones++; }, stop() {} }; }
  createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } };
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK;
const ta = d.getElementById("prompt-textarea");
let sends = 0; d.getElementById("send").addEventListener("click", () => sends++);
const setVal = v => { ta.value = v; };
const key = (k, o = {}) => { const e = new w.KeyboardEvent("keydown", { key: k, code: k, bubbles: true, cancelable: true, ...o }); ta.dispatchEvent(e); return e; };
let S;

(async () => {
  await CK.ready; await sleep(300); S = CK.store.data.settings;
  assert(CK.store.data.settings.doneSound === "off" && S.enterNewline === false && S.arrowHistory === false && S.collapseBtn === true && S.ctxBar === true,
    "domyślnie: dźwięk wył., Enter i strzałki bez zmian, przycisk zwijania i długość rozmowy wł.");

  // --- 1) dźwięk po zakończeniu odpowiedzi
  const gen = (b) => { const s = d.getElementById("stopb"); if (b && !s) { const x = d.createElement("button"); x.id = "stopb"; x.setAttribute("data-testid", "stop-button"); d.querySelector("form").append(x); } if (!b && s) s.remove(); };
  const answer = async () => { gen(true); CK.answerWatch.tick(); gen(false); CK.answerWatch.tick(); await sleep(CK.answerWatch.QUIET_MS + 100); CK.answerWatch.tick(); };
  await answer();
  assert(tones === 0, "dźwięk wyłączony → cisza");
  S.doneSound = "always"; await answer();
  assert(tones === 2 && CK.sound.played === 1, "„zawsze” → dźwięk po zakończeniu odpowiedzi (dwa tony)");
  CK.answerWatch.tick(); await sleep(50); CK.answerWatch.tick();
  assert(CK.sound.played === 1, "bez nowej odpowiedzi nie gra drugi raz");
  S.doneSound = "bg"; d.hasFocus = () => true; await answer();
  assert(CK.sound.played === 1, "„gdy karta w tle” + karta aktywna → cisza");
  d.hasFocus = () => false; await answer();
  assert(CK.sound.played === 2, "„gdy karta w tle” + karta w tle → dźwięk");
  S.doneSound = "off";

  // --- 2) zwijanie
  CK.fold.fold("m2");
  const m2 = d.querySelector('[data-message-id="m2"]');
  assert(m2.getAttribute("data-ck-fold") === "1" && CK.fold.isFolded("m2"), "zwiń: odpowiedź zwinięta (atrybut, bez zmian w treści)");
  m2.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  assert(!m2.hasAttribute("data-ck-fold"), "klik w zwiniętą odpowiedź rozwija ją");
  CK.fold.fold("m2"); await CK.dom.scrollToMessage("m2");
  assert(!m2.hasAttribute("data-ck-fold") && m2.__scrolled, "minimapa (przewinięcie do wiadomości) rozwija zwiniętą odpowiedź");
  CK.fold.fold("m2"); S.collapseBtn = false; CK.fold.apply();
  assert(!m2.hasAttribute("data-ck-fold"), "wyłączenie opcji zdejmuje zwinięcia");
  S.collapseBtn = true; CK.fold.expandAll();

  // --- 3) Enter = nowa linia
  setVal("abc"); let e = key("Enter");
  assert(!e.defaultPrevented && sends === 0, "opcja wyłączona → Enter działa jak w ChatGPT (wtyczka nie przechwytuje)");
  S.enterNewline = true;
  setVal("abc"); ta.selectionStart = ta.selectionEnd = 3; e = key("Enter");
  assert(e.defaultPrevented && ta.value === "abc\n" && sends === 0, "Enter → nowa linia, nic nie wysłane");
  setVal("abc"); e = key("Enter", { isComposing: true });
  assert(!e.defaultPrevented && ta.value === "abc", "IME (isComposing) → Enter nietknięty");
  setVal("abc"); e = key("Enter", { shiftKey: true });
  assert(!e.defaultPrevented, "Shift+Enter → jak zawsze");
  setVal("wyślij to"); e = key("Enter", { ctrlKey: true });
  assert(e.defaultPrevented && sends === 1, "Ctrl+Enter → wysyła (klik „Wyślij”)");
  setVal("na później"); gen(true); e = key("Enter");
  assert(ta.value === "na później\n" && CK.queue.items.length === 0, "gdy ChatGPT pisze, zwykły Enter to nowa linia (nie trafia do kolejki)");
  setVal("do kolejki"); e = key("Enter", { metaKey: true });
  assert(CK.queue.items.length === 1 && CK.queue.items[0].text === "do kolejki" && ta.value === "", "gdy ChatGPT pisze, Cmd/Ctrl+Enter → do kolejki");
  CK.queue.clear ? CK.queue.clear() : null; gen(false); S.enterNewline = false;

  // --- 4) ↑/↓ historia promptów
  setVal(""); e = key("ArrowUp");
  assert(!e.defaultPrevented && ta.value === "", "opcja wyłączona → strzałki bez zmian");
  S.arrowHistory = true; CK.store.data.history = [{ id: "h1", text: "drugi prompt", at: 2, n: 1 }, { id: "h2", text: "pierwszy prompt", at: 1, n: 1 }];
  setVal(""); key("ArrowUp");
  assert(ta.value === "drugi prompt", "↑ w pustym polu → ostatni prompt");
  key("ArrowUp"); assert(ta.value === "pierwszy prompt", "↑ jeszcze raz → wcześniejszy");
  e = key("ArrowUp"); assert(ta.value === "pierwszy prompt" && e.defaultPrevented, "na końcu historii zostaje najstarszy");
  key("ArrowDown"); assert(ta.value === "drugi prompt", "↓ → następny");
  key("ArrowDown"); assert(ta.value === "", "↓ za najnowszym → puste pole");
  setVal("mój tekst"); e = key("ArrowUp");
  assert(!e.defaultPrevented && ta.value === "mój tekst", "w polu jest tekst → strzałki działają normalnie");
  S.arrowHistory = false;

  // --- 5) długość rozmowy + kontynuuj w nowym czacie
  CK.composerCount.boxOf = () => ({ left: 10, top: 500, right: 610, width: 600, height: 50 });
  const mk = (id, role, text, parent) => ({ id, parent, message: { id, author: { role }, content: { content_type: "text", parts: [text] } } });
  const conv = { conversation_id: CID, title: "Długi czat", current_node: "b", mapping: { a: mk("a", "user", "Pytanie ".repeat(10), null), b: mk("b", "assistant", "x".repeat(140000), "a") } };
  CK.emitConv(conv, CID); CK.ctxBar.update();
  const cr = d.getElementById("chatkit-pro-ctx").shadowRoot, bar = cr.querySelector(".b");
  const txt = () => cr.querySelector(".tx").textContent;
  assert(bar.style.display === "flex" && /35\D?0\d\d/.test(txt()) && /· 4 /.test(txt()), "pasek: ~tokeny i liczba wiadomości z rozmowy + z ekranu (" + txt() + ")");
  // nowa odpowiedź po pobraniu rozmowy → licznik rośnie bez odświeżania strony i bez zapytań
  const before = txt();
  const nm = d.createElement("div"); nm.setAttribute("data-message-id", "m9"); nm.setAttribute("data-message-author-role", "assistant"); nm.textContent = "y".repeat(4000);
  d.querySelector("main").append(nm); CK.ctxBar.update();
  assert(txt() !== before && /36\D?0\d\d/.test(txt()) && /· 5 /.test(txt()), "nowa wiadomość na ekranie → licznik od razu wyższy (" + txt() + ")");
  // menu ChatGPT otwarte → pasek schowany, zamknięte → wraca
  const menu = d.createElement("div"); menu.setAttribute("role", "menu"); menu.getClientRects = () => [1]; d.body.append(menu); CK.ctxBar.update();
  assert(bar.style.display === "none", "otwarte menu ChatGPT → pasek schowany (nie zasłania opcji)");
  menu.remove(); CK.ctxBar.update();
  assert(bar.style.display === "flex", "menu zamknięte → pasek wraca");
  assert(bar.classList.contains("btn") && cr.querySelector("button").textContent.includes(CK.t("n19.cont")), "długa rozmowa → przycisk „Kontynuuj w nowym czacie”");
  let went = null; CK.f19go = u => { went = u; };
  const realUi = CK.ui; CK.ui = { modal: async () => "all", el: realUi.el, close() {} };
  const ok = await CK.ctxBar.continueInNew();
  CK.ui = realUi;
  const carry = JSON.parse(w.sessionStorage.getItem("ckp.carry") || "null");
  assert(ok && went === "/" && carry && carry.text.includes("Długi czat") && carry.text.length < 45000, "kontynuuj: kontekst przygotowany (z limitem) i przejście do nowego czatu");
  w.history.pushState({}, "", "/"); setVal("");
  assert(await CK.ctxBar.carryIn() && ta.value.includes("Długi czat") && sends === 1 && !w.sessionStorage.getItem("ckp.carry"), "nowy czat: kontekst wstawiony do pola, NIC nie wysłane");
  // przycisk zwijania: kursor nad TEKSTEM odpowiedzi, gdy element z ID nie obejmuje tekstu (układ prawdziwego ChatGPT)
  const sec = d.createElement("section"); sec.innerHTML = '<h4 class="sr-only" data-conversation-role="assistant">ChatGPT</h4><div data-chatgpt-search-message-ids="mz"></div><div class="md"><p id="ptxt">Długi tekst</p></div>';
  d.querySelector("main").append(sec); await sleep(900);
  d.getElementById("ptxt").dispatchEvent(new w.MouseEvent("mousemove", { bubbles: true })); await sleep(50);
  assert(CK.foldDebug().podKursorem === "mz", "kursor nad tekstem odpowiedzi → wtyczka wie, nad którą odpowiedzią jest (" + CK.foldDebug().podKursorem + ")");
  S.ctxBar = false; CK.ctxBar.update();
  assert(bar.style.display === "none", "wyłączenie opcji chowa pasek");

  console.log(fails ? "F19: FAIL" : "F19: OK");
  setTimeout(() => process.exit(process.exitCode || 0), 50);
})().catch(e => { console.error(e); process.exit(1); });
