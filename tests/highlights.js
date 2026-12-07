// 1.6.0: zakreślenia z adnotacjami (src/highlights.js) — zakotwiczenie w tekście, malowanie przez CSS.highlights (atrapa w jsdom).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });
const CID = "11111111-2222-3333-4444-555555555555";
const P1 = "Ala ma kota. Kot ma Alę.", P2 = "Druga linia z <b>pogrubieniem</b> i kot ma Alę.";
const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><head><title>Mój czat - ChatGPT</title></head><body><nav></nav><main>
  <div data-message-id="m1" data-message-author-role="user"><p>Pytanie o kota</p></div>
  <div data-message-id="m2" data-message-author-role="assistant"><h4 class="sr-only">ChatGPT powiedział:</h4><p id="p1">${P1}</p><p id="p2">${P2}</p></div>
  </main><form><textarea id="prompt-textarea"></textarea></form></body></html>`,
  { url: "https://chatgpt.com/c/" + CID, runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
// atrapa CSS Custom Highlight API (jsdom jej nie ma)
w.Highlight = class { constructor(...r) { this.ranges = r; } };
w.CSS = { highlights: new Map() };
const storage = { welcomeSeen: 1 };
// od 1.9.0 dane czatów są per konto: S.x = storage["a.<konto>.x"]
const S = new Proxy({}, { get: (_, k) => storage[(w.CK && w.CK.store && w.CK.store.k(k)) || k] });
w.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.6.0" }), sendMessage: async () => ({ ok: true }), onMessage: { addListener() {} } },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))), remove: async k => { delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.confirm = () => true; w.TextEncoder = TextEncoder;
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK, HL = () => w.CK.highlights;
const select = (n1, o1, n2, o2) => { const r = d.createRange(); r.setStart(n1, o1); r.setEnd(n2, o2); const s = d.getSelection(); s.removeAllRanges(); s.addRange(r); return r; };
const reg = name => w.CSS.highlights.get(name);
const txt = id => d.getElementById(id);

(async () => {
  await CK.ready; await sleep(100);
  assert(HL() && HL().supported(), "CSS Custom Highlight API wykryte");
  // 1) zakreślenie drugiego „kot ma Alę” (w akapicie 2 — tekst powtarza się w akapicie 1)
  let t2 = txt("p2").lastChild; // " i kot ma Alę."
  let i = t2.nodeValue.indexOf("kot ma Alę");
  select(t2, i, t2, i + "kot ma Alę".length);
  const h = await HL().fromSelection("green");
  assert(h && h.q === "kotmaAlę" && h.color === "green" && h.msg === "m2" && h.conv === CID && h.convTitle === "Mój czat", "zakreślenie zapisane (tekst bez spacji, kolor, wiadomość, czat, tytuł)");
  assert(h.pre.endsWith("pogrubieniemi") && h.suf === ".", "zapisane otoczenie przed/po (rozróżnia powtórzenia)");
  assert(S.highlights && S.highlights.length === 1 && d.getSelection().isCollapsed, "zapis w chrome.storage, zaznaczenie zdjęte");
  let r = reg("ckp-hl-green") && reg("ckp-hl-green").ranges[0];
  assert(r && r.toString() === "kot ma Alę" && txt("p2").contains(r.startContainer), "malowane w akapicie 2, nie w pierwszym wystąpieniu");
  assert(!txt("p1").innerHTML.includes("<") && txt("p2").innerHTML === P2, "drzewo DOM ChatGPT nietknięte (bez <mark>)");
  // 2) przez kilka elementów (tekst + <b>)
  const tA = txt("p2").firstChild, tB = txt("p2").lastChild;
  select(tA, tA.nodeValue.indexOf("z "), tB, 2);
  const h2 = await HL().fromSelection("blue");
  r = reg("ckp-hl-blue") && reg("ckp-hl-blue").ranges[0];
  assert(h2 && r && r.toString() === "z pogrubieniem i", "zakreślenie przez kilka elementów: " + (r && r.toString()));
  // 3) ChatGPT przerysowuje odpowiedź (nowe węzły tekstu) → zakotwiczenie wraca
  txt("p2").innerHTML = P2; HL().apply();
  r = reg("ckp-hl-green").ranges[0];
  assert(r.toString() === "kot ma Alę" && r.startContainer.isConnected && txt("p2").contains(r.startContainer), "po przerysowaniu: zakreślenie wraca na nowe węzły");
  // 4) adnotacja → podkreślenie, trafienie kliknięciem, dymek
  await HL().update(h.id, { note: "ważne!" });
  assert(reg("ckp-hl-note") && reg("ckp-hl-note").ranges.length === 1 && S.highlights.find(x => x.id === h.id).note === "ważne!", "adnotacja zapisana i oznaczona (podkreślenie)");
  r = reg("ckp-hl-green").ranges[0];
  assert(HL().hitAt(r.startContainer, r.startOffset + 2)?.id === h.id && !HL().hitAt(txt("p1").firstChild, 1), "kliknięcie w zakreślenie trafia we właściwe");
  HL().openPop(HL().get(h.id), 100, 100);
  const pop = d.getElementById("chatkit-pro-hl").shadowRoot.querySelector(".pop");
  assert(pop.classList.contains("on") && pop.textContent.includes("ważne!") && pop.querySelectorAll(".dot").length === 4, "dymek: adnotacja + 4 kolory");
  pop.querySelectorAll(".dot")[3].click(); await sleep(50);
  assert(HL().get(h.id).color === "pink" && reg("ckp-hl-pink"), "zmiana koloru z dymka");
  // 5) zaznaczenie przez dwie wiadomości → odmowa
  select(d.querySelector('[data-message-id="m1"] p').firstChild, 0, txt("p1").firstChild, 3);
  assert((await HL().fromSelection("yellow")) === null && S.highlights.length === 2, "zaznaczenie przez dwie wiadomości: nic nie zapisuje");
  // 6) zmieniony tekst → zakreślenie się nie maluje (nie zgaduje)
  txt("p2").innerHTML = "Zupełnie inna treść."; HL().apply();
  assert(!reg("ckp-hl-pink") && !reg("ckp-hl-blue"), "tekst się zmienił → nie maluje w złym miejscu");
  txt("p2").innerHTML = P2; HL().apply();
  // 7) widoki: minimapa (notatki) i menedżer
  CK.ui.switchTab("notes"); await sleep(50);
  const pr = d.getElementById("chatkit-pro-host").shadowRoot;
  const sel = [...pr.querySelectorAll("select")].find(s => s.querySelector('option[value="hl"]'));
  assert(sel && sel.querySelector('option[value="hl"]').textContent.includes("(2)"), "menedżer: widok „Zakreślenia (2)”");
  sel.value = "hl"; sel.dispatchEvent(new w.Event("change", { bubbles: true })); await sleep(50);
  assert(pr.textContent.includes("„z pogrubieniem i”") && pr.textContent.includes("ważne!"), "menedżer: cytaty i adnotacje");
  // 8) eksport/import JSON z zakreśleniami
  const exp = { app: "ChatKit Pro", type: "notes", highlights: [...S.highlights, { id: "hlX", conv: CID, msg: "m2", q: "Alamakota", pre: "", suf: ".", text: "Ala ma kota", color: "yellow", note: "", added: 9 }] };
  const n = await CK.notes.importJson({ text: async () => JSON.stringify(exp) }); await sleep(150); // malowanie po zmianie danych (applySoon)
  assert(n === 1 && S.highlights.length === 3 && reg("ckp-hl-yellow") && reg("ckp-hl-yellow").ranges[0].toString() === "Ala ma kota", "import: nowe zakreślenie dopisane i namalowane, bez duplikatów");
  // 9) usunięcie i wyłączenie w ustawieniach
  await HL().remove("hlX");
  assert(!reg("ckp-hl-yellow") && S.highlights.length === 2, "usunięcie zdejmuje kolor");
  CK.store.data.settings.highlights = false; await CK.store.save("settings"); HL().apply();
  assert(![...w.CSS.highlights.keys()].length, "wyłączone w ustawieniach: nic nie maluje");
  console.log(fails ? "HIGHLIGHTS: FAIL" : "HIGHLIGHTS: OK");
  w.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
