// 1.6.0: kolejka wiadomości i łańcuchy promptów (src/queue.js) na atrapie pola ChatGPT.
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });
const CID = "11111111-2222-3333-4444-555555555555", CID2 = "99999999-2222-3333-4444-555555555555";

const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><body><nav></nav><main></main>
  <form><textarea id="prompt-textarea"></textarea><button type="button" class="size-token-button-composer bg-composer-primary" aria-label="Xyz"><svg><path d="M9.33467 16.6663V4.93978L4.6374 9.63704"></path></svg></button></form></body></html>`,
  { url: "https://chatgpt.com/c/" + CID, runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const storage = { welcomeSeen: 1 };
w.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.6.0" }), sendMessage: async () => ({ ok: true }), onMessage: { addListener() {} } },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))), remove: async k => { delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.confirm = () => true; w.TextEncoder = TextEncoder;
w.prompt = () => "Z kolejki";

// atrapa ChatGPT: wysłanie = zapis tekstu, wyczyszczenie pola, „Stop” przez answerMs
const sent = [], ta = d.getElementById("prompt-textarea"), btn = d.querySelector("form button");
let answerMs = 600, chatgptEnter = 0;
const startAnswer = () => {
  sent.push(ta.value); ta.value = "";
  const stop = d.createElement("button"); stop.className = "size-token-button-composer bg-composer-primary"; stop.setAttribute("aria-label", "Qwe");
  stop.innerHTML = '<svg><path d="M4.5 5.75C4.5 5.05964 5.05964 4.5 5.75 4.5H14.25"></path></svg>'; d.querySelector("form").append(stop); btn.remove();
  setTimeout(() => { stop.remove(); d.querySelector("form").append(btn); }, answerMs);
};
btn.addEventListener("click", () => { if (ta.value.trim()) startAnswer(); });
ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { chatgptEnter++; if (!d.querySelector('[aria-label="Qwe"]') && ta.value.trim()) startAnswer(); } });
const type = s => { ta.value = s; ta.dispatchEvent(new w.Event("input", { bubbles: true })); };
const enter = (o = {}) => ta.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...o }));
const waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (!fn() && Date.now() - t0 < ms) await sleep(100); return fn(); };

for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK;
const qbox = () => d.getElementById("chatkit-pro-queue")?.shadowRoot.querySelector(".q");

(async () => {
  await CK.ready; await sleep(200);
  // 1) ChatGPT odpowiada → Enter trafia do kolejki, a nie do ChatGPT
  type("Pierwsza"); enter(); await waitFor(() => sent.length === 1);
  await waitFor(() => !CK.dom.generating(), 3000);
  answerMs = 2500;
  type("Druga"); enter(); await sleep(50);
  assert(CK.dom.generating() && sent.length === 2, "przycisk „Zatrzymaj” rozpoznany po ikonie (bez data-testid, opis w nieznanym języku)");
  // opisy w różnych językach i stary data-testid
  const mk = (label, dd) => { const b = d.createElement("button"); b.setAttribute("aria-label", label); if (dd) b.innerHTML = '<svg><path d="' + dd + '"></path></svg>'; return b; };
  assert(CK.dom.isStopButton(mk("Zatrzymaj")) && CK.dom.isStopButton(mk("Stop streaming")) && CK.dom.isStopButton(mk("停止")) && !CK.dom.isStopButton(mk("Rozpocznij rozmowę głosową")),
    "„Zatrzymaj” po opisie (pl/en/ja), przycisk głosowy to nie Stop");
  assert(CK.dom.isSendButton(mk("Wyślij")) && CK.dom.isSendButton(mk("Send prompt")) && CK.dom.isSendButton(mk("?", "M9.33467 16.6663V4")) && !CK.dom.isSendButton(mk("Zatrzymaj")),
    "„Wyślij” po opisie albo ikonie strzałki");
  const before = chatgptEnter;
  type("Trzecia"); enter(); await sleep(50);
  assert(CK.queue.items.length === 1 && CK.queue.items[0].text === "Trzecia" && ta.value === "" && chatgptEnter === before,
    "Enter w trakcie odpowiedzi: tekst w kolejce, pole wyczyszczone, ChatGPT nie dostaje Entera");
  assert(qbox() && qbox().classList.contains("on") && qbox().textContent.includes("Trzecia"), "widżet kolejki nad polem wiadomości");
  assert(JSON.parse(w.sessionStorage.getItem("ckp.queue")).items.length === 1, "kolejka zapisana w tej karcie (sessionStorage)");
  // Ctrl+Shift+Enter — zawsze do kolejki
  type("Czwarta"); enter({ ctrlKey: true, shiftKey: true }); await sleep(50);
  assert(CK.queue.items.map(i => i.text).join("|") === "Trzecia|Czwarta", "Ctrl+Shift+Enter dodaje do kolejki");
  // edycja i kolejność
  CK.queue.move(CK.queue.items[1].id, -1);
  CK.queue.edit(CK.queue.items[0].id, "Czwarta (zmieniona)");
  assert(CK.queue.items.map(i => i.text).join("|") === "Czwarta (zmieniona)|Trzecia", "zmiana kolejności i edycja");
  // 2) po zakończeniu odpowiedzi wysyła następne, po jednym
  answerMs = 700;
  await waitFor(() => sent.length === 2, 9000);
  assert(sent[1] === "Druga", "bez kolejki: zwykłe wysłanie zostało (" + sent[1] + ")");
  await waitFor(() => sent.length === 3, 9000);
  assert(sent[2] === "Czwarta (zmieniona)" && CK.queue.items.length === 1, "po końcu odpowiedzi: pierwsza z kolejki wysłana, druga czeka");
  // 3) tekst w polu = nie nadpisuj, czekaj
  await waitFor(() => !CK.dom.generating(), 4000);
  type("piszę coś swojego"); await sleep(2600);
  assert(sent.length === 3 && CK.queueDebug().status === "typing", "gdy w polu jest Twój tekst — kolejka czeka");
  type(""); await waitFor(() => sent.length === 4, 6000);
  assert(sent[3] === "Trzecia" && CK.queue.items.length === 0 && !qbox().classList.contains("on"), "pole puste → wysyła; pusta kolejka znika");
  await waitFor(() => !CK.dom.generating(), 4000);
  // 4) pauza
  CK.queue.add(["P1", "P2"]); CK.queue.pause(); await sleep(2600);
  assert(sent.length === 4 && qbox().textContent.includes("Wstrzymana"), "pauza: nic nie wysyła");
  // 5) inny czat
  w.history.pushState({}, "", "/c/" + CID2); CK.queue.resume(); await sleep(2600);
  assert(sent.length === 4 && CK.queueDebug().status === "other", "inny czat: kolejka czeka (" + CK.queueDebug().status + ")");
  CK.queue.moveHere(); await waitFor(() => sent.length === 5, 6000);
  assert(sent[4] === "P1", "„Przenieś tutaj” → wysyła w tym czacie");
  CK.queue.clear();
  // 6) łańcuchy
  assert(CK.chains.splitSteps("Krok 1\n---\nKrok 2\n  ---  \n\nKrok 3\n---\n").join("|") === "Krok 1|Krok 2|Krok 3", "łańcuch: kroki oddzielone ---");
  await CK.chains.save({ name: "Test", steps: ["A", "B", "C"] });
  assert(storage.chains && storage.chains[0].name === "Test", "łańcuch zapisany w chrome.storage");
  await waitFor(() => !CK.dom.generating(), 4000);
  const n = await CK.chains.run(CK.chains.list()[0]);
  assert(n === 3 && CK.queue.items.length === 3 && storage.chains[0].uses === 1, "uruchomienie łańcucha = kroki w kolejce");
  await waitFor(() => sent.length === 8, 15000);
  assert(sent.slice(5).join("|") === "A|B|C", "łańcuch wysłany po kolei: " + sent.slice(5).join("|"));
  // zapis kolejki jako łańcuch
  CK.queue.add(["X", "Y"], { quiet: true }); CK.queue.pause(); await CK.chains.saveQueue();
  assert(CK.chains.list()[0].name === "Z kolejki" && CK.chains.list()[0].steps.join() === "X,Y", "💾 zapis kolejki jako łańcuch");
  CK.queue.clear();
  // 7) wyłączone w ustawieniach → Enter działa jak zwykle
  CK.store.data.settings.queue = false; await CK.store.save("settings");
  answerMs = 3000; type("Q1"); enter(); await sleep(50); type("Q2"); enter(); await sleep(50);
  assert(CK.queue.items.length === 0 && ta.value === "Q2", "kolejka wyłączona: Enter w trakcie odpowiedzi nic nie dodaje");
  // 8) historia promptów (history.js): wszystko, co naprawdę poszło do ChatGPT — i nic więcej
  await sleep(300);
  const hist = CK.history.list().map(h => h.text);
  assert(JSON.stringify([...new Set(sent)].sort()) === JSON.stringify([...hist].sort()),
    "historia = dokładnie wysłane wiadomości (Enter, kolejka, łańcuch; bez niewysłanych): " + hist.length);
  assert(hist[0] === sent[sent.length - 1] && storage.history && storage.history.length === hist.length, "historia: najnowsze na górze, zapis w chrome.storage");
  assert(!hist.includes("Q2") && !hist.includes("X"), "tekst wpisany w trakcie odpowiedzi / zostawiony w kolejce nie trafia do historii");
  await CK.history.add("Pierwsza", CID);
  assert(CK.history.list()[0].text === "Pierwsza" && CK.history.list()[0].n === 2 && CK.history.list().length === hist.length, "powtórzony tekst: na górę, ×2, bez duplikatu");
  const view = CK.history.view(CK.ui);
  assert(view.querySelectorAll(".card").length === hist.length && view.textContent.includes("×2"), "widok historii: karty z licznikiem");
  CK.store.data.settings.promptHistory = false; await CK.store.save("settings");
  assert((await CK.history.add("Nie zapisuj")) === null && !CK.history.list().some(h => h.text === "Nie zapisuj"), "historia wyłączona w ustawieniach: nic nie zapisuje");
  console.log(fails ? "QUEUE: FAIL" : "QUEUE: OK");
  w.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
