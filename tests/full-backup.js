// ChatKit Pro 1.10.0 — kopia całości: tylko nowe/zmienione, Stop zapisuje pobrane, przerwy w tle (ukryta karta).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><head></head><body><textarea id="prompt-textarea"></textarea></body></html>`,
  { url: "https://chatgpt.com/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
const now = Date.now() / 1000;
const chats = [
  { id: "c1", title: "Stary czat", update_time: now - 86400 * 100, create_time: now - 86400 * 120 },
  { id: "c2", title: "Nowy czat", update_time: now - 3600, create_time: now - 7200 },
  { id: "c3", title: "Średni czat", update_time: now - 86400 * 10, create_time: now - 86400 * 11 },
  { id: "c4", title: "Czwarty", update_time: now - 86400 * 20, create_time: now - 86400 * 21 },
  { id: "c5", title: "Piąty", update_time: now - 86400 * 30, create_time: now - 86400 * 31 }
];
const conv = id => ({ title: "Tytuł " + id, create_time: now - 100, update_time: now - 50, current_node: "m2", mapping: {
  root: { parent: null, message: null },
  m1: { parent: "root", message: { id: "m1", author: { role: "user" }, create_time: now - 100, content: { content_type: "text", parts: ["Pytanie " + id] }, recipient: "all" } },
  m2: { parent: "m1", message: { id: "m2", author: { role: "assistant" }, create_time: now - 50, content: { content_type: "text", parts: ["Odpowiedź"] }, recipient: "all" } } } });
const res = (obj, status = 200) => Promise.resolve({ ok: status < 300, status, json: async () => obj, headers: { get: () => null } });
let convCalls = 0;
w.fetch = (url, opts = {}) => {
  url = String(url);
  if (url.includes("/api/auth/session")) return res({ accessToken: "TOKEN", user: { id: "u1" }, account: { id: "acc1" } });
  if (url.includes("/backend-api/conversations")) return res({ items: url.includes("offset=0") && !url.includes("is_archived") ? chats : [], total: chats.length });
  const m = url.match(/\/backend-api\/conversation\/([^/?]+)$/); if (m) { convCalls++; return res(conv(m[1])); }
  return res({}, 404);
};
const storage = { welcomeSeen: 1 };
w.__sent = [];
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.10.0" }), sendMessage: async m => { w.__sent.push(m); if (m.type === "ck-sleep") await new Promise(r => setTimeout(r, Math.min(m.ms, 50))); return { ok: true }; }, onMessage: { addListener: fn => { w.__onMsg = fn; } } },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))), remove: async k => { delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.TextEncoder = TextEncoder;
w.confirm = () => true;
const downloads = [];
w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
w.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(ROOT, f), "utf8"));
const zips = []; const zip0 = w.CK.zip; w.CK.zip = files => { zips.push(files.map(f => f.name)); return zip0(files); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); process.exitCode = 1; } else console.log("ok  -", m); };

(async () => {
  await sleep(1500);
  const root = w.document.getElementById("chatkit-pro-host").shadowRoot;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  w.__onMsg({ type: "ck-toggle" }); await sleep(2500);
  for (let i = 0; i < 5 && $(".modal"); i++) { ($(".modal button.primary") || $(".modal button")).click(); await sleep(150); } // „co nowego” po aktualizacji
  const bkBtn = () => $$("#actions button").find(b => b.textContent.includes("🗄"));
  const start = async ({ onlyNew } = {}) => {
    for (let i = 0; i < 50 && !$(".modal"); i++) { bkBtn().click(); await sleep(100); }
    const lab = $$(".modal label").find(l => l.textContent.includes("Tylko nowe"));
    if (lab && onlyNew !== undefined) lab.querySelector("input").checked = onlyNew;
    $(".modal button.primary").click();
    return !!lab;
  };
  let seen = 0;
  const waitIdle = async () => { for (let i = 0; i < 600 && downloads.length === seen; i++) await sleep(50); seen = downloads.length; await sleep(100); };

  // 1) pierwsza kopia — wszystkie czaty, bez pola „tylko nowe”
  assert(bkBtn(), "przycisk kopii całości w stopce");
  const had = await start(); await waitIdle();
  const z1 = zips.at(-1) || [];
  assert(!had, "przy pierwszej kopii nie ma opcji „tylko nowe”");
  assert(z1.filter(n => n.endsWith(".md")).length === 5 && z1.includes("chatkit-pro-data.json") && z1.includes("README.txt"), "pierwsza kopia: 5 czatów + dane + README");
  assert(/^chatkit-pro-full-backup-\d{4}-\d\d-\d\d\.zip$/.test(downloads.at(-1)), "nazwa pliku pełnej kopii: " + downloads.at(-1));
  const key = Object.keys(w.localStorage).find(k => k.startsWith("ckp.bkLast:"));
  assert(key && key.includes("u1") && Number(w.localStorage.getItem(key)) > 0, "zapamiętana data ostatniej kopii (osobno dla konta)");

  // 2) druga kopia „tylko nowe” — nic się nie zmieniło → tylko dane wtyczki
  const before = convCalls;
  const had2 = await start(); await sleep(100); await waitIdle();
  assert(had2, "opcja „tylko nowe i zmienione” widoczna po pierwszej kopii (domyślnie zaznaczona)");
  assert(convCalls === before && (zips.at(-1) || []).filter(n => n.endsWith(".md")).length === 0 && /-new\.zip$/.test(downloads.at(-1)), "brak zmian → żadnych pobrań czatów, ZIP tylko z danymi");
  assert($("#msg").textContent.includes("Brak nowych"), "komunikat: brak nowych czatów");

  // 3) jeden czat zmieniony po ostatniej kopii → tylko on
  chats[2].update_time = Date.now() / 1000 + 5;
  await $$("#actions button").find(b => b.textContent.trim() === "↻").click(); await sleep(300);
  await start(); await sleep(100); await waitIdle();
  const md3 = (zips.at(-1) || []).filter(n => n.endsWith(".md"));
  assert(md3.length === 1 && md3[0].includes("Tytuł c3"), "tylko zmieniony czat w kopii przyrostowej: " + md3.join(","));

  // 4) pełna kopia i Stop w trakcie → ZIP z tym, co już pobrane
  const nz = zips.length;
  await start({ onlyNew: false });
  for (let i = 0; i < 200 && !/[34]\/5/.test($("#status").textContent); i++) await sleep(20);
  const stop = $$("#actions button").find(b => b.textContent.includes("⏹"));
  assert(stop, "przycisk Zatrzymaj w trakcie kopii");
  assert(/zostało ok\. \d+ min/.test($("#status").textContent), "status pokazuje czas do końca: " + $("#status").textContent);
  stop.click(); await waitIdle();
  const z4 = zips.length > nz ? zips.at(-1) : [];
  const md4 = z4.filter(n => n.endsWith(".md")).length;
  assert(md4 >= 3 && md4 < 5 && z4.includes("chatkit-pro-data.json") && /-partial\.zip$/.test(downloads.at(-1)), `Stop zapisuje pobrane czaty (${md4} z 5) jako -partial.zip`);
  assert($("#msg").textContent.includes("zapisano " + md4), "komunikat po zatrzymaniu podaje liczbę zapisanych: " + $("#msg").textContent);

  // 5) ukryta karta → dłuższe przerwy odmierza tło wtyczki (wiadomość ck-sleep)
  Object.defineProperty(w.document, "hidden", { configurable: true, get: () => true });
  w.__sent.length = 0; const t0 = Date.now(); await w.CK.sleep(600);
  assert(w.__sent.some(m => m.type === "ck-sleep" && m.ms === 600), "ukryta karta: CK.sleep przez tło wtyczki");
  w.__sent.length = 0; await w.CK.sleep(50);
  assert(!w.__sent.length, "krótkie przerwy (<100 ms) zostają na karcie");
  w.chrome.runtime.sendMessage = async () => { throw new Error("no receiver"); };
  const t1 = Date.now(); await w.CK.sleep(200);
  assert(Date.now() - t1 >= 190, "gdy tło nie odpowiada — zwykła przerwa na karcie");
  Object.defineProperty(w.document, "hidden", { configurable: true, get: () => false });

  // 6) tło: obsługa ck-sleep (tylko od własnej wtyczki)
  const listeners = [];
  const auto = name => new Proxy(function () {}, { get: (_, k) => k === "addListener" ? (f => { if (name === "runtime.onMessage") listeners.push(f); }) : k === "id" ? "EXT" : k === "getManifest" ? () => ({ version: "1.10.0" }) : auto(name + "." + String(k)),
    apply: () => Promise.resolve({}) });
  const bctx = { chrome: auto("chrome").runtime ? { runtime: auto("runtime"), action: auto("action"), tabs: auto("tabs"), downloads: auto("downloads"), storage: auto("storage"), alarms: auto("alarms"), permissions: auto("permissions") } : null,
    setTimeout, console, fetch: async () => ({ ok: false }), URL };
  vm.createContext(bctx);
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, "src", "background.js"), "utf8"), bctx); } catch (e) { console.log("(tło w teście:", e.message + ")"); }
  let got = null, ret;
  for (const f of listeners) { const r = f({ type: "ck-sleep", ms: 80 }, { id: "EXT" }, v => { got = v; }); if (r === true) ret = r; }
  await sleep(150);
  assert(ret === true && got && got.ok, "tło odpowiada na ck-sleep po zadanym czasie");
  let got2 = null; for (const f of listeners) f({ type: "ck-sleep", ms: 10 }, { id: "OBCA" }, v => { got2 = v; });
  await sleep(50);
  assert(got2 && got2.ok === false, "tło odrzuca ck-sleep od obcej wtyczki");
  // 7) teksty: nowe klucze we wszystkich językach z tymi samymi zmiennymi
  const I = w.CK.I18N, vars = x => (x.match(/\{\w+\}/g) || []).sort().join(",");
  const keys = ["n18.bkHow", "n18.bkStopped", "n18.bkSince", "n18.bkEta", "n18.bkNone", "n18.bkPart"];
  const badL = Object.keys(I).filter(l => keys.some(k => !I[l][k] || vars(I[l][k]) !== vars(I.en[k])));
  assert(Object.keys(I).length === 20 && !badL.length, "teksty kopii w 20 językach, zmienne zgodne" + (badL.length ? ": " + badL : ""));
  assert(!Object.keys(I).some(l => /visible|widoczn|sichtbar/i.test(I[l]["n18.bkHow"])), "bez „zostaw kartę widoczną”");
  process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
