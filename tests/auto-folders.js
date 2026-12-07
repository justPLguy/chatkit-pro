// 1.7.0: auto-foldery (reguła „Do folderu”) i „Wstaw czat jako kontekst” (src/f17.js).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });
const dom = new JSDOM(`<!DOCTYPE html><html lang="en-US"><body><nav></nav><main></main><form><textarea id="prompt-textarea"></textarea></form></body></html>`,
  { url: "https://chatgpt.com/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const storage = { welcomeSeen: 1, lang: "en" };
// od 1.9.0 dane czatów są per konto: S.x = storage["a.<konto>.x"]
const S = new Proxy({}, { get: (_, k) => storage[(w.CK && w.CK.store && w.CK.store.k(k)) || k] });
let fetches = 0;
w.fetch = async () => { fetches++; return { ok: false, status: 404, json: async () => ({}) }; };
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.7.0" }), sendMessage: async () => ({ ok: true }), onMessage: { addListener() {} } },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))), remove: async k => { delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.confirm = () => true; w.TextEncoder = TextEncoder;
let clip = null;
Object.defineProperty(w.navigator, "clipboard", { value: { writeText: async s => { clip = s; } }, configurable: true });
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK;

// rozmowa w formacie API ChatGPT (mapping + current_node)
function conv(title, msgs) {
  const mapping = {}; let parent = null;
  msgs.forEach(([role, text], i) => {
    const id = "m" + i;
    mapping[id] = { id, parent, message: { id, author: { role }, content: { content_type: "text", parts: [text] }, create_time: 1e9 + i } };
    parent = id;
  });
  return { title, mapping, current_node: parent };
}

(async () => {
  await CK.ready; await sleep(150);
  const AF = CK.autoFolders;

  // 1) słowa z reguły i ID własnego GPT
  assert(JSON.stringify(AF.wordsOf({ words: " Faktura, rachunek;  Paragon \n" })) === '["faktura","rachunek","paragon"]', "słowa: przecinki, średniki, nowe linie, małe litery");
  assert(AF.gizmoOf("https://chatgpt.com/g/g-AbC123xyz-tax-helper") === "g-AbC123xyz", "ID GPT z pełnego linku");
  assert(AF.gizmoOf("g-AbC123xyz") === "g-AbC123xyz" && AF.gizmoOf("nic") === "", "ID GPT podane wprost / brak ID");

  // 2) dopasowanie: bez względu na wielkość liter i znaki diakrytyczne, słowa LUB, GPT jako dodatkowy warunek
  const r1 = { target: "sort", words: "invoice, receipt, Łódź", folder: "", auto: true };
  assert(AF.matches(r1, { title: "Invoice for Acme" }) && AF.matches(r1, { title: "RECEIPT from the store" }), "pasuje dowolne słowo, wielkość liter bez znaczenia");
  assert(AF.matches(r1, { title: "Hotel in LODZ" }) && !AF.matches(r1, { title: "Lodowisko" }), "znaki diakrytyczne: „Łódź” pasuje do „LODZ”");
  assert(!AF.matches(r1, { title: "Weekend trip" }), "brak słowa = brak dopasowania");
  const r2 = { target: "sort", words: "", gpt: "https://chatgpt.com/g/g-Tax42-helper", folder: "", auto: false };
  assert(AF.matches(r2, { title: "Anything", gizmo: "g-Tax42" }) && !AF.matches(r2, { title: "Anything", gizmo: "g-Other" }) && !AF.matches(r2, { title: "Anything" }), "reguła tylko z GPT: liczy się czat z tego GPT");
  const r3 = { target: "sort", words: "tax", gpt: "g-Tax42", folder: "" };
  assert(AF.matches(r3, { title: "Tax 2026", gizmo: "g-Tax42" }) && !AF.matches(r3, { title: "Tax 2026", gizmo: "g-Other" }), "słowa + GPT: muszą pasować oba warunki");
  assert(!AF.matches({ target: "sort", words: " , ", gpt: "" }, { title: "x" }), "pusta reguła nie pasuje do niczego");

  // 3) podgląd (candidates): tylko czaty bez folderu, tylko gdy folder istnieje
  const fin = await CK.folders.create("Finance");
  const work = await CK.folders.create("Work");
  const rule = { id: "r1", target: "sort", words: "invoice, receipt", folder: fin.id, auto: true };
  const items = [{ key: "a1", title: "Invoice for Acme" }, { key: "a2", title: "Receipt — hardware store" },
                 { key: "a3", title: "Invoice draft" }, { key: "a4", title: "Weekend trip" }];
  CK.store.data.chatFolder.a3 = work.id;
  assert(AF.candidates(rule, items).map(i => i.key).join() === "a1,a2", "podgląd: pasujące czaty bez folderu (a3 jest już w folderze)");
  assert(AF.candidates({ ...rule, folder: "f_nie_ma" }, items).length === 0, "podgląd: usunięty folder = nic");

  // 4) automatycznie po odświeżeniu listy: przenosi, zapisuje, nie rusza czatów wyjętych ręcznie
  CK.store.data.rules = [rule, { id: "r2", target: "sort", words: "trip", folder: work.id, auto: false }];
  let n = await AF.apply(items);
  assert(n === 2 && S.chatFolder.a1 === fin.id && S.chatFolder.a2 === fin.id, "apply: 2 nowe czaty trafiły do Finance i zapisały się");
  assert(!S.chatFolder.a4, "reguła bez „automatycznie” nie działa sama");
  assert(S.chatFolder.a3 === work.id, "czat już w folderze zostaje tam, gdzie był");
  await CK.folders.assign(["a1"], null);
  n = await AF.apply(items);
  assert(n === 0 && !S.chatFolder.a1 && S.autoOff.a1, "czat wyjęty ręcznie z folderu reguła zostawia w spokoju");
  assert(AF.candidates(rule, items).map(i => i.key).join() === "a1", "…ale ręczny podgląd/„Uruchom” nadal go pokazuje");
  assert((await AF.apply([])) === 0 && (await AF.apply(null)) === 0, "pusta lista = nic do zrobienia");

  // 5) kontekst: cały czat / tylko moje wiadomości, nagłówek z tytułem, znaczniki """
  const c = conv("Kitchen renovation budget", [["user", "Let's plan the kitchen"], ["assistant", "Sure — here is a first draft."], ["user", "Add 10% reserve"]]);
  const all = CK.context.build(c, "all");
  assert(all.n === 3 && all.text.startsWith("Context from my earlier chat “Kitchen renovation budget”:") && all.text.includes('"""\nYou:\nLet\'s plan the kitchen') && all.text.includes("ChatGPT:\nSure — here is a first draft."), "kontekst: cały czat z nagłówkiem i podpisami ról");
  const mine = CK.context.build(c, "mine");
  assert(mine.n === 2 && !mine.text.includes("ChatGPT:\n"), "kontekst: tylko moje wiadomości");
  const long = conv("Long", Array.from({ length: 60 }, (_, i) => [i % 2 ? "assistant" : "user", "x".repeat(1000) + i]));
  const lb = CK.context.build(long, "all");
  assert(lb.cut > 0 && lb.n + lb.cut === 60 && lb.text.length < CK.context.LIMIT + 300 && lb.text.includes("x59"), "długi czat: zostają najnowsze wiadomości w limicie (" + lb.cut + " pominiętych)");

  // 6) wstawianie: tekst trafia do pola wiadomości, nic nie wysyła się samo
  CK.ui.modal = async () => "mine";
  CK.getConversation = async id => (id === "k1" ? c : null);
  const before = fetches;
  const ok = await CK.context.insert("k1", "Kitchen renovation budget");
  const ta = d.getElementById("prompt-textarea");
  assert(ok === true && ta.value === mine.text, "⤵ wstawia kontekst do pola wiadomości");
  assert(fetches === before, "wstawienie nie wysyła żadnych zapytań poza pobraniem czatu");
  CK.ui.modal = async () => null; ta.value = "";
  assert((await CK.context.insert("k1", "x")) === false && ta.value === "", "„Anuluj” niczego nie wstawia");
  CK.ui.modal = async () => "all"; ta.remove();
  assert((await CK.context.insert("k1", "x")) === false && clip === all.text, "brak pola wiadomości → kontekst w schowku");

  console.log(fails ? "AUTO-FOLDERS: FAIL" : "AUTO-FOLDERS: OK");
  w.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
