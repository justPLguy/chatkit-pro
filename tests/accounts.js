// 1.9.0: dane osobno dla każdego konta ChatGPT — migracja z 1.8.x, przełączanie kont, liczniki folderów/tagów, import zastąp/dołącz.
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });

const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><body><nav></nav><main></main><form><textarea id="prompt-textarea"></textarea></form></body></html>`,
  { url: "https://chatgpt.com/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
// dane jak w 1.8.x: wszystko w kluczach najwyższego poziomu; „cX” = czat z innego konta (po imporcie)
const storage = {
  welcomeSeen: 1, gui18Seen: 1,
  folders: [{ id: "f1", name: "Praca", color: "#f00", parent: null }],
  chatFolder: { c1: "f1", cX: "f1" }, chatTags: { c1: ["kod"], cX: ["kod", "obce"] }, stars: { c1: true },
  prompts: [{ id: "p1", title: "Wspólny", text: "x" }], settings: { lang: "pl" }
};
let user = "user-A";
let sessionCalls = 0;
w.fetch = async url => {
  if (String(url).includes("/api/auth/session")) { sessionCalls++; return { ok: true, status: 200, json: async () => (user ? { accessToken: "T", user: { id: user, email: "nie@zapisuj.pl" } } : {}) }; }
  return { ok: false, status: 404, json: async () => ({}) };
};
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.9.0" }), sendMessage: async () => ({ ok: true }), onMessage: { addListener() {} }, getURL: x => x },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))),
    remove: async ks => { for (const k of [].concat(ks)) delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.confirm = () => true; w.TextEncoder = TextEncoder;
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK;
const ns = (u, k) => storage["a." + CK.hashAcct(u + ":") + "." + k];
const switchTo = async u => { user = u; CK.dropToken(); await CK.getToken(); };

(async () => {
  await CK.ready; await sleep(300);
  // 1) migracja: dane 1.8.x → do konta, które jest zalogowane przy pierwszym uruchomieniu
  assert(sessionCalls >= 1 && CK.store.acctOk, "po starcie wtyczka sama rozpoznaje konto z sesji");
  assert(ns("user-A", "folders")?.length === 1 && ns("user-A", "chatFolder")?.c1 === "f1" && ns("user-A", "stars")?.c1, "migracja: foldery, przypisania i gwiazdki przeszły do konta A");
  assert(!("folders" in storage) && !("chatFolder" in storage) && storage.acctMigrated && storage.acctMigrated.keys === 4, "migracja: stare klucze usunięte, znacznik migracji zapisany");
  assert(storage.prompts?.length === 1 && storage.settings?.lang === "pl", "prompty i ustawienia zostają wspólne (bez zmian)");
  assert(!JSON.stringify(storage).includes("nie@zapisuj.pl") && !JSON.stringify(storage).includes("user-A"), "w pamięci nie ma e-maila ani surowego identyfikatora konta");

  // 2) liczniki: tylko czaty obecne na liście (gdy lista jest kompletna)
  const src = CK.sources.chats;
  assert(CK.folders.chatsIn("f1").length === 2, "lista niepełna → licznik bez filtrowania (2)");
  src.items = [{ key: "c1", title: "A" }, { key: "c2", title: "B" }]; src.done = true;
  assert(CK.folders.chatsIn("f1").length === 1 && CK.folders.chatsIn("f1")[0] === "c1", "lista pełna → folder liczy tylko czaty z listy (1, bez cX)");
  const tags = Object.fromEntries(CK.tags.all());
  assert(tags.kod === 1 && !tags.obce, "tagi też liczą tylko czaty z listy");
  src.items = [...src.items, { key: "cX", title: "X" }];
  assert(CK.folders.chatsIn("f1").length === 2, "nowy czat na liście → licznik się odświeża");

  // 3) drugie konto: puste dane czatów, wspólne prompty
  await switchTo("user-B");
  assert(CK.store.data.folders.length === 0 && !Object.keys(CK.store.data.stars).length, "konto B: nie widzi folderów ani gwiazdek konta A");
  assert(CK.store.data.prompts?.length === 1, "konto B: prompty wspólne są dostępne");
  await CK.folders.create("Dom");
  assert(ns("user-B", "folders")?.length === 1 && ns("user-A", "folders")?.length === 1 && ns("user-A", "folders")[0].name === "Praca", "folder konta B zapisany osobno, konto A bez zmian");
  await switchTo("user-A");
  assert(CK.store.data.folders.length === 1 && CK.store.data.folders[0].name === "Praca", "powrót na konto A → jego foldery");
  assert(storage.acctLast === CK.hashAcct("user-A:"), "zapamiętane ostatnie konto (start bez migania)");

  // 4) import: dołącz vs zastąp (dotyczy tylko bieżącego konta)
  const file = { folders: [{ id: "f9", name: "Import", parent: "brak" }], chatFolder: { c1: "f9", c2: "f9", c3: "nieistnieje" }, stars: { c2: true }, chatTags: { c1: ["nowy"] },
    prompts: [{ id: "p1", title: "Wspólny", text: "x" }, { id: "p2", title: "Nowy", text: "y" }], settings: { lang: "en" } };
  CK.importData(JSON.parse(JSON.stringify(file)), true); await CK.store.save();
  const dA = CK.store.data;
  assert(dA.folders.length === 2 && dA.folders.find(f => f.id === "f9").parent === null, "dołącz: nowy folder dopisany (zły rodzic → najwyższy poziom)");
  assert(dA.chatFolder.c1 === "f1" && dA.chatFolder.c2 === "f9" && !dA.chatFolder.c3, "dołącz: istniejące przypisania zostają, nowe dochodzą, błędne pominięte");
  assert(dA.stars.c1 && dA.stars.c2 && dA.chatTags.c1.join() === "kod,nowy", "dołącz: gwiazdki i tagi scalone");
  assert(dA.prompts.length === 2 && dA.settings.lang === "pl", "dołącz: prompty bez duplikatów, ustawienia nietknięte");
  assert(ns("user-B", "folders").length === 1 && !ns("user-B", "stars"), "import na koncie A nie dotyka konta B");
  CK.importData(JSON.parse(JSON.stringify(file)), false); await CK.store.save();
  assert(CK.store.data.folders.length === 1 && CK.store.data.folders[0].id === "f9" && CK.store.data.settings.lang === "en", "zastąp: dane z pliku zastępują bieżące konto (jak dawniej)");

  // 5) wylogowanie: dane kont znikają z widoku, nic nie jest kasowane
  user = null; CK.dropToken(); await CK.getToken().catch(() => {});
  assert(CK.store.acct === null && !CK.store.data.folders.length && ns("user-A", "folders").length === 1, "wylogowany: nie widać danych żadnego konta, dane zostają w pamięci");

  // 6) zapis bez rozpoznanego konta → stare klucze → dołączone do konta przy zalogowaniu
  CK.store.data.stars = { cZ: true }; await CK.store.save("stars");
  assert(storage.stars?.cZ, "bez konta: zapis do starego klucza (nic nie ginie)");
  await switchTo("user-B");
  assert(!("stars" in storage) && ns("user-B", "stars")?.cZ && CK.store.data.stars.cZ && ns("user-B", "folders").length === 1, "po zalogowaniu: zapis dołączony do konta B, jego foldery zostają");

  console.log(fails ? "ACCOUNTS: FAIL" : "ACCOUNTS: OK");
  setTimeout(() => process.exit(process.exitCode || 0), 50);
})().catch(e => { console.error(e); process.exit(1); });
