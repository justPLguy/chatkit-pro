const { JSDOM } = require("jsdom");
const fs = require("fs");
const path = require("path");
const SRC = path.join(__dirname, "..", "src") + "/";
const CID = "11111111-2222-3333-4444-555555555555";

const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><head></head><body>
  <nav><a href="/c/22222222-2222-3333-4444-555555555555">Nowy czat</a></nav>
  <textarea id="prompt-textarea"></textarea>
  <div data-message-id="m1" data-message-author-role="user">Hej</div>
  <div data-message-id="m2" data-message-author-role="assistant">Cześć</div></body></html>`,
  { url: "https://chatgpt.com/c/" + CID, runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
const calls = [];
const now = Date.now() / 1000;
const chats = [
  { id: "c1", title: "Stary czat", update_time: now - 86400 * 100, create_time: now - 86400 * 120 },
  { id: "c2", title: "Nowy czat", update_time: now - 3600, create_time: now - 7200 },
  { id: "c3", title: "Średni czat", update_time: now - 86400 * 10, create_time: now - 86400 * 11 }
];
const libFiles = { items: [
  { kind: "directory", id: "6af9d80267f4", name: "WASTELAND" },
  { kind: "file", id: "libfile_p", file_id: "file_p", name: "raport.pdf", mime_type: "application/pdf", library_file_category: "pdf", file_size_bytes: 75141, parent_directory_id: "libdir_1", origination_thread_id: "c-abc", record_creation_time: "2026-11-15T17:00:00Z" },
  { kind: "file", id: "libfile_z", file_id: "file_z", name: "stary.zip", mime_type: "application/zip", library_file_category: "other", file_size_bytes: 124472, parent_directory_id: "libdir_1", origination_thread_id: "c-gone", record_creation_time: "2026-11-13T17:00:00Z" },
  { kind: "file", id: "libfile_i", file_id: "file_i", name: "foto.jpeg", mime_type: "image/jpeg", library_file_category: "image", file_size_bytes: 3000, parent_directory_id: "libdir_1", record_creation_time: "2026-11-14T17:00:00Z" }
], cursor: null };
const lib1 = { items: [
  { id: "libfile_a", file_id: "file_a", file_name: "a.png", directory_id: "dir1", file_size_bytes: 2000000, image_gen_attribution: { x: 1 }, is_project: true, gizmo_id: "g-p-1", thumbnail_url: null, record_creation_time: "2026-11-17T06:00:00Z" },
  { id: "libfile_b", file_id: "file_b", file_name: "b.jpg", directory_id: "dir1", file_size_bytes: 1000, image_gen_attribution: null, is_project: false, thumbnail_url: null, record_creation_time: "2026-10-01T06:00:00Z" }
], cursor: "CUR2" };
const lib2 = { items: [
  { id: "libfile_c", file_id: "file_c", file_name: "c.png", directory_id: "dir2", file_size_bytes: 500, image_gen_attribution: null, is_project: false, record_creation_time: "2026-09-01T06:00:00Z" }
], cursor: null };
const conv = {
  title: "Testowy", create_time: now - 100, update_time: now, current_node: "m2",
  mapping: {
    root: { parent: null, message: null },
    m1: { parent: "root", message: { id: "m1", author: { role: "user" }, create_time: now - 100, content: { content_type: "text", parts: ["Hej **świecie**"] }, recipient: "all" } },
    m2: { parent: "m1", message: { id: "m2", author: { role: "assistant" }, create_time: now - 50, content: { content_type: "text", parts: ["Kod:\n```js\nconsole.log(1)\n```"] }, recipient: "all" } }
  }
};
const res = (obj, status = 200) => Promise.resolve({ ok: status < 300, status, json: async () => obj });
w.fetch = (url, opts = {}) => {
  url = String(url); calls.push({ url, method: opts.method || "GET", body: opts.body, headers: opts.headers });
  if (url.includes("/api/auth/session")) return res({ accessToken: "TOKEN" });
  if (url.includes("/backend-api/conversations")) {
    if (url.includes("is_archived=true")) return res({ items: url.includes("offset=0") ? [{ id: "a1", title: "Zarchiwizowany", update_time: now }] : [], total: 1 });
    return res({ items: url.includes("offset=0") ? chats : [], total: chats.length });
  }
  if (url.endsWith("/conversation/c-gone") && (opts.method || "GET") === "GET") return res({ detail: "not found" }, 404);
  if (url.match(/\/backend-api\/conversation\/[^/?]+$/)) return opts.method === "PATCH" ? res({ success: true }) : res(conv);
  if (url.endsWith("/files/library")) { const b = JSON.parse(opts.body); if (b.trashed_only) return res({ items: [{ kind: "file", id: "libfile_t", file_id: "file_t", name: "w-koszu.txt", mime_type: "text/plain", library_file_category: "other", file_size_bytes: 10, parent_directory_id: "libdir_1", trashed_at: "2026-11-21T10:00:00Z" }], cursor: null }); if (b.categories === null) return res(libFiles); return res(b.cursor ? lib2 : lib1); }
  if (url.includes("delete-batch")) return res({});
  if (url.match(/\/backend-api\/share\/(post\/)?[^/?]+$/) && opts.method === "DELETE") return res({});
  if (url.includes("/shared_textdocs")) return res({ items: [{ id: "t_doc1", title: "Wpis z Canvas", create_time: "2026-11-12T10:00:00Z" }] });
  if (url.includes("/shared_conversations")) return res({ items: [{ id: "sh1", title: "Udostępniony A", conversation_id: "c1", create_time: "2026-11-10T10:00:00Z" }, { id: "sh2", title: "Udostępniony B", conversation_id: "c2", create_time: "2026-11-11T10:00:00Z" }], total: 2 });
  if (url.match(/\/backend-api\/gizmos\/g-p-[^/]+\/conversations/)) return res({ items: w.__projChat && url.includes("g-p-api1") && !url.includes("cursor=") ? [{ id: "pp1", title: "Czat z przypiętego projektu", update_time: "2026-01-01T10:00:00Z", create_time: "2026-01-01T10:00:00Z", gizmo_id: "g-p-api1" }] : [], cursor: null });
  if (url.includes("/gizmos/snorlax/sidebar")) return res({ items: [{ gizmo: { gizmo: { id: "g-p-api1", display: { name: "Projekt z API" } } }, conversations: { items: [] } }], cursor: null });
  if (url.includes("/backend-api/files/download/")) return res({ status: "success", download_url: "https://files.oaiusercontent.com/f?sig=1" });
  return res({}, 404);
};
const storage = {};
// od 1.9.0 dane czatów są per konto: S.x = storage["a.<konto>.x"]
const S = new Proxy({}, { get: (_, k) => storage[(w.CK && w.CK.store && w.CK.store.k(k)) || k] });
w.chrome = {
  runtime: { getManifest: () => ({ version: "1.0.0" }), sendMessage: async m => { w.__sent.push(m); return { ok: true }; }, onMessage: { addListener: fn => { w.__onMsg = fn; } } },
  storage: { local: {
    get: async keys => Object.fromEntries([].concat(keys).filter(k => k in storage).map(k => [k, JSON.parse(JSON.stringify(storage[k]))])),
    set: async obj => Object.assign(storage, JSON.parse(JSON.stringify(obj))),
    remove: async k => { delete storage[k]; }
  }, onChanged: { addListener() {} } }
};
w.__sent = [];
w.TextEncoder = TextEncoder;
storage.update = { checkedAt: Date.now(), current: "1.0.0", latest: "1.1.0", url: "https://github.com/justPLguy/chatkit-pro/releases/tag/chrome-v1.1.0", available: true };
w.confirm = () => true;
w.prompt = () => "Folder Test";
const downloads = [];
w.URL.createObjectURL = b => { downloads.push(b); return "blob:x"; };
w.URL.revokeObjectURL = () => {};
w.HTMLAnchorElement.prototype.click = function () { downloads.push({ name: this.download }); };
w.navigator.clipboard = { writeText: async t => { w.__clip = t; } };

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));

const sleep = ms => new Promise(r => setTimeout(r, ms));
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); process.exitCode = 1; } else console.log("ok  -", m); };

(async () => {
  await sleep(2600); // znaczniki: 1,5 s na „zatrzymanie się” na czacie + zapytanie
  const root = w.document.getElementById("chatkit-pro-host").shadowRoot;
  const $ = s => root.querySelector(s);
  const $$ = s => [...root.querySelectorAll(s)];
  const btn = t => $$("button").find(b => b.textContent.trim().startsWith(t));
  // od 1.10.0: pionowe menu (grupy) + podzakładki
  const nav = async (g, sub) => { $(`#rail [data-g="${g}"]`).click(); await sleep(30); if (sub) { const b = $(`#tabs [data-t="${sub}"]`); if (b && !b.classList.contains("active")) b.click(); await sleep(30); } };

  // timestamps — także gdy ChatGPT nadpisze klasy <html> i usunie styl z <head>
  w.document.documentElement.className = "dark";
  assert(w.document.querySelector('[data-message-id="m1"]').getAttribute("data-ck-ts"), "znacznik czasu na wiadomości");
  assert(w.document.getElementById("chatkit-pro-ts-style"), "styl znaczników obecny");
  // nowy układ DOM ChatGPT (XI 2026): data-conversation-role + data-chatgpt-search-message-ids
  w.document.querySelectorAll("[data-message-id]").forEach(e => e.remove());
  const nu = w.document.createElement("div");
  nu.innerHTML = '<main><section class="turn"><h4 class="sr-only" data-conversation-role="user">Twoja wiadomość:</h4><div data-chatgpt-search-message-ids="m1">[obraz]</div><div><div data-chatgpt-search-message-ids="m1">Hej</div></div></section>' +
    '<section class="turn"><h4 class="sr-only" data-conversation-role="assistant">ChatGPT:</h4><div data-chatgpt-search-message-ids="m2"><p>Cześć</p></div></section></main>';
  w.document.body.appendChild(nu);
  await sleep(1000);
  const turnsEls = [...w.document.querySelectorAll("section.turn")];
  assert(turnsEls.every(e => e.getAttribute("data-ck-ts")) && !w.document.querySelector("h4[data-ck-ts]"), "znaczniki na widocznym kontenerze, nie na ukrytym h4: " + w.CK.tsDebug().tryb);
  assert(turnsEls[0].getAttribute("data-ck-role") === "user", "rola na kontenerze (wyrównanie do prawej)");
  assert(w.document.querySelectorAll("[data-ck-ts]").length === 2, "jedna data na wiadomość (wiadomość z obrazkiem nie dostaje dwóch)");

  // ikona na pasku Chrome → wiadomość ck-toggle otwiera panel
  w.__onMsg({ type: "ck-toggle" }); await sleep(300);
  assert($("#panel").classList.contains("open"), "kliknięcie ikony wtyczki otwiera panel");
  assert($(".modal") && $(".modal").textContent.includes("Witaj w ChatKit Pro"), "karta powitalna przy pierwszym otwarciu");
  btn("Zaczynamy").click(); await sleep(100);
  assert(!$(".modal") && storage.welcomeSeen, "powitanie zamknięte i zapamiętane");
  assert($("#upd").style.display === "flex" && $("#upd").textContent.includes("1.1.0") && $("#upd a").href.endsWith("chrome-v1.1.0"), "pasek: dostępna nowa wersja 1.1.0 z linkiem");
  $("#upd .ic").click();
  assert($("#upd").style.display === "none", "pasek można ukryć do następnej wersji");
  let rows = $$("#list .item");
  assert(rows.length === 3, "3 czaty na liście: " + rows.length);
  assert(rows[0].textContent.includes("Nowy czat"), "sortowanie: najnowszy pierwszy");

  // odświeżanie: nowy czat pojawia się po ↻
  chats.push({ id: "c9", title: "Świeży czat", update_time: now, create_time: now });
  btn("↻").click(); await sleep(400);
  assert($$("#list .item").length === 4 && $$("#list .item")[0].textContent.includes("Świeży"), "↻ dociąga nowy czat");

  // filtr starsze niż 30 dni
  const older = $$("#filters input[type=number]")[0];
  older.value = "30"; older.dispatchEvent(new w.Event("input"));
  assert($$("#list .item").length === 1, "filtr starsze niż 30 dni");
  older.value = ""; older.dispatchEvent(new w.Event("input"));

  // shift-zakres
  rows = $$("#list .item");
  rows[0].dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  $$("#list .item")[2].dispatchEvent(new w.MouseEvent("click", { bubbles: true, shiftKey: true }));
  assert($("#status").textContent.includes("zaznaczono 3"), "shift+klik zaznacza zakres: " + $("#status").textContent);

  // gwiazdka
  btn("★").click(); await sleep(100);
  assert(Object.keys(S.stars || {}).length === 3, "gwiazdki zapisane");

  // folder: nowy przez select
  const fsel = $$("#actions select")[0];
  fsel.value = "__new"; fsel.dispatchEvent(new w.Event("change")); await sleep(200);
  assert(S.folders?.length === 1 && Object.keys(S.chatFolder).length === 3, "folder utworzony i czaty przypisane");
  assert($$("#folders .frow").length === 3, "folder w pasku folderów");
  assert($$("#list .tag").length === 3, "tag folderu przy czatach");

  // eksport md
  // 1.8: bez zaznaczenia nie ma paska akcji; po zaznaczeniu — licznik i „⋯ Więcej”
  assert($("[data-selcount]") && $("[data-selcount]").textContent.includes("3"), "licznik zaznaczonych w pasku");
  $$("#actions button").find(x => x.textContent.startsWith("⋯")).click(); await sleep(50);
  $$(".popmenu .pmi").find(x => x.textContent.includes("Eksport")).click(); await sleep(50);
  assert($(".modal .fmtlist"), "okno eksportu z formatami");
  $$(".modal button").find(x => x.textContent.includes("Eksport")).click(); await sleep(1500);
  assert(downloads.some(d => d.name && d.name.endsWith(".md")), "eksport md pobrany");
  const md = w.CK._export.toMarkdown({ id: "x", title: "T", create_time: now, update_time: now, msgs: w.CK.linearize(conv) });
  assert(md.includes("Hej **świecie**") && md.includes("```js"), "markdown zawiera treść");
  assert(w.CK._export.mdLite("a `b` **c**\n```\n<x>\n```").includes("<pre><code>&lt;x&gt;</code></pre>"), "mdLite escapuje kod");

  // usuń zaznaczone (odznacz 2, zostaw 1)
  $$("#list .item")[1].dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  $$("#list .item")[2].dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  const before = calls.length;
  btn("Usuń").click(); await sleep(800);
  const patches = calls.slice(before).filter(c => c.method === "PATCH");
  assert(patches.length === 1 && JSON.parse(patches[0].body).is_visible === false, "usunięto 1 czat przez PATCH is_visible:false");
  assert($$("#list .item").length === 3, "lista po usunięciu: 3");

  // archiwum
  await nav("chats", "archive"); await sleep(400);
  assert($$("#list .item").length === 1, "archiwum wczytane");
  $$("#list .item")[0].dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  btn("↩ Przywróć").click(); await sleep(600);
  const unarch = calls.filter(c => c.method === "PATCH" && c.body && JSON.parse(c.body).is_archived === false);
  assert(unarch.length === 1, "przywrócenie z archiwum");

  // 1.8.1: czaty z przypiętych projektów (nie ma ich w /conversations)
  w.__projChat = true;
  { const src = w.CK.sources.chats, before = src.items.length;
    const n = await src.mergeProjects();
    assert(n === 1 && src.items.some(i => i.key === "pp1" && i.gizmo === "g-p-api1") && src.items.length === before + 1, "1.8.1: dociąga czaty z przypiętego projektu");
    assert(await src.mergeProjects() === 0, "1.8.1: bez duplikatów przy ponownym dociąganiu");
    src.items = src.items.filter(i => i.key !== "pp1"); src.offset--; src.persist(); }
  w.__projChat = false;
  // biblioteka
  await nav("files"); await sleep(400);
  assert($$("#list .item").length === 2, "biblioteka strona 1");
  btn("Wczytaj wszystkie").click(); await sleep(800);
  assert($$("#list .item").length === 3, "biblioteka wszystkie strony");
  assert($$("#list .item")[0].textContent.includes("a.png"), "sortowanie po dacie");
  const typeSel = $$("#filters select")[2];
  typeSel.value = "gen"; typeSel.dispatchEvent(new w.Event("change"));
  assert($$("#list .item").length === 1, "filtr wygenerowane");
  typeSel.value = "all"; typeSel.dispatchEvent(new w.Event("change"));
  const sortSel = $$("#filters select")[0];
  sortSel.value = "big"; sortSel.dispatchEvent(new w.Event("change"));
  assert($$("#list .item")[0].textContent.includes("1,9 MB"), "sortowanie po rozmiarze + format rozmiaru");
  btn("Zaznacz widoczne").click();
  assert($("#status").textContent.includes("zaznaczono 3"), "zaznacz widoczne: " + $("#status").textContent);
  btn("⬇ Pobierz zaznaczone").click(); await sleep(1500);
  w.__sent = w.__sent.filter(m => m.type === "ck-download");
  assert(w.__sent.length === 3 && w.__sent[0].url.startsWith("https://files.oaiusercontent.com") && /^ChatGPT-Library-\d{4}-\d\d-\d\d\/a\.png$/.test(w.__sent.find(m => m.filename.endsWith("a.png")).filename), "pobieranie zaznaczonych: " + JSON.stringify(w.__sent[0]));
  const b2 = calls.length;
  btn("Usuń zaznaczone").click(); await sleep(800);
  const del = calls.slice(b2).filter(c => c.url.includes("delete-batch"));
  const files = JSON.parse(del[0].body).files;
  assert(del.length === 1 && files.length === 3 && files[0].parent_directory_id.startsWith("libdir_") && files[0].library_file_id.startsWith("libfile_"), "delete-batch z poprawnym payloadem");
  assert($$("#list .item").length === 0, "biblioteka pusta po usunięciu");

  // 1.4.0: przełącznik Obrazy / Pliki / Wszystko
  const catSel = $$("#filters select")[1];
  catSel.value = "file"; catSel.dispatchEvent(new w.Event("change")); await sleep(600);
  const pdfRow = $$("#list .item").find(r => r.textContent.includes("raport.pdf"));
  assert($$("#list .item").length === 2 && pdfRow && !$$("#list .item").some(r => r.textContent.includes("foto.jpeg")), "tryb Pliki: tylko nie-obrazy, bez folderów");
  assert(pdfRow.querySelector("a.badge.lnk")?.getAttribute("href") === "/c/c-abc", "plik ma link do czatu");
  { const cs = $$("#filters select")[1]; cs.value = "all"; cs.dispatchEvent(new w.Event("change")); } await sleep(600);
  assert($$("#list .item").length === 3, "tryb Wszystko: pliki i obrazy");
  // 1.4.0: pliki z usuniętych czatów — c-gone (404) jest usunięty, c-abc (200, np. czat z projektu) istnieje
  btn("🔎 Z usuniętych czatów").click(); await sleep(4500);
  assert($$("#list .item").length === 1 && $$("#list .item")[0].textContent.includes("stary.zip") && $$("#list .item")[0].textContent.includes("czat usunięty"), "filtr: pliki z usuniętych czatów");
  assert(/Pliki z usuniętych czatów: 1/.test($("#msg").textContent), "komunikat o plikach z usuniętych czatów: " + $("#msg").textContent);
  { const cs = $$("#filters select").find(x => [...x.options].some(o => o.value === "gone")); cs.value = "all"; cs.dispatchEvent(new w.Event("change")); }
  // 1.4.0: kosz — tylko podgląd
  { const cs = $$("#filters select")[1]; cs.value = "trash"; cs.dispatchEvent(new w.Event("change")); } await sleep(600);
  assert($$("#list .item").length === 1 && $$("#list .item")[0].textContent.includes("w-koszu.txt") && !btn("Usuń zaznaczone") && !btn("🔎"), "kosz: podgląd bez usuwania");
  const cs2 = $$("#filters select")[1]; cs2.value = "image"; cs2.dispatchEvent(new w.Event("change")); await sleep(600);

  // duży widok
  btn("⛶").click(); await sleep(50);
  assert($("#panel").classList.contains("big"), "duży widok");

  const tab = name => $$("#tabs button").find(b => b.textContent.trim() === name);

  // ===== ETAP 2 =====
  // prompty: pakiet startowy + wstawienie ze zmiennymi
  assert(w.CK.store.data.prompts.length === 10 && w.CK.store.data.prompts[0].title === "Streść tekst", "pakiet startowy PL (10 promptów)");
  await nav("prompts"); await sleep(100);
  assert($$("#tabs [data-t^='prompts:']").length === 3, "1.10: podzakładki Promptów: Biblioteka, Historia, Skróty");
  assert($('#rail [data-g="calendar"]') && $('#rail [data-g="profiles"]'), "1.10: Kalendarz i Profile mają własne pozycje w menu");
  await nav("calendar"); assert($('#rail .rb.active')?.dataset.g === "calendar", "1.10: aktywna pozycja menu jest podświetlona");
  await nav("prompts"); await sleep(100); assert($("#rail .rb.active")?.dataset.g === "prompts", "1.10: podświetlenie przechodzi na Prompty");
  assert($$(".card").length === 10, "zakładka Prompty pokazuje karty");
  const p0 = w.CK.store.data.prompts[0];
  const usePromise = w.CK.prompts.use(p0); await sleep(100);
  const fields = $$(".modal input, .modal textarea");
  assert(fields.length === 2 && fields[0].value === "5", "formularz zmiennych z wartością domyślną");
  fields[1].value = "Ala ma kota";
  btn("Wstaw").click(); await usePromise;
  assert(w.document.getElementById("prompt-textarea").value.includes("w 5 punktach") && w.document.getElementById("prompt-textarea").value.includes("Ala ma kota"), "prompt wstawiony do pola wiadomości");
  assert(w.CK.prompts.vars("a {{x}} b {{y|dom}} {{x}}").length === 2, "parsowanie zmiennych bez duplikatów");

  // przyciski zaznaczenia mają napisy od razu (bez otwierania minimapy)
  const mmRoot = w.document.getElementById("chatkit-pro-minimap").shadowRoot;
  assert(mmRoot.querySelector("#selnote").textContent.includes("Notatka") && mmRoot.querySelector("#selcopy").textContent.includes("Zakładka"), "przyciski notatki/zakładki z napisami bez otwierania minimapy");
  // Ctrl+klik „otwórz” = nowa karta, panel zostaje
  let opened = null; w.open = u => { opened = u; };
  assert(w.CK.openChat("abc", { ctrlKey: true }) === "tab" && opened === "/c/abc", "Ctrl+klik otwiera czat w nowej karcie");

  // minimapa + zakładka na wiadomości
  await w.CK.minimap.open(); await sleep(300);
  const mm = w.document.getElementById("chatkit-pro-minimap").shadowRoot;
  assert(mm.querySelectorAll(".e").length === 1, "minimapa: 1 pytanie w spisie");
  mm.querySelector(".e .act span").click(); await sleep(100);
  assert(Object.keys(w.CK.store.data.bookmarks).length === 1, "zakładka zapisana z minimapy");
  await nav("tools", "notes"); await sleep(100);
  assert($$(".card").length === 1, "zakładka widoczna w panelu");

  // reguły sprzątania
  await nav("tools", "clean"); await sleep(100);
  btn("📋 Szablony reguł").click(); await sleep(50);
  assert($$(".modal input[type=checkbox]").length === 6, "6 szablonów reguł");
  $$(".modal input[type=checkbox]").slice(4).forEach(c => { c.checked = true; });
  $$(".modal button").find(b => b.textContent === "Dodaj").click(); await sleep(200);
  assert(w.CK.store.data.rules.length === 2 && $$(".card").length === 3 && $$(".card")[2].textContent.includes("Udostępnione linki"), "przykładowe reguły dodane");

  // statystyki
  await nav("tools", "stats"); await sleep(100);
  await nav("chats"); await sleep(50); await nav("tools"); await sleep(50);
  assert($("#tabs .tab.active") && $("#tabs .tab.active").dataset.t === "stats", "1.10: grupa pamięta ostatnią podzakładkę");
  assert($$(".kpi").length >= 8 && $$(".barrow").length >= 12, "statystyki: kafelki + 12 miesięcy");

  // pasek boczny ChatGPT: gwiazdka i folder
  w.CK.store.data.stars["22222222-2222-3333-4444-555555555555"] = true; await w.CK.store.save("stars"); await sleep(600);
  assert(w.document.querySelector('nav a[href^="/c/2222"]').hasAttribute("data-ck-star"), "gwiazdka w pasku bocznym ChatGPT");

  // klasyczny tryb ciemny
  w.CK.store.data.settings.classicDark = true; await w.CK.store.save("settings");
  assert(w.document.getElementById("chatkit-pro-classic-dark").textContent.includes("--main-surface-primary"), "klasyczny tryb ciemny włączony");

  // ustawienia + zmiana języka
  $("#setbtn").click(); await sleep(100);
  assert($(".pane select"), "ustawienia renderują się");
  const langSel = $(".pane select"); langSel.value = "de"; langSel.dispatchEvent(new w.Event("change")); await sleep(200);
  assert($$("#rail .rb").some(b => b.textContent === "Werkzeuge") && $$("#rail .rb").some(b => b.textContent === "Dateien"), "przełączenie języka na niemiecki");
  langSel.value = "fr"; langSel.dispatchEvent(new w.Event("change")); await sleep(200);
  assert($$("#rail .rb").some(b => b.textContent === "Discussions") && $$("#rail .rb").some(b => b.textContent === "Outils"), "przełączenie języka na francuski");
  // 1.10: sekcje ustawień i wyszukiwarka
  assert($$(".sec").length === 8, "1.10: ustawienia w 8 sekcjach");
  assert($(".sec.fixed.open .about") && $(".about .rate .abbtn").href.includes("/reviews") && $(".about .kofi .abbtn").href.includes("ko-fi.com"), "1.10: „O wtyczce” zawsze rozwinięte, z oceną w sklepie i Ko-fi");
  const sq = $(".setq"); sq.value = "Outils de"; sq.dispatchEvent(new w.Event("input"));
  const want = $(".sec[data-sec='chat'] label.chk").textContent.trim();
  sq.value = want; sq.dispatchEvent(new w.Event("input"));
  assert($$(".sec").filter(x => x.style.display !== "none").length === 1 && $$(".sec.found label.chk").filter(x => x.style.display !== "none").length === 1, "1.10: szukanie w ustawieniach zostawia pasującą pozycję");
  sq.value = "qqqzzz"; sq.dispatchEvent(new w.Event("input"));
  assert($$(".pane .empty").some(x => x.style.display !== "none"), "1.10: komunikat, gdy nic nie pasuje");

  // ===== v1.2.0 =====
  // ZIP: poprawna struktura (sygnatury, liczba plików)
  {
    const blob = w.CK.zip([{ name: "a.md", data: "x" }, { name: "a.md", data: "y" }]);
    const buf = Buffer.from(await new Promise(r => { const fr = new w.FileReader(); fr.onload = () => r(fr.result); fr.readAsArrayBuffer(blob); }));
    const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    assert(buf.readUInt32LE(0) === 0x04034b50 && eocd > 0 && buf.readUInt16LE(eocd + 10) === 2 && buf.includes(Buffer.from("a (2).md")), "ZIP: nagłówki, 2 pliki, unikalne nazwy");
  }
  // eksport do ZIP (plik na czat)
  {
    const dl = []; const orig = w.CK.download; w.CK.download = (n, d) => dl.push({ n, d });
    const r = await w.CK.exportChats(["c1", "c2"], "zip-json", () => {});
    w.CK.download = orig;
    assert(r.ok === 2 && dl.length === 1 && dl[0].n.endsWith(".zip") && dl[0].d instanceof w.Blob && dl[0].d.size > 200, "eksport ZIP: jeden plik .zip z 2 czatami");
    const j = JSON.parse(w.CK._export.toJson({ id: "c9", title: "T", create_time: now, update_time: now, msgs: [{ role: "user", text: "hej", time: now }] }));
    assert(j.url.endsWith("/c/c9") && j.messages[0].role === "user" && j.created, "eksport JSON: struktura czatu");
  }
  // kod: wyciąganie bloków, nazwy plików, liczniki
  assert(JSON.stringify(w.CK.extractCode("a\n```python\nprint(1)\n```\nb")) === JSON.stringify([{ lang: "python", code: "print(1)\n" }]), "kod: blok ``` z językiem");
  assert(w.CK.codeFileName("Mój czat", "TypeScript", 2) === "Mój czat-2.ts" && w.CK.codeExt("C#") === "cs" && w.CK.codeExt("nieznany") === "txt", "kod: rozszerzenia plików");
  const st = w.CK.chatStats([{ role: "user", text: "Ala ma kota" }, { role: "assistant", text: "Zażółć gęślą" }]);
  assert(st.messages === 2 && st.words === 5 && st.chars === 23 && st.tokens === 6, "liczniki: wiadomości, słowa, znaki, tokeny");
  // przycisk „Zapisz” przy bloku kodu
  {
    const main = w.document.createElement("main");
    main.innerHTML = '<div class="markdown"><pre><div><div>python</div><button>Copy</button></div><div><code class="whitespace-pre">print("hi")</code></div></pre></div>';
    w.document.body.append(main);
    const pre = main.querySelector("pre");
    assert(w.CK._code.codeBlockFrom(main.querySelector("code")) === pre && w.CK._code.langOf(pre) === "python", "kod: wykrycie bloku i języka z nagłówka");
    pre.getBoundingClientRect = () => ({ top: 100, bottom: 300, left: 50, right: 650, width: 600, height: 200 });
    pre.dispatchEvent(new w.MouseEvent("mouseover", { bubbles: true }));
    const cbtn = w.document.getElementById("chatkit-pro-code").shadowRoot.querySelector("button");
    assert(cbtn.style.display === "flex" && cbtn.textContent.includes("💾"), "kod: przycisk pojawia się nad blokiem");
    const dl = []; const orig = w.CK.download; w.CK.download = (n, d) => dl.push({ n, d });
    cbtn.click(); w.CK.download = orig;
    assert(dl.length === 1 && dl[0].n.endsWith(".py") && dl[0].d.startsWith('print("hi")'), "kod: zapis bloku do pliku .py");
    main.remove();
  }
  // szerokość czatu i czcionka
  w.CK.store.data.settings.chatWidth = 1200; w.CK.store.data.settings.fontSize = 17; await w.CK.store.save("settings"); await sleep(50);
  const lookCss = w.document.getElementById("chatkit-pro-look").textContent;
  assert(lookCss.includes("--thread-content-max-width: 1200px") && lookCss.includes("font-size: 17px"), "wygląd: szerokość 1200 px i czcionka 17 px");
  w.CK.store.data.settings.chatWidth = 0; w.CK.store.data.settings.fontSize = 0; await w.CK.store.save("settings"); await sleep(50);
  assert(w.document.getElementById("chatkit-pro-look").textContent.trim() === "", "wygląd: domyślnie nic nie zmienia");
  assert(w.CK.lookCss(2000, 0).includes("100%"), "wygląd: pełna szerokość");
  if (!$$(".pane input[type=range]").length) { $("#setbtn").click(); await sleep(100); }
  assert($$(".pane input[type=range]").length === 2, "ustawienia: 2 suwaki (szerokość, czcionka)");

  // suwak działa wielokrotnie, także gdy obiekt ustawień zostanie podmieniony (storage.onChanged)
  {
    const rng = $$(".pane input[type=range]")[0];
    const move = async i => { rng.value = i; rng.dispatchEvent(new w.Event("input")); rng.dispatchEvent(new w.Event("change")); await sleep(30); };
    await move(2); const a1 = w.CK.store.data.settings.chatWidth;
    w.CK.store.data.settings = { ...w.CK.store.data.settings }; // jak po chrome.storage.onChanged
    await move(5); const a2 = w.CK.store.data.settings.chatWidth;
    w.CK.store.data.settings = { ...w.CK.store.data.settings };
    rng.parentElement.querySelector("button").click(); await sleep(30);
    assert(a1 === 900 && a2 === 1200 && w.CK.store.data.settings.chatWidth === 0, "suwak: kolejne zmiany i ↺ działają za każdym razem");
  }
  // czytelne znaczniki czasu
  {
    const n = new Date(2026, 10, 17, 23, 0);
    w.CK.locale = "pl-PL";
    const f = x => w.CK.fmtStamp(x.getTime(), n);
    const r = [f(new Date(2026, 10, 17, 1, 30)), f(new Date(2026, 10, 16, 23, 10)), f(new Date(2026, 10, 13, 1, 30)), f(new Date(2025, 2, 5, 9, 0))];
    console.log("    znaczniki:", r.join(" | "));
    assert(r[0].endsWith("01:30") && /^(Dziś|Today|Aujourd|Heute)/.test(r[0]) && /^(Wczoraj|Yesterday|Hier|Gestern)/.test(r[1]) && r[2].includes("13") && r[3].includes("2025"), "znaczniki czasu: dziś / wczoraj / dzień tygodnia / rok");
  }

  assert(w.CK.lookCss(0, 18).includes("main [data-chatgpt-search-message-ids] :is(p, li") && w.CK.lookCss(0, 18).includes("main [data-ck-role]"), "czcionka: obejmuje treść odpowiedzi i pytań");
  {
    const labels = [...w.document.querySelectorAll("[data-ck-ts]")].map(e => e.getAttribute("data-ck-role") + "=" + e.getAttribute("data-ck-ts"));
    console.log("    etykiety:", labels.join(" | "));
    assert(!/order\s*:/.test(w.document.getElementById("chatkit-pro-ts-style").textContent), "znaczniki czasu: bez order (kontenery display: contents)");
    assert(labels.length && labels.every(l => l.startsWith("user=👤") || l.startsWith("assistant=🤖 ChatGPT")), "znaczniki czasu: podpis roli (👤 Ty / 🤖 ChatGPT)");
  }

  // przypomnienie o kopii zapasowej
  {
    if (!w.CK.store.data.folders.length) { w.CK.store.data.folders.push({ id: "fx", name: "X" }); await w.CK.store.save("folders"); }
    const day = 86400000, bakBox = () => $("#bak");
    w.CK.store.data.settings.backupEvery = 7;
    w.CK._backup.set({ firstSeen: Date.now() - 3 * day, lastBackup: 0, backupSnooze: 0 });
    const early = bakBox().style.display;
    w.CK._backup.set({ firstSeen: Date.now() - 10 * day });
    const shown = bakBox().style.display === "flex" && bakBox().querySelectorAll("button").length === 2;
    const dl = []; const orig = w.CK.download; w.CK.download = (n, d) => dl.push({ n, d });
    bakBox().querySelector("button.go").click(); await sleep(30); w.CK.download = orig;
    const after = bakBox().style.display;
    assert(early === "none" && shown && dl.length === 1 && dl[0].n.startsWith("chatkit-pro-backup-") && JSON.parse(dl[0].d).folders.length && after === "none" && storage.lastBackup > 0,
      "kopia: przypomnienie po 7 dniach, „Zrób kopię” pobiera JSON i chowa pasek");
    w.CK._backup.set({ lastBackup: Date.now() - 8 * day });
    const again = bakBox().style.display;
    $$("#bak button")[1].click(); await sleep(30);
    const snoozed = bakBox().style.display;
    w.CK._backup.set({ backupSnooze: 0 }); w.CK.store.data.settings.backupEvery = 0; await w.CK.store.save("settings"); await sleep(30);
    assert(again === "flex" && snoozed === "none" && bakBox().style.display === "none", "kopia: „Później” odkłada, „nigdy” wyłącza");
    w.CK.store.data.settings.backupEvery = 7; await w.CK.store.save("settings");
  }

  // prośba o ocenę (od 1.6.0)
  {
    const day = 86400000, rb = () => $("#rate");
    w.CK._backup.set({ firstSeen: Date.now() - 1 * day, lastBackup: Date.now(), backupSnooze: 0 });
    w.CK._rate.set({ opens: 9, snoozeUntil: 0, snoozed: 0, done: false });
    const tooEarly = rb().style.display;
    w.CK._backup.set({ firstSeen: Date.now() - 4 * day });
    w.CK._rate.set({ opens: 2 });
    const fewOpens = rb().style.display;
    w.CK._rate.set({ opens: 5 });
    const shown = rb().style.display === "flex" && rb().textContent.includes("⭐");
    w.CK._backup.set({ firstSeen: Date.now() - 10 * day, lastBackup: Date.now() - 30 * day }); // przypomnienie o kopii widoczne
    const withBackup = rb().style.display;
    w.CK._backup.set({ lastBackup: Date.now() });
    [...rb().querySelectorAll("button")].find(b => !b.classList.contains("go") && !b.classList.contains("x")).click(); await sleep(20);
    const later = rb().style.display, st = { ...w.CK._rate.state() };
    w.CK._rate.set({ snoozeUntil: 0 });
    const noLaterBtn = rb().querySelectorAll("button").length === 2;
    const opened = [], ow = w.open; w.open = u => { opened.push(u); };
    rb().querySelector("button.go").click(); await sleep(20); w.open = ow;
    assert(tooEarly === "none" && fewOpens === "none" && shown && withBackup === "none", "ocena: najwcześniej po 3 dniach i 5 otwarciach panelu, nie razem z przypomnieniem o kopii");
    assert(later === "none" && st.snoozed === 1 && st.snoozeUntil > Date.now() && noLaterBtn, "ocena: „Później” tylko raz (za 14 dni)");
    assert(opened[0] === w.CK.REVIEW_URL && /reviews/.test(opened[0]) && rb().style.display === "none" && storage.rateAsk && storage.rateAsk.done === true, "ocena: „Oceń” otwiera opinie w sklepie i więcej nie pyta (" + opened[0] + ")");
  }

  // masowa zmiana nazw: logika tytułów
  {
    const r = w.CK.renameTitle;
    assert(r("Plan", "prefix", "[Praca]") === "[Praca] Plan" && r("[Praca] Plan", "prefix", "[Praca]") === "[Praca] Plan" &&
      r("Plan", "suffix", "(old)") === "Plan (old)" && r("[Praca] Plan", "remove", "[Praca]") === "Plan" &&
      r("Test test", "replace", "test", "próba") === "Test próba" && r("x", "remove", "x") === "x", "zmiana nazw: prefiks, sufiks, usuń, zamień (bez pustych tytułów)");
  }
  // prompty v2: ulubione na górze, kolejność, tagi
  {
    const P = w.CK.prompts;
    w.CK.store.data.prompts = [
      { id: "pa", title: "A", text: "a", uses: 5, tags: ["mail"] },
      { id: "pb", title: "B", text: "b", uses: 1 },
      { id: "pc", title: "C", text: "c", uses: 9, fav: true, tags: ["kod", "mail"] }];
    await w.CK.store.save("prompts");
    assert(P.sorted(P.list(), "manual").map(x => x.id).join() === "pc,pa,pb" && P.sorted(P.list(), "uses").map(x => x.id).join() === "pc,pa,pb", "prompty: ulubiony zawsze pierwszy");
    await P.move("pb", "pa");
    assert(P.list().map(x => x.id).join() === "pb,pa,pc", "prompty: przeciągnięcie zmienia kolejność");
    await P.toggleFav("pc");
    assert(P.sorted(P.list(), "manual").map(x => x.id).join() === "pb,pa,pc" && !P.list()[2].fav, "prompty: przełączanie ulubionego");
    assert(JSON.stringify(P.normTags(" Mail, #kod ,mail")) === JSON.stringify(["mail", "kod"]) && P.tags()[0][0] === "mail", "prompty: tagi (normalizacja, liczniki)");
  }

  // włącznik wtyczki + przywracanie usuniętych elementów
  {
    const host = w.document.getElementById("chatkit-pro-host"), mmHost = w.document.getElementById("chatkit-pro-minimap");
    w.CK.store.data.enabled = false; await w.CK.store.save("enabled"); await sleep(50);
    const offOk = host.style.display === "none" && mmHost.style.display === "none" && !w.document.querySelector("[data-ck-ts]") && !$("#panel").classList.contains("open");
    w.CK.store.data.enabled = true; await w.CK.store.save("enabled"); await sleep(3200);
    const onOk = host.style.display === "" && mmHost.style.display === "" && !!w.document.querySelector("[data-ck-ts]");
    assert(offOk && onOk, "włącznik: wyłączenie chowa wszystko, włączenie przywraca bez przeładowania");
    host.remove(); mmHost.remove(); await sleep(50);
    assert(host.isConnected && mmHost.isConnected, "strażnik: ChatGPT usunął elementy wtyczki → wracają");
  }

  // 1.3.0: nowa wiadomość w otwartym czacie dostaje czas od razu (bez ponownego pobierania)
  {
    const b0 = calls.length;
    const nm = w.document.createElement("div");
    nm.setAttribute("data-message-id", "m9"); nm.setAttribute("data-message-author-role", "user"); nm.textContent = "Nowa wiadomość";
    w.document.body.appendChild(nm); await sleep(3300);
    const got = calls.slice(b0).filter(c => c.url.includes("/conversation/")).length;
    assert(nm.hasAttribute("data-ck-ts") && /👤/.test(nm.getAttribute("data-ck-ts")) && got === 0, "znaczniki: nowa wiadomość od razu z godziną, bez zapytania");
    nm.remove();
  }
  // 1.3.0: chowanie w pasku bocznym po archiwizacji/usunięciu (bez F5)
  {
    const NAV = "22222222-2222-3333-4444-555555555555";
    w.CK.sidebarGone([NAV]); await sleep(30);
    const link = w.document.querySelector(`nav a[href="/c/${NAV}"]`);
    const hidden = link.closest("[data-ck-gone]");
    const css = w.document.getElementById("chatkit-pro-sidebar").textContent;
    assert(hidden && css.includes("[data-ck-gone]") && w.location.pathname.includes("11111111"), "pasek boczny: zarchiwizowany/usunięty czat znika od razu (otwarty czat zostaje)");
  }
  // 1.3.0: tagi
  {
    const T = w.CK.tags;
    await T.add(["c1", "c3"], "#Praca, kod");
    await T.add(["c3"], ["Pomysły na  wakacje"]);
    const ok1 = JSON.stringify(T.of("c1")) === JSON.stringify(["praca", "kod"]) && T.of("c3").includes("pomysły-na-wakacje") && T.all()[0][1] === 2;
    await T.rename("kod", "code"); await T.remove(["c1"], "praca");
    const ok2 = JSON.stringify(T.of("c1")) === JSON.stringify(["code"]) && T.of("c3").includes("code") && !("c2" in w.CK.store.data.chatTags);
    assert(ok1 && ok2, "tagi: dodawanie, normalizacja, zmiana nazwy, usuwanie");
    w.CK.ui.showTag("code"); await sleep(100);
    const vis = $$("#list .item").map(r => r.textContent);
    assert(vis.length === 2 && vis.every(x => x.includes("#code")) && $$("#folders .frow.active").some(r => r.textContent.includes("#code")), "tagi: filtr w panelu i znaczki w wierszach");
    w.CK.ui.filters.chats.tag = ""; w.CK.ui.filters.chats.q = "#pomy"; w.CK.ui.rerender(); await sleep(50);
    assert($$("#list .item").length === 1, "tagi: „#tag” w wyszukiwarce");
    w.CK.ui.filters.chats.q = ""; w.CK.ui.rerender();
    assert(S.chatTags && S.chatTags.c3.length === 3 && !S.chatTags.c2, "tagi: zapisane w chrome.storage");
  }
  // 1.3.0: szybki skok
  {
    const r = w.CK.palette.results("sredni");
    const r2 = w.CK.palette.results("#code").filter(x => x.kind === "chat").map(x => x.id).sort().join();
    const r3 = w.CK.palette.results("folder test");
    assert(r[0] && r[0].kind === "chat" && r[0].id === "c3" && r2 === "c1,c3" && r3.some(x => x.kind === "folder"), "szybki skok: bez polskich znaków, #tag, foldery");
  }
  // 1.3.0: licznik przy polu wiadomości
  {
    const a = w.CK.countText("Ala ma kota."), b = w.CK.countText("日本語のテキスト");
    assert(a.chars === 12 && a.words === 3 && a.tokens === 3 && b.tokens === 8, "licznik: znaki, słowa, ~tokeny (też CJK)");
  }
  // 1.3.0: eksport z nagłówkiem YAML + wybrane wiadomości (świeże pobranie)
  {
    w.CK.store.data.stars.c1 = true;
    const fm = w.CK._export.toFrontmatter({ id: "c1", title: 'Plan "Q4"', create_time: now, update_time: now, msgs: w.CK.linearize(conv) });
    assert(fm.startsWith("---\ntitle: \"Plan \\\"Q4\\\"\"") && fm.includes("tags:\n  - \"chatgpt\"\n  - \"code\"") && fm.includes("starred: true") && fm.includes("## 👤"), "eksport: Markdown z nagłówkiem YAML (tytuł, tagi, gwiazdka)");
    const b0 = calls.length, d0 = downloads.length;
    let seen = 0;
    const res2 = await w.CK.exportChats(["c3"], "pick", () => {}, null, { pick: async c => { seen = c.msgs.length; return { msgs: c.msgs.slice(0, 1), format: "obs" }; } });
    const got = calls.slice(b0).filter(c => /\/conversation\/c3$/.test(c.url)).length;
    assert(res2.ok === 1 && seen === 2 && got === 1 && downloads.length > d0, "eksport: wybrane wiadomości, czat pobrany na świeżo");
  }

  // 1.3.0: przenoszenie do Projektu ChatGPT
  {
    const a = w.document.createElement("a"); a.href = "/g/g-p-dom1/project"; a.textContent = "Projekt z paska";
    w.document.querySelector("nav").appendChild(a);
    const list = await w.CK.projects.list();
    const b0 = calls.length;
    const ok = await w.CK.projects.move("c2", "g-p-dom1");
    const p = calls.slice(b0).find(c => c.method === "PATCH");
    assert(list.map(x => x.id).sort().join() === "g-p-api1,g-p-dom1" && list.some(x => x.name === "Projekt z paska") && ok && p && JSON.parse(p.body).gizmo_id === "g-p-dom1" && p.url.endsWith("/conversation/c2"),
      "projekty: lista z paska i API, przeniesienie PATCH gizmo_id");
    a.remove();
  }

  // 1.3.0: udostępnione linki — lista
  {
    const list = await w.CK.shares.list();
    assert(list.length === 2 && list[0].url === "https://chatgpt.com/share/sh1" && list[1].title === "Udostępniony B", "udostępnione linki: lista z /shared_conversations");
    const b0 = calls.length, ok = await w.CK.shares.remove("sh1");
    const d = calls.slice(b0).filter(c => c.method === "DELETE");
    assert(ok && d.length === 1 && d[0].url.endsWith("/backend-api/share/sh1"), "udostępnione linki: usuwanie DELETE /share/{id}");
    const all = await w.CK.shares.all();
    const b1 = calls.length, ok2 = await w.CK.shares.remove("t_doc1", "doc");
    const d2 = calls.slice(b1).filter(c => c.method === "DELETE");
    assert(all.length === 3 && all[0].kind === "doc" && all[0].id === "t_doc1" && ok2 && d2[0].url.endsWith("/backend-api/share/post/t_doc1"), "udostępnione linki: wpisy z Canvas (lista + DELETE /share/post/{id})");
  }

  // 1.3.0: pakiet startowy promptów we wszystkich językach (od 1.7.0: 20)
  {
    const langs = Object.keys(w.CK.I18N), P = w.CK.prompts;
    const bad = langs.filter(l => { const s = P.starter(l); return s.length !== 10 || s.some(p => !p.title || !p.text || !P.vars(p.text).length); });
    const notEn = langs.filter(l => l !== "en" && P.starter(l)[0].title === P.starter("en")[0].title);
    assert(langs.length === 20 && !bad.length && !notEn.length, "prompty: pakiet startowy w 20 językach (bez angielskiego zastępstwa)");
    // niezmienione prompty startowe idą za językiem, zmienione zostają
    const before = w.CK.store.data.prompts;
    const pl = P.starter("pl").map(({ starter, sidx, ...x }) => x); // jak z 1.2.0 (bez znacznika)
    pl[1].text += " (moja zmiana)"; pl[2].uses = 7; pl[2].fav = true;
    w.CK.store.data.prompts = pl;
    const n = await P.retranslate("it");
    const it = P.starter("it");
    assert(n === 9 && pl[0].title === it[0].title && pl[1].title === "Popraw tekst" && pl[1].text.endsWith("(moja zmiana)") && pl[2].title === it[2].title && pl[2].uses === 7 && pl[2].fav, "prompty: zmiana języka tłumaczy niezmienione prompty startowe, zmienione zostają");
    w.CK.store.data.prompts = before;
  }

  // 1.7.0: auto-foldery (reguła „Do folderu”) i czat jako kontekst
  {
    const AF = w.CK.autoFolders, d = w.CK.store.data;
    const f = await w.CK.folders.create("Finanse");
    const items = [{ key: "a1", title: "Faktura za prąd" }, { key: "a2", title: "Przepis na zupę" }, { key: "a3", title: "Rachunek", gizmo: "g-abc123" },
      { key: "a4", title: "Inne", gizmo: "g-abc123" }, { key: "a5", title: "FAKTURA nr 2" }];
    const r1 = { target: "sort", words: "faktura, rachunek", folder: f.id, auto: true };
    assert(AF.matches(r1, items[0]) && !AF.matches(r1, items[1]) && AF.matches(r1, items[2]) && AF.matches({ ...r1, words: "przepis na zupe" }, items[1]), "auto-foldery: słowa w tytule bez wielkości liter i polskich znaków");
    assert(AF.gizmoOf("https://chatgpt.com/g/g-abc123-moj-gpt") === "g-abc123" && AF.gizmoOf("g-abc123") === "g-abc123" && AF.gizmoOf("brak") === "", "auto-foldery: ID GPT z linku");
    const r2 = { target: "sort", gpt: "https://chatgpt.com/g/g-abc123-moj-gpt", folder: f.id };
    assert(!AF.matches(r2, items[0]) && AF.matches(r2, items[3]) && !AF.matches({ target: "sort", folder: f.id }, items[0]), "auto-foldery: czaty z danego GPT, pusta reguła nic nie łapie");
    const rulesBefore = d.rules; d.rules = [{ id: "r_t", ...r1 }];
    d.chatFolder.a3 = "f_inny";
    d.chatFolder.a1 = f.id; await w.CK.folders.assign(["a1"], null); // ręcznie wyjęty z folderu → reguła go nie rusza
    const n = await AF.apply(items);
    assert(n === 1 && d.chatFolder.a5 === f.id && !d.chatFolder.a1 && d.chatFolder.a3 === "f_inny" && !d.chatFolder.a2, "auto-foldery: automatycznie tylko czaty bez folderu i niewyjęte ręcznie");
    assert(AF.candidates(r1, items).map(i => i.key).join() === "a1" && AF.candidates({ ...r1, folder: "f_nie_ma" }, items).length === 0, "auto-foldery: podgląd (ręczne uruchomienie) pomija czaty w folderach i regułę bez folderu");
    d.rules = rulesBefore; ["a1", "a3", "a5"].forEach(k => delete d.chatFolder[k]); d.autoOff = {};
    // czat jako kontekst
    const node = (id, role, txt, parent) => ({ message: { id, author: { role }, content: { content_type: "text", parts: [txt] } }, parent });
    const conv = { title: "Stary czat", current_node: "n3", mapping: { n1: node("m1", "user", "Pytanie 1", null), n2: node("m2", "assistant", "Odpowiedź 1", "n1"), n3: node("m3", "user", "Pytanie 2", "n2") } };
    const all = w.CK.context.build(conv, "all"), mine = w.CK.context.build(conv, "mine");
    assert(all.n === 3 && all.text.includes("Odpowiedź 1") && all.text.includes("Stary czat") && mine.n === 2 && !mine.text.includes("Odpowiedź 1") && mine.text.includes("Pytanie 2"), "kontekst: cały czat / tylko moje wiadomości");
    const big = { title: "Długi", current_node: "b20", mapping: {} };
    for (let i = 1; i <= 20; i++) big.mapping["b" + i] = node("x" + i, i % 2 ? "user" : "assistant", ("wiadomość " + i + " ").repeat(500), i > 1 ? "b" + (i - 1) : null);
    const bb = w.CK.context.build(big, "all");
    assert(bb.cut > 0 && bb.n + bb.cut === 20 && bb.text.length < w.CK.context.LIMIT + 400 && bb.text.includes("wiadomość 20"), "kontekst: długi czat obcięty do ostatnich wiadomości");
  }

  // niezalogowany: czytelny komunikat zamiast błędu
  const realFetch = w.fetch;
  w.fetch = (url, o) => String(url).includes("/api/auth/session") ? Promise.resolve({ ok: true, status: 200, json: async () => ({}) }) : realFetch(url, o);
  w.CK.getToken = (orig => async () => { const r = await w.fetch("/api/auth/session"); const j = await r.json(); if (!j.accessToken) throw Object.assign(new Error("x"), { code: "NOAUTH" }); return j.accessToken; })(w.CK.getToken);
  w.CK.sources.archive.reset();
  w.CK.ui.switchTab("archive"); await sleep(400);
  assert($("#list .empty") && $("#list .empty a") && $("#list .empty a").href.includes("/auth/login"), "niezalogowany: komunikat z linkiem do logowania");
  console.log("\nheaders sample:", JSON.stringify(calls.find(c => c.url.includes("delete-batch")).headers));
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => setTimeout(() => process.exit(), 50));
