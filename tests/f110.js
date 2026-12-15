// 1.10.0: kalendarz czatów (src/f110.js) + dni pisania w indeksie (src/search.js).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });
const CID = "11111111-2222-3333-4444-555555555555";
const pad = n => String(n).padStart(2, "0");
const dk = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const ago = days => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - days); return d; };
const sec = d => d.getTime() / 1000;

const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><body><nav></nav><main>
  <div data-message-id="m1" data-message-author-role="user">Pytanie</div></main>
  <form><textarea id="prompt-textarea"></textarea><button data-testid="send-button" id="send">↑</button></form></body></html>`,
  { url: "https://chatgpt.com/c/" + CID, runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const storage = { welcomeSeen: 1, gui18Seen: 1, settings: { lang: "pl" } };
const LIST = [
  { id: CID, title: "Czat otwarty", create_time: sec(ago(3)), update_time: sec(ago(0)) },
  { id: "c-approx", title: "Stary czat", create_time: sec(ago(40)), update_time: sec(ago(5)) },
  { id: "c-index", title: "Zaindeksowany", create_time: sec(ago(10)), update_time: sec(ago(2)) }
];
w.fetch = async url => {
  url = String(url);
  if (url.includes("/api/auth/session")) return { ok: true, status: 200, json: async () => ({ accessToken: "T", user: { id: "u1" } }) };
  if (url.includes("/backend-api/conversations?")) return { ok: true, status: 200, json: async () => ({ items: url.includes("offset=0") && !url.includes("is_archived") ? LIST : [], total: url.includes("is_archived") ? 0 : 3 }) };
  return { ok: false, status: 404, json: async () => ({}) };
};
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.10.0" }), sendMessage: async () => ({ ok: true }), onMessage: { addListener() {} }, getURL: x => x },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))), remove: async ks => { for (const k of [].concat(ks)) delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.confirm = () => true; w.TextEncoder = TextEncoder;
w.Element.prototype.scrollIntoView = function () {};
w.Element.prototype.animate = () => ({});
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK;

(async () => {
  await CK.ready; await sleep(300);
  await CK.getToken().catch(() => {}); await sleep(100);
  assert(CK.store.acctOk && CK.store.acct, "konto rozpoznane z sesji");
  assert(manifest.content_scripts[0].js.includes("src/f110.js") && manifest.content_scripts[0].js.includes("src/i18n-110.js"), "manifest ładuje f110.js i i18n-110.js");

  // --- dni z wiadomości: tylko Twoje, wg dnia lokalnego, z liczbą
  const D = CK.search.daysOf([
    { role: "user", time: sec(ago(3)) }, { role: "assistant", time: sec(ago(3)) }, { role: "user", time: sec(ago(3)) },
    { role: "user", time: sec(ago(1)) }, { role: "assistant", time: sec(ago(9)) }, { role: "user", time: null }]);
  assert(JSON.stringify(D) === JSON.stringify({ [dk(ago(3))]: 2, [dk(ago(1))]: 1 }), "daysOf: tylko wiadomości użytkownika, liczba na dzień, bez odpowiedzi i bez braków czasu");

  // --- otwarta rozmowa (CK.emitConv, to samo co minimapa) → pełna historia dni
  const conv = { conversation_id: CID, current_node: "n3", mapping: {
    n0: { message: null, parent: null },
    n1: { parent: "n0", message: { id: "m1", author: { role: "user" }, content: { content_type: "text", parts: ["a"] }, create_time: sec(ago(3)) } },
    n2: { parent: "n1", message: { id: "m2", author: { role: "assistant" }, content: { content_type: "text", parts: ["b"] }, create_time: sec(ago(3)) } },
    n3: { parent: "n2", message: { id: "m3", author: { role: "user" }, content: { content_type: "text", parts: ["c"] }, create_time: sec(ago(1)) } } } };
  CK.emitConv(conv, CID); await sleep(800);
  const key = "a." + CK.store.acct + ".calDays";
  const saved = storage[key] && storage[key][CID];
  assert(saved && saved.f === 1 && saved.d[dk(ago(3))] === 1 && saved.d[dk(ago(1))] === 1, "otwarty czat → dni zapisane per konto (a.<konto>.calDays), oznaczone jako pełne");

  // --- koniec odpowiedzi → dziś +1
  const gen = b => { const s = d.getElementById("stopb"); if (b && !s) { const x = d.createElement("button"); x.id = "stopb"; x.setAttribute("data-testid", "stop-button"); d.querySelector("form").append(x); } if (!b && s) s.remove(); };
  gen(true); CK.answerWatch.tick(); gen(false); CK.answerWatch.tick(); await sleep(CK.answerWatch.QUIET_MS + 100); CK.answerWatch.tick(); await sleep(800);
  assert(storage[key][CID].d[dk(new Date())] === 1, "koniec odpowiedzi → dzisiejszy dzień dopisany do czatu");
  CK.emitConv(conv, CID); await sleep(800);
  assert(storage[key][CID].d[dk(new Date())] === 1, "ponowne pobranie rozmowy nie kasuje dnia dopisanego na bieżąco");
  // zgłoszenie 14.12: rozmowa pobrana PRZED końcem odpowiedzi + koniec odpowiedzi = ta sama wiadomość liczona 2×
  const today = sec(new Date());
  conv.mapping.n4 = { parent: "n3", message: { id: "m4", author: { role: "assistant" }, content: { content_type: "text", parts: ["d"] }, create_time: today } };
  conv.mapping.n5 = { parent: "n4", message: { id: "m5", author: { role: "user" }, content: { content_type: "text", parts: ["test"] }, create_time: today } };
  conv.current_node = "n5";
  const u = d.createElement("div"); u.setAttribute("data-message-id", "m5"); u.setAttribute("data-message-author-role", "user"); d.querySelector("main").append(u);
  CK.emitConv(conv, CID); await sleep(800);
  gen(true); CK.answerWatch.tick(); gen(false); CK.answerWatch.tick(); await sleep(CK.answerWatch.QUIET_MS + 100); CK.answerWatch.tick(); await sleep(800);
  assert(storage[key][CID].d[dk(new Date())] === 1, "wiadomość już policzona z pobranej rozmowy nie jest liczona drugi raz po końcu odpowiedzi");
  const u2 = d.createElement("div"); u2.setAttribute("data-message-id", "m7"); u2.setAttribute("data-message-author-role", "user"); d.querySelector("main").append(u2);
  gen(true); CK.answerWatch.tick(); gen(false); CK.answerWatch.tick(); await sleep(CK.answerWatch.QUIET_MS + 100); CK.answerWatch.tick(); await sleep(50);
  CK.answerWatch.tick(); await sleep(800);
  assert(storage[key][CID].d[dk(new Date())] === 2, "nowa wiadomość (jeszcze nie w pobranej rozmowie) → +1, tylko raz");

  // --- model: zaczęte / pisane / tylko „ostatnio aktywny”
  CK.search.days = async () => new Map([["c-index", { [dk(ago(2))]: 4, [dk(ago(7))]: 1 }]]);
  const items = LIST.map(c => ({ key: c.id, title: c.title, date: c.update_time, created: c.create_time }));
  const M = await CK.calendar.model(items);
  assert((M.started.get(dk(ago(3))) || []).some(c => c.key === CID) && (M.started.get(dk(ago(40))) || []).some(c => c.key === "c-approx"), "zaczęte = dzień create_time");
  const wi = k => (M.wrote.get(k) || []);
  assert(wi(dk(ago(7))).some(x => x.c.key === "c-index" && x.n === 1 && !x.approx) && wi(dk(ago(2))).some(x => x.c.key === "c-index" && x.n === 4), "pisane z indeksu: wszystkie dni z liczbą wiadomości");
  assert(wi(dk(ago(5))).some(x => x.c.key === "c-approx" && x.approx), "czat bez historii dni → tylko „ostatnio aktywny” (~)");
  assert(!wi(dk(ago(0))).some(x => x.c.key === "c-index" && x.approx), "czat z historią dni nie dostaje przybliżonego dnia");
  assert(M.full === 2 && M.total === 3, "licznik pełnej historii: 2 z 3");

  // --- widok: zakładka, siatka, wybór dnia, zaznaczanie
  const root = d.getElementById("chatkit-pro-host").shadowRoot;
  await CK.ui.ensureChats(); await sleep(100);
  LIST.push({ id: "c-new", title: "Nowy dzisiejszy", create_time: sec(new Date()), update_time: sec(new Date()) }); // czat założony po wczytaniu listy
  CK.ui.open(); CK.ui.switchTab("calendar"); await sleep(900);
  assert([...root.querySelectorAll(".cal-row")].some(r => r.dataset.key === "c-new"), "czat założony dziś (jeszcze nie na zapamiętanej liście) pojawia się w kalendarzu (poprawka 14.12)");
  const tabBtn = root.querySelector('#rail [data-g="calendar"]'); // od 14.12: własna pozycja w menu
  assert(tabBtn, "zakładka 📅 Kalendarz w panelu");
  const cells = root.querySelectorAll(".cal-d");
  assert(cells.length >= 28 && cells.length % 7 === 0 && root.querySelectorAll(".cal-wd").length === 7, "siatka miesiąca: pełne tygodnie + 7 nazw dni");
  assert(root.querySelectorAll(".cal-year i").length >= 365, "pasek roku: ostatnie 53 tygodnie");
  assert(root.querySelector(".cal-d.today.sel"), "domyślnie wybrany dzisiejszy dzień");
  const strip = [...root.querySelectorAll(".cal-year i")];
  const want = parseInt(dk(ago(2)).slice(8), 10);
  strip[strip.length - 1 - 2].click(); await sleep(50);
  const selCell = root.querySelector(".cal-d.sel b");
  assert(selCell && +selCell.textContent === want, "klik w pasku roku → wybór dnia w siatce");
  const rows = [...root.querySelectorAll(".cal-row")];
  assert(rows.some(r => r.dataset.key === "c-index" && r.textContent.includes("4")), "lista „Pisane tego dnia” z liczbą wiadomości");
  const h = root.querySelector(".pane h3").textContent;
  assert(/^[A-ZŁŚŻŹĆŃÓĘĄ]/.test(h) && h === h.charAt(0) + h.slice(1).toLowerCase(), "nagłówek dnia: wielka tylko pierwsza litera (" + h + ")");
  const selBtn = [...root.querySelectorAll("button")].find(b => b.textContent.includes("Zaznacz na liście"));
  selBtn.click(); await sleep(100);
  assert(CK.ui.sel.chats.has("c-index"), "„Zaznacz na liście” zaznacza czaty dnia na liście Czaty");
  CK.ui.switchTab("calendar"); await sleep(400);
  const prevTtl = root.querySelector(".cal-top .ttl").textContent;
  [...root.querySelectorAll(".cal-top button")][0].click(); await sleep(50);
  assert(root.querySelector(".cal-top .ttl").textContent !== prevTtl, "‹ poprzedni miesiąc");

  // poprawka 14.12 (3): otwarty kalendarz odświeża się sam, gdy piszesz w czacie
  [...root.querySelectorAll(".cal-top button")].find(x => x.textContent === "Dziś").click(); await sleep(100);
  const rowTxt = () => { const r = [...root.querySelectorAll(".cal-row")].find(x => x.dataset.key === CID); return r ? r.textContent : ""; };
  const before = rowTxt();
  const nu = d.createElement("div"); nu.setAttribute("data-message-id", "m-live-1"); nu.setAttribute("data-message-author-role", "user"); d.querySelector("main").append(nu);
  gen(true); CK.answerWatch.tick(); gen(false); CK.answerWatch.tick(); await sleep(CK.answerWatch.QUIET_MS + 100); CK.answerWatch.tick();
  await sleep(1500);
  assert(before && rowTxt() !== before && root.querySelector(".cal-d.today.sel"), "kalendarz sam pokazuje nową wiadomość, bez przełączania zakładek (" + before.slice(-14) + " → " + rowTxt().slice(-14) + ")");

  console.log(fails ? `F110: ${fails} błędów` : "F110: OK");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
