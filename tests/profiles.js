// 1.10.0: profile instrukcji niestandardowych (src/profiles.js) — GET/PATCH /backend-api/user_system_messages (format z 14.12.2026).
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
process.on("uncaughtException", e => { if (String(e && e.stack).includes("runAnimationFrameCallbacks")) return; throw e; });

// stan po stronie „ChatGPT”
let server = { object: "user_system_message_detail", about_user_message: "", about_model_message: "Bądź rozmowny.", name_user_message: "Bartek", role_user_message: "",
  traits_model_message: "Bądź rozmowny.", other_user_message: "", personality_type_selection: "coach", disabled_tools: ["x"], enabled: true, traits_enabled: true,
  personality_traits: { warm: "less", enthusiastic: "more", scannable: "more", emoji: "more" } };
const patches = [];
const dom = new JSDOM(`<!DOCTYPE html><html lang="pl-PL"><body><nav></nav><main></main><form><textarea id="prompt-textarea"></textarea></form></body></html>`,
  { url: "https://chatgpt.com/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const storage = { welcomeSeen: 1, gui18Seen: 1, settings: { lang: "pl" } };
w.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.includes("/api/auth/session")) return { ok: true, status: 200, json: async () => ({ accessToken: "T", user: { id: "u1" } }) };
  if (url.includes("/backend-api/user_system_messages")) {
    if ((o.method || "GET") === "PATCH") { const b = JSON.parse(o.body); patches.push(b); server = { ...server, ...b }; }
    return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(server)) };
  }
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
let promptAnswer = "Praca"; w.prompt = () => promptAnswer;
w.Element.prototype.scrollIntoView = function () {};
w.Element.prototype.animate = () => ({});
for (const f of manifest.content_scripts[0].js) w.eval(fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
const CK = w.CK;
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (f()) return true; } catch {} await sleep(50); } return false; };
const btn = (root, txt) => [...root.querySelectorAll("button")].find(b => b.textContent.includes(txt));

(async () => {
  await CK.ready; await sleep(300);
  assert(manifest.content_scripts[0].js.includes("src/profiles.js") && !manifest.content_scripts[0].js.includes("src/autotags.js"), "manifest: profiles.js jest, autotags.js usunięty");
  assert(!CK.autoTags, "auto-tagi usunięte z wtyczki");
  const root = d.getElementById("chatkit-pro-host").shadowRoot;
  CK.ui.open(); CK.ui.switchTab("prompts"); await sleep(200);
  root.querySelector('#rail [data-g="profiles"]').click(); await until(() => root.textContent.includes("Bartek"));
  assert(root.textContent.includes("Teraz w ChatGPT") && root.textContent.includes("Bartek") && root.textContent.includes("coach"), "pokazuje obecną personalizację z ChatGPT");
  assert(root.textContent.includes("nie jest zapisane w żadnym profilu"), "obecne ustawienia: niezapisane");

  btn(root, "Zapisz obecne jako profil").click(); await until(() => CK.store.data.instrProfiles.length === 1 && root.textContent.includes("✓ Praca"));
  const P = CK.store.data.instrProfiles;
  assert(P.length === 1 && P[0].name === "Praca" && P[0].data.name_user_message === "Bartek" && P[0].data.personality_traits.emoji === "more", "profil zapisany z polami personalizacji");
  assert(!("object" in P[0].data) && !("disabled_tools" in P[0].data), "profil bez pól technicznych (object, disabled_tools)");
  assert(storage.instrProfiles && storage.instrProfiles.length === 1, "profil w storage");
  assert(root.textContent.includes("✓ Praca"), "aktywny profil oznaczony ✓");

  // pełny podgląd (14.12): wszystkie pola z opisami
  const long = "Bądź rozmowny. " + "Bardzo długa instrukcja. ".repeat(10) + "KONIEC";
  const orig = P[0].data.traits_model_message; P[0].data.traits_model_message = long; P[0].data.about_model_message = long;
  const togs = () => [...root.querySelectorAll(".prtog")];
  togs()[1].click(); await sleep(50);
  const det = root.querySelectorAll(".prdet");
  const dt = det.length === 1 ? det[0].textContent : "";
  assert(dt.includes("KONIEC") && dt.includes("Instrukcje niestandardowe"), "„Pokaż wszystko”: pełna treść instrukcji (bez ucinania)");
  assert(dt.includes("Jak ChatGPT ma się do Ciebie zwracać") && dt.includes("Bartek") && dt.includes("Zajęcie") && dt.includes("—"), "imię, zajęcie (puste = —)");
  assert(dt.includes("Ciepło: mniej") && dt.includes("Emoji: więcej") && dt.includes("Nagłówki i listy: więcej") && dt.includes("coach"), "osobowość i cechy z opisami");
  assert(!dt.includes("Instrukcje (druga kopia)") && dt.includes("Personalizacja włączona") && dt.includes("tak"), "druga kopia instrukcji ukryta, gdy taka sama; włączniki");
  togs()[0].click(); await sleep(50);
  assert(root.querySelectorAll(".prdet").length === 2 && togs()[0].textContent.includes("Zwiń"), "pełny podgląd też dla „Teraz w ChatGPT”");
  togs()[0].click(); togs()[1].click(); await sleep(50);
  assert(root.querySelectorAll(".prdet").length === 0, "„Zwiń” chowa podgląd");
  P[0].data.traits_model_message = orig; P[0].data.about_model_message = orig;

  // zmiana „w ChatGPT” i drugi profil
  server = { ...server, traits_model_message: "Odpowiadaj krótko.", about_model_message: "Odpowiadaj krótko.", personality_type_selection: "nerd", personality_traits: { warm: "more" } };
  btn(root, "⟳").click(); await until(() => root.textContent.includes("Odpowiadaj krótko"));
  promptAnswer = "Nauka"; btn(root, "Zapisz obecne jako profil").click(); await until(() => root.textContent.includes("✓ Nauka"));
  assert(CK.store.data.instrProfiles.length === 2 && root.textContent.includes("✓ Nauka"), "drugi profil, aktywny „Nauka”");

  // przełączenie na „Praca”
  btn(root, "Użyj").click(); await until(() => root.textContent.includes("✓ Praca") && patches.length);
  const last = patches[patches.length - 1];
  assert(last && last.traits_model_message === "Bądź rozmowny." && last.personality_type_selection === "coach" && last.name_user_message === "Bartek", "„Użyj” wysyła PATCH z polami profilu");
  assert(!("object" in last) && !("disabled_tools" in last), "PATCH bez pól technicznych");
  assert(server.personality_type_selection === "coach" && root.textContent.includes("✓ Praca"), "po przełączeniu aktywny „Praca”");
  assert(CK.store.data.instrPrev && CK.store.data.instrPrev.data.personality_type_selection === "nerd", "poprzednie ustawienia zapamiętane do cofnięcia");

  // cofnięcie
  btn(root, "Cofnij ostatnią zmianę").click(); await until(() => root.textContent.includes("✓ Nauka"));
  assert(server.personality_type_selection === "nerd" && root.textContent.includes("✓ Nauka"), "„Cofnij ostatnią zmianę” przywraca poprzednie ustawienia");

  // pole, którego ChatGPT już nie ma, nie jest wysyłane
  delete server.role_user_message;
  await CK.instrProfiles.apply(CK.store.data.instrProfiles[0].data);
  assert(!("role_user_message" in patches[patches.length - 1]), "pole usunięte przez ChatGPT nie jest wysyłane");

  // kopia zapasowa / import
  const panelSrc = fs.readFileSync(path.join(__dirname, "..", "src", "panel.js"), "utf8");
  assert(/instrProfiles: d\.instrProfiles/.test(panelSrc), "profile są w kopii zapasowej JSON");
  CK.importData({ instrProfiles: [{ id: "ipX", name: "Z pliku", data: {}, at: 1 }] }, true);
  assert(CK.store.data.instrProfiles.length === 3, "import „Dołącz”: profil z pliku dochodzi");

  console.log(fails ? `PROFILES: ${fails} błędów` : "PROFILES: OK");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
