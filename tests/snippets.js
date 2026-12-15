// 1.10.0: skróty tekstowe (src/snippets.js) — rozwijanie w polu wiadomości, zmienne, zakładka Prompty → ⚡ Skróty, kopia zapasowa.
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });

const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><body><nav></nav><main></main>
  <form><textarea id="prompt-textarea"></textarea><button data-testid="send-button" id="send">↑</button></form><textarea id="other"></textarea></body></html>`,
  { url: "https://chatgpt.com/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const storage = { welcomeSeen: 1, gui18Seen: 1, settings: { lang: "pl" } };
w.fetch = async url => String(url).includes("/api/auth/session") ? { ok: true, status: 200, json: async () => ({ accessToken: "T", user: { id: "u1" } }) } : { ok: false, status: 404, json: async () => ({}) };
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
const ta = d.getElementById("prompt-textarea");
const type = (el, v) => { el.focus(); el.value = v; el.selectionStart = el.selectionEnd = v.length; };
const key = (el, k, o = {}) => { const e = new w.KeyboardEvent("keydown", { key: k, code: k === " " ? "Space" : k, bubbles: true, cancelable: true, ...o }); el.dispatchEvent(e); return e; };

(async () => {
  await CK.ready; await sleep(300);
  assert(Array.isArray(CK.store.data.snippets) && CK.store.data.settings.snippets === true, "domyślnie: pusta lista skrótów, funkcja włączona");
  assert(manifest.content_scripts[0].js.includes("src/snippets.js"), "manifest ładuje snippets.js");

  type(ta, "hej ;sig"); let e = key(ta, " ");
  assert(!e.defaultPrevented && ta.value === "hej ;sig", "bez zapisanych skrótów spacja działa normalnie");

  CK.store.data.snippets = [{ id: "s1", key: ";sig", text: "Pozdrawiam,\nJustPLGuy", uses: 0 }, { id: "s2", key: ";d", text: "Dziś: {date}", uses: 0 }];
  type(ta, "Dzięki ;sig"); e = key(ta, " ");
  assert(e.defaultPrevented && ta.value === "Dzięki Pozdrawiam,\nJustPLGuy ", "spacja po skrócie → rozwinięcie (wieloliniowe) + spacja");
  assert(CK.store.data.snippets[0].uses === 1, "licznik użyć skrótu");

  type(ta, ";d"); e = key(ta, "Tab");
  const today = new Date().toLocaleDateString(CK.locale || "en-GB", { year: "numeric", month: "2-digit", day: "2-digit" });
  assert(e.defaultPrevented && ta.value === "Dziś: " + today, "Tab po skrócie → rozwinięcie bez spacji, zmienna {date}");

  type(ta, "abc;sig"); e = key(ta, " ");
  assert(!e.defaultPrevented && ta.value === "abc;sig", "skrót sklejony z innym słowem → bez zmian");
  type(ta, ";SIG"); e = key(ta, " ");
  assert(!e.defaultPrevented, "wielkość liter ma znaczenie (;SIG ≠ ;sig)");
  type(ta, ";sig"); e = key(ta, " ", { ctrlKey: true });
  assert(!e.defaultPrevented, "Ctrl+Spacja nie rozwija");
  type(ta, ";sig"); e = key(ta, " ", { isComposing: true });
  assert(!e.defaultPrevented, "w trakcie pisania IME nie rozwija");
  const other = d.getElementById("other"); type(other, ";sig"); e = key(other, " ");
  assert(!e.defaultPrevented && other.value === ";sig", "poza polem wiadomości ChatGPT nic się nie dzieje");
  type(ta, "x ;sig tu"); ta.selectionStart = ta.selectionEnd = 6; e = key(ta, " ");
  assert(e.defaultPrevented && ta.value === "x Pozdrawiam,\nJustPLGuy  tu", "rozwinięcie w środku tekstu (przed kursorem)");
  CK.store.data.settings.snippets = false; type(ta, ";sig"); e = key(ta, " ");
  assert(!e.defaultPrevented, "wyłączone w ustawieniu → nie rozwija");
  CK.store.data.settings.snippets = true;

  // --- zakładka Prompty → ⚡ Skróty
  const root = d.getElementById("chatkit-pro-host").shadowRoot;
  CK.ui.open(); CK.ui.switchTab("prompts"); await sleep(200);
  const sbtn = root.querySelector('#tabs [data-t="prompts:snip"]');
  assert(sbtn && sbtn.textContent.includes("(2)"), "podzakładka „Skróty (2)” w Promptach");
  sbtn.click(); await sleep(200);
  assert(root.querySelectorAll("input.snk").length === 2, "lista skrótów do edycji");
  [...root.querySelectorAll("button")].find(b => b.textContent.includes("Nowy skrót")).click(); await sleep(50);
  const k0 = root.querySelector("input.snk"); k0.value = " ;new  "; k0.dispatchEvent(new w.Event("change"));
  const t0 = root.querySelector(".card textarea"); t0.value = "nowy tekst"; t0.dispatchEvent(new w.Event("input")); await sleep(700);
  assert(storage.snippets && storage.snippets.length === 3 && storage.snippets[0].key === ";new" && storage.snippets[0].text === "nowy tekst", "nowy skrót: klucz bez spacji, zapisany w storage");
  const k1 = root.querySelector("input.snk"); k1.value = ";sig"; k1.dispatchEvent(new w.Event("change")); await sleep(50);
  assert(root.textContent.includes("Taki skrót już jest"), "duplikat skrótu jest oznaczony");

  // --- kopia zapasowa i import
  const before = JSON.parse(JSON.stringify(CK.store.data.snippets));
  CK.importData({ snippets: [{ id: "s9", key: ";z", text: "z" }, { id: "s1", key: ";sig", text: "inne" }] }, true);
  assert(CK.store.data.snippets.length === before.length + 1 && CK.store.data.snippets.find(s => s.id === "s1").text === before.find(s => s.id === "s1").text, "import „Dołącz”: nowe skróty dochodzą, istniejące zostają");
  CK.importData({ snippets: [{ id: "s5", key: ";q", text: "q" }] }, false);
  assert(CK.store.data.snippets.length === 1, "import „Zastąp”: skróty z pliku");
  const panelSrc = fs.readFileSync(path.join(__dirname, "..", "src", "panel.js"), "utf8");
  assert(/snippets: d\.snippets/.test(panelSrc), "skróty są w kopii zapasowej JSON");

  console.log(fails ? `SNIPPETS: ${fails} błędów` : "SNIPPETS: OK");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
