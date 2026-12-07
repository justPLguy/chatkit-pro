// 1.6.0: notatnik (notatka globalna), edycja notatek, eksport/import JSON (src/notes.js + zakładka w tabs-extra.js).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });
const CID = "11111111-2222-3333-4444-555555555555";
const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><body><nav></nav><main></main><form><textarea id="prompt-textarea"></textarea></form></body></html>`,
  { url: "https://chatgpt.com/c/" + CID, runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const storage = { welcomeSeen: 1, notes: [{ id: "n1", conv: CID, convTitle: "Czat A", msg: "m1", quote: "cytat", text: "stara treść", added: 1 }], chatNotes: { [CID]: "notatka czatu" } };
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
const downloads = [];
w.URL.createObjectURL = b => { downloads.push(b); return "blob:x"; }; w.URL.revokeObjectURL = () => {};
w.HTMLAnchorElement.prototype.click = function () { downloads.push({ name: this.download }); };
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK;
const np = () => d.getElementById("chatkit-pro-notepad")?.shadowRoot;
const key = (code, o = {}) => (o.target || d).dispatchEvent(new w.KeyboardEvent("keydown", { code, key: o.key || code, altKey: !!o.alt, shiftKey: !!o.shift, bubbles: true, cancelable: true }));
const file = obj => ({ text: async () => JSON.stringify(obj) });

(async () => {
  await CK.ready; await sleep(200);
  // 1) Alt+Shift+N otwiera notatnik, pisanie zapisuje się samo
  key("KeyN", { alt: true, shift: true }); await sleep(50);
  assert(np() && np().querySelector(".np").classList.contains("on"), "Alt+Shift+N otwiera notatnik");
  const ta = np().querySelector("textarea");
  ta.value = "Lista zakupów: mleko"; ta.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(800);
  assert(storage.globalNote === "Lista zakupów: mleko" && np().querySelector(".st").textContent.includes("zapisano"), "notatnik zapisuje się sam (chrome.storage) i pokazuje „zapisano”");
  assert(JSON.parse(w.localStorage.getItem("ckp.notepad")).open === true, "stan okna zapamiętany");
  // 2) Esc zamyka, zapisuje niezapisane
  ta.value = "Lista zakupów: mleko, chleb"; ta.dispatchEvent(new w.Event("input", { bubbles: true }));
  ta.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await sleep(100);
  assert(!np().querySelector(".np").classList.contains("on") && storage.globalNote === "Lista zakupów: mleko, chleb", "Esc zamyka i zapisuje od razu");
  // 3) zmiana z innej karty → po otwarciu widać nową treść
  CK.store.data.globalNote = "Z innej karty"; CK.store.emit();
  CK.notes.toggleNotepad(true); await sleep(50);
  assert(np().querySelector("textarea").value === "Z innej karty", "otwarcie pokazuje aktualną treść");
  CK.notes.toggleNotepad(false);
  // 4) edycja notatek
  await CK.notes.updateNote("n1", "nowa treść");
  assert(S.notes[0].text === "nowa treść" && S.notes[0].edited, "edycja notatki do fragmentu");
  await CK.notes.setChatNote(CID, "");
  assert(!(CID in S.chatNotes), "pusta notatka czatu = usunięta");
  // 5) eksport / import JSON (scalanie, nic nie znika)
  CK.notes.exportJson();
  assert(downloads.some(x => x.name && /chatkit-notes-.*\.json$/.test(x.name)), "eksport notatek do JSON");
  const imp = { app: "ChatKit Pro", type: "notes", globalNote: "Importowany notatnik",
    notes: [{ id: "n1", conv: CID, quote: "cytat", text: "nowa treść" }, { id: "n9", conv: CID, quote: "inny", text: "z importu", added: 5 }],
    chatNotes: { [CID]: "czat z importu", "c-2": "drugi czat" }, bookmarks: { "c-2:m": { conv: "c-2", msg: "m", snippet: "zakładka" } } };
  const n = await CK.notes.importJson(file(imp));
  assert(n === 5 && S.notes.length === 2 && S.chatNotes["c-2"] === "drugi czat" && S.bookmarks["c-2:m"], "import: dopisuje notatki, notatki czatów i zakładki (" + n + ")");
  assert(storage.globalNote === "Z innej karty\n\n---\nImportowany notatnik", "import: notatnik dopisany pod istniejącą treścią");
  assert((await CK.notes.importJson(file(imp))) === 0, "drugi import tego samego = nic nowego");
  // 6) zakładka w panelu: widok „Notatnik” + edycja na miejscu
  CK.ui.switchTab("notes"); await sleep(50);
  const pr = d.getElementById("chatkit-pro-host").shadowRoot;
  const sel = [...pr.querySelectorAll("select")].find(s => s.querySelector('option[value="global"]'));
  assert(sel && pr.textContent.includes("JSON"), "zakładka „Zakładki i notatki”: widok Notatnik + eksport/import JSON");
  sel.value = "global"; sel.dispatchEvent(new w.Event("change", { bubbles: true })); await sleep(50);
  const pta = [...pr.querySelectorAll("textarea")].find(x => x.value.startsWith("Z innej karty"));
  assert(!!pta, "widok Notatnik w panelu pokazuje treść");
  pta.value = "Edycja w panelu"; pta.dispatchEvent(new w.Event("input", { bubbles: true })); await sleep(800);
  assert(storage.globalNote === "Edycja w panelu", "edycja notatnika w panelu zapisuje się");
  console.log(fails ? "NOTES: FAIL" : "NOTES: OK");
  w.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
