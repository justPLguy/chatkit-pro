// Test sprawdzania aktualizacji w service workerze (src/background.js).
const fs = require("fs"), path = require("path"), vm = require("vm");
const store = {}, badge = {}, listeners = {};
const ev = name => ({ addListener: fn => { listeners[name] = fn; } });
let releases = [
  { tag_name: "firefox-v1.0.0", html_url: "https://github.com/x/y/releases/tag/firefox-v1.0.0", draft: false, prerelease: false },
  { tag_name: "firefox-v1.1.0", html_url: "https://github.com/x/y/releases/tag/firefox-v1.1.0", draft: false, prerelease: false },
  { tag_name: "chrome-v2.0.0", html_url: "f", draft: false, prerelease: false },
  { tag_name: "firefox-v9.0.0", html_url: "d", draft: true, prerelease: false },
  { tag_name: "firefox-v1.2.0-beta", html_url: "p", draft: false, prerelease: true }
];
let fetchCalls = 0;
const ctx = {
  console, URL, setTimeout,
  fetch: async url => { fetchCalls++; return { ok: true, status: 200, json: async () => releases }; },
  chrome: {
    runtime: { getManifest: () => ({ version: ctx.__ver || "1.0.0" }), id: "ckp-self", onInstalled: ev("installed"), onStartup: ev("startup"), onMessage: { addListener: fn => { (listeners.msg = listeners.msg || []).push(fn); } }, lastError: null, setUninstallURL: async u => { (ctx.__bye = ctx.__bye || []).push(u); } },
    i18n: { getMessage: k => ({ actionOn: "ON", actionOff: "OFF" })[k] || "", getUILanguage: () => ctx.__ui || "en-US" },
    action: { onClicked: ev("clicked"), setIcon: async o => { badge.icon = o.path[16]; }, setBadgeText: async o => { badge.text = o.text; }, setBadgeBackgroundColor: async () => {}, setTitle: async o => { badge.title = o.title; } },
    alarms: { create: (n, o) => { store.__alarm = o.periodInMinutes; }, onAlarm: ev("alarm") },
    storage: { local: { get: async k => ({ [k]: store[k] }), set: async o => Object.assign(store, JSON.parse(JSON.stringify(o))) }, onChanged: ev("changed") },
    tabs: { create: o => { ctx.__tabOpened = true; (ctx.__tabs = ctx.__tabs || []).push(o.url); }, sendMessage: async () => ({ ok: true }), reload: () => { ctx.__reloaded = true; } }, downloads: { download: (o, cb) => { (ctx.__dl = ctx.__dl || []).push(o); cb(1); } },
    management: { getSelf: async () => ({ installType: ctx.__installType || "development" }) }
  }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "src", "background.js"), "utf8"), ctx);
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); process.exitCode = 1; } else console.log("ok  -", m); };
const ask = force => new Promise(res => { const r = listeners.msg.map(fn => fn({ type: "ck-check-update", force }, {}, res)); });
(async () => {
  listeners.installed();
  await new Promise(r => setTimeout(r, 50));
  assert(store.__alarm === 1440, "alarm co 24 h");
  // 1.8.2: strona pożegnalna ustawiona od startu (język + wersja, nic więcej)
  assert((ctx.__bye || []).slice(-1)[0] === "https://chatkit.justplguy.com/goodbye/?lang=en&v=1.0.0", "odinstalowanie: adres strony pożegnalnej: " + (ctx.__bye || []).slice(-1)[0]);
  ctx.__ui = "pl-PL";
  listeners.installed({ reason: "install" }); await new Promise(r => setTimeout(r, 50));
  assert(ctx.__tabs && ctx.__tabs.length === 1 && ctx.__tabs[0] === "https://chatkit.justplguy.com/welcome/?lang=pl" && !store.openPanelAt,
    "pierwsza instalacja: otwiera raz stronę powitalną w języku przeglądarki: " + (ctx.__tabs || [])[0]);
  assert(ctx.__bye.slice(-1)[0] === "https://chatkit.justplguy.com/goodbye/?lang=pl&v=1.0.0", "pożegnanie w języku przeglądarki: " + ctx.__bye.slice(-1)[0]);
  store.settings = { lang: "zh-TW" }; ctx.__tabs = []; ctx.__tabOpened = false;
  listeners.installed({ reason: "install" }); await new Promise(r => setTimeout(r, 50));
  assert(ctx.__tabs[0] === "https://chatkit.justplguy.com/welcome/?lang=zh-TW" && ctx.__bye.slice(-1)[0].includes("lang=zh-TW"), "powitanie i pożegnanie: język z ustawień wtyczki ma pierwszeństwo");
  listeners.installed({ reason: "chrome_update" }); listeners.installed({ reason: "shared_module_update" }); await new Promise(r => setTimeout(r, 50));
  assert(ctx.__tabs.length === 1, "aktualizacja przeglądarki: nic nie otwiera");
  ctx.__ui = "en-US"; delete store.settings; ctx.__tabs = []; ctx.__tabOpened = false;
  // „Co nowego” po aktualizacji: przy każdej wyższej wersji (od 1.6.0 także X.Y.Z), w języku wtyczki, z możliwością wyłączenia
  const tabsNow = () => (ctx.__tabs || []).length;
  store.settings = { lang: "pt-BR" };
  listeners.installed({ reason: "update", previousVersion: "0.9.3" }); await new Promise(r => setTimeout(r, 50));
  const url1 = (ctx.__tabs || [])[0] || "";
  listeners.installed({ reason: "update", previousVersion: "1.0.0" }); await new Promise(r => setTimeout(r, 50));
  store.settings = { lang: "auto", whatsNew: false };
  listeners.installed({ reason: "update", previousVersion: "0.8.0" }); await new Promise(r => setTimeout(r, 50));
  assert(url1 === "https://chatkit.justplguy.com/releases/?lang=pt-BR&updated=1.0.0#v1-0-0" && tabsNow() === 1,
    "po aktualizacji: otwiera „Co nowego” raz (ta sama wersja / wyłączone w ustawieniach = nic): " + url1);
  delete store.settings; ctx.__ver = "1.0.1";
  listeners.installed({ reason: "update", previousVersion: "1.0.0" }); await new Promise(r => setTimeout(r, 50));
  listeners.installed({ reason: "update", previousVersion: "1.2.0" }); await new Promise(r => setTimeout(r, 50));
  assert(tabsNow() === 2 && ctx.__tabs[1] === "https://chatkit.justplguy.com/releases/?lang=en&updated=1.0.1#v1-0-1",
    "poprawka X.Y.Z też otwiera „Co nowego” (cofnięcie wersji = nic): " + ctx.__tabs[1]);
  ctx.__ver = "1.0.0"; listeners.installed(); await new Promise(r => setTimeout(r, 50)); // wynik sprawdzenia znów dla 1.0.0
  // ck-download: tylko z własnych skryptów, tylko https, oczyszczona nazwa
  const dl = m => new Promise(res => { for (const fn of listeners.msg) fn(m.msg, m.sender, res); });
  const own = { id: "ckp-self" };
  const d1 = await dl({ msg: { type: "ck-download", url: "https://files.example/a.png", filename: "../../Windows/x:y?.png" }, sender: { id: "obcy" } });
  const d2 = await dl({ msg: { type: "ck-download", url: "file:///C:/x", filename: "a.png" }, sender: own });
  const d3 = await dl({ msg: { type: "ck-download", url: "https://files.example/a.png", filename: "ChatGPT-Library-2026-11-27/../..\\sys/ .ev:il*.png" }, sender: own });
  assert(d1.ok === false && d2.ok === false && d3.ok === true && ctx.__dl.length === 1, "pobieranie: obcy nadawca i adres nie-https zablokowane");
  assert(ctx.__dl[0].filename === "sys/ev_il_.png", "pobieranie: nazwa bez „..”, ścieżek i znaków niedozwolonych: " + ctx.__dl[0].filename);
  const d4 = await dl({ msg: { type: "ck-download", url: "https://f.example/b", filename: "ChatGPT-Library-2026-11-27/Mój obraz.png" }, sender: own });
  assert(d4.ok && ctx.__dl[1].filename === "ChatGPT-Library-2026-11-27/Mój obraz.png", "pobieranie: zwykła nazwa z folderem bez zmian");
  delete store.settings; ctx.__tabOpened = false;
  assert(store.update && store.update.latest === "1.1.0", "najnowsza wersja Chrome = 1.1.0 (pomija Firefox, szkice, beta): " + store.update?.latest);
  assert(store.update.available === true && badge.text === "1", "plakietka na ikonie przy nowej wersji");
  const before = fetchCalls;
  await ask(false);
  assert(fetchCalls === before, "bez wymuszenia: korzysta z wyniku z ostatnich 24 h");
  releases = releases.filter(r => r.tag_name !== "firefox-v1.1.0");
  const r = await ask(true);
  assert(fetchCalls === before + 1 && r.latest === "1.0.0" && r.available === false && badge.text === "", "wymuszone sprawdzenie: aktualna wersja → brak plakietki");
  ctx.fetch = async () => ({ ok: false, status: 403, json: async () => ({}) });
  const e = await ask(true);
  assert(e.error === "HTTP 403" && e.latest === "1.0.0", "błąd API nie kasuje ostatniej znanej wersji");
  ctx.__installType = "normal"; let fetched = false;
  ctx.fetch = async () => { fetched = true; return { ok: true, json: async () => [] }; };
  const st = await ask(true);
  assert(st.store === true && !st.available && !fetched && badge.text === "", "wersja ze sklepu: nie pyta GitHuba i nie pokazuje paska");
  // włącznik na ikonie
  {
    const gpt = { id: 1, url: "https://chatgpt.com/c/x" };
    await listeners.clicked(gpt); await new Promise(r => setTimeout(r, 20));
    const off = store.enabled === false && badge.icon.endsWith("icon16-off.png") && badge.title.includes("OFF");
    await listeners.clicked(gpt); await new Promise(r => setTimeout(r, 20));
    const on = store.enabled === true && badge.icon === "/icons/icon16.png" && badge.title.includes("ON");
    assert(off && on, "ikona: klik na ChatGPT wyłącza (szara) i włącza (czerwona)");
    store.enabled = false; ctx.__tabOpened = false;
    await listeners.clicked({ id: 2, url: "https://example.com/" }); await new Promise(r => setTimeout(r, 20));
    assert(store.enabled === true && ctx.__tabOpened, "ikona poza ChatGPT: włącza i otwiera ChatGPT");
  }
})();
