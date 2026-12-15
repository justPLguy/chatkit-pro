// ChatKit Pro 1.10.0 — profile instrukcji niestandardowych (Personalizacja ChatGPT).
// Zapisujesz obecne ustawienia jako profil (np. „Praca”, „Nauka”) i przełączasz jednym kliknięciem.
// API ChatGPT (sprawdzone 14.12.2026): GET/PATCH /backend-api/user_system_messages
//   {name_user_message, role_user_message, about_user_message, other_user_message, about_model_message, traits_model_message,
//    personality_type_selection, personality_traits:{…}, enabled, traits_enabled, disabled_tools:[…]}
// Profil trzyma tylko pola z listy FIELDS, które ChatGPT naprawdę zwraca (gdy OpenAI coś zmieni — nieznane pola pomijamy, nic nie psujemy).
// Przed każdą podmianą obecne ustawienia lądują w „Poprzednie” (jeden krok cofnięcia). Profile są wspólne dla kont — można przenieść instrukcje na inne konto.
(() => {
  const CK = window.CK;
  const t = (...a) => CK.t(...a);
  const FIELDS = ["name_user_message", "role_user_message", "about_user_message", "other_user_message", "about_model_message", "traits_model_message",
    "personality_type_selection", "personality_traits", "enabled", "traits_enabled"];
  const PATH = "/user_system_messages";
  const D = () => CK.store.data;
  const list = () => (Array.isArray(D().instrProfiles) ? D().instrProfiles : (D().instrProfiles = []));
  const pick = o => { const r = {}; for (const k of FIELDS) if (o && o[k] !== undefined) r[k] = o[k]; return r; };
  // porównanie bez kolejności kluczy
  const canon = v => JSON.stringify(v, (k, x) => x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(y => [y, x[y]])) : x);
  const same = (a, b) => { for (const k of FIELDS) if (k in a && k in b && canon(a[k]) !== canon(b[k])) return false; return true; };

  async function current() {
    const r = await CK.withRetry(() => CK.api(PATH));
    if (!r.ok) throw new Error(t("n110.prErrGet", { s: r.status }));
    return r.json();
  }
  async function apply(data) {
    const cur = await current();
    // wysyłamy tylko pola, które ChatGPT nadal ma
    const body = {}; for (const k of Object.keys(pick(data))) if (k in cur) body[k] = data[k];
    if (!Object.keys(body).length) throw new Error(t("n110.prErrEmpty"));
    D().instrPrev = { data: pick(cur), at: Date.now() };
    await CK.store.save("instrPrev");
    const r = await CK.withRetry(() => CK.api(PATH, { method: "PATCH", body: JSON.stringify(body) }));
    if (!r.ok) throw new Error(t("n110.prErrSet", { s: r.status }));
    const after = pick(await current());
    return same(after, body);
  }
  const summary = d => {
    const s = [d.name_user_message, d.role_user_message].filter(Boolean).join(" · ");
    const tr = (d.traits_model_message || d.about_model_message || "").replace(/\s+/g, " ").trim();
    return [s, d.personality_type_selection ? "🎭 " + d.personality_type_selection : "", tr ? "„" + tr.slice(0, 110) + (tr.length > 110 ? "…" : "") + "”" : ""].filter(Boolean).join("  ");
  };

  // stan wspólny dla kolejnych odrysowań zakładki (panel przerysowuje widok po każdym zapisie danych)
  const st = { cur: null, err: "", busy: false, draw: null, open: new Set() };
  // od 14.12: pełny podgląd profilu — wszystkie pola z opisami (rozwijane „▸ Pokaż wszystko”)
  const TEXT_FIELDS = [["name_user_message", "prF_name"], ["role_user_message", "prF_role"], ["other_user_message", "prF_other"], ["about_user_message", "prF_about"],
    ["traits_model_message", "prF_traits"], ["about_model_message", "prF_aboutModel"]];
  const TRAITS = { warm: "prT_warm", enthusiastic: "prT_enthusiastic", scannable: "prT_scannable", emoji: "prT_emoji" };
  function details(el, d) {
    const row = (label, val, pre) => el("div", { style: "margin:6px 0 0" },
      el("div", { class: "muted", style: "font-size:11px" }, label),
      el("div", { style: "font-size:12.5px;" + (pre ? "white-space:pre-wrap;word-break:break-word;" : "") }, val === "" || val == null ? "—" : val));
    const out = [];
    for (const [k, key] of TEXT_FIELDS) {
      if (!(k in d)) continue;
      if (k === "about_model_message" && d.about_model_message === d.traits_model_message) continue; // ChatGPT trzyma tu zwykle kopię instrukcji
      if (k === "about_user_message" && !d.about_user_message) continue; // stare pole, zwykle puste
      out.push(row(t("n110." + key), d[k], true));
    }
    if ("personality_type_selection" in d) out.push(row(t("n110.prF_type"), d.personality_type_selection));
    if (d.personality_traits && typeof d.personality_traits === "object") {
      const lv = v => v === "more" ? t("n110.prLvMore") : v === "less" ? t("n110.prLvLess") : String(v);
      const items = Object.entries(d.personality_traits).map(([k, v]) => (TRAITS[k] ? t("n110." + TRAITS[k]) : k) + ": " + lv(v));
      out.push(row(t("n110.prF_traitsList"), items.length ? items.join(" · ") : t("n110.prLvDefault")));
    }
    const yn = v => v ? t("n110.prYes") : t("n110.prNo");
    if ("enabled" in d) out.push(row(t("n110.prF_enabled"), yn(d.enabled)));
    if ("traits_enabled" in d) out.push(row(t("n110.prF_traitsEnabled"), yn(d.traits_enabled)));
    return el("div", { class: "prdet", style: "border-top:1px solid var(--ck-line, #333);margin-top:8px;padding-top:2px" }, out);
  }
  function view(ui) {
    const { el, button } = ui;
    const box = el("div");
    const save = () => CK.store.save("instrProfiles");
    const run = async (fn, okMsg) => {
      st.busy = true;
      try { ui.setMsg("…"); const m = await fn(); ui.setMsg(m || okMsg || ""); } catch (e) { ui.setMsg(t("msg.error", { e: e.message })); }
      finally { st.busy = false; }
      await load();
    };
    const useProfile = p => run(async () => {
      if (!confirm(t("n110.prConfirm", { name: p.name }))) return "";
      const ok = await apply(p.data);
      return ok ? t("n110.prApplied", { name: p.name }) : t("n110.prPartly");
    });
    async function load() {
      try { st.cur = pick(await current()); st.err = ""; } catch (e) { st.cur = null; st.err = e.message; }
      if (st.draw) st.draw();
    }
    const toggle = id => el("span", { class: "prtog", style: "display:inline-block;margin-top:6px;font-size:12px;cursor:pointer;color:var(--ck-acctx, #f87171)",
      onclick: () => { if (st.open.has(id)) st.open.delete(id); else st.open.add(id); draw(); } }, st.open.has(id) ? "▾ " + t("n110.prLess") : "▸ " + t("n110.prMore"));
    function draw() {
      const cur = st.cur, err = st.err;
      box.replaceChildren();
      const active = cur && list().find(p => same(cur, p.data));
      box.append(el("p", { class: "muted", style: "margin:0 0 8px" }, t("n110.prHow")),
        el("div", { class: "card" },
          el("div", { class: "h" }, el("b", {}, t("n110.prNow")),
            el("span", { class: "muted" }, cur ? (active ? "✓ " + active.name : t("n110.prUnsaved")) : (err || "…"))),
          cur ? el("div", { class: "body", style: "font-size:12px" }, summary(cur) || t("n110.prEmptyNow")) : null,
          cur ? toggle("now") : null, cur && st.open.has("now") ? details(el, cur) : null,
          el("div", { class: "rowb", style: "margin-top:8px" },
            button("＋ " + t("n110.prSave"), () => run(async () => {
              const c = pick(await current());
              const name = (prompt(t("n110.prName"), t("n110.prDefName", { n: list().length + 1 })) || "").trim();
              if (!name) return "";
              list().push({ id: CK.uid("ip"), name: name.slice(0, 60), data: c, at: Date.now() }); await save();
              return t("n110.prSaved", { name });
            }), { class: "primary", disabled: !cur }),
            D().instrPrev ? button("↩ " + t("n110.prUndo"), () => run(async () => {
              const prev = D().instrPrev;
              if (!confirm(t("n110.prUndoConfirm", { date: CK.fmtDate(prev.at, true) }))) return "";
              const ok = await apply(prev.data); // apply() zapisze obecne jako nowe „Poprzednie” — cofnięcie da się cofnąć
              return ok ? t("n110.prUndone") : t("n110.prPartly");
            }), { title: CK.fmtDate(D().instrPrev.at, true) }) : null,
            button("⟳", load, { title: t("n110.prReload") }))));
      if (!list().length) { box.append(el("div", { class: "empty" }, t("n110.prNone"))); return; }
      for (const p of list()) {
        const on = active === p;
        box.append(el("div", { class: "card", style: on ? "border-color:var(--ck-acc, #ef4444)" : "" },
          el("div", { class: "h" },
            el("b", {}, (on ? "✓ " : "") + p.name),
            el("span", { class: "muted" }, CK.fmtDate(p.at)),
            on ? null : button("▶ " + t("n110.prUse"), () => useProfile(p), { class: "primary", disabled: !cur }),
            el("span", { class: "ic", title: t("n110.prOverwrite"), onclick: () => run(async () => {
              if (!confirm(t("n110.prOverwriteConfirm", { name: p.name }))) return "";
              p.data = pick(await current()); p.at = Date.now(); await save(); return t("n110.prSaved", { name: p.name });
            }) }, "⤓"),
            el("span", { class: "ic", title: t("pr.edit"), onclick: async () => { const n = (prompt(t("n110.prName"), p.name) || "").trim(); if (n) { p.name = n.slice(0, 60); await save(); draw(); } } }, "✎"),
            el("span", { class: "ic", title: t("ui.delete"), onclick: async () => { if (confirm(t("n110.prDel", { name: p.name }))) { D().instrProfiles = list().filter(x => x !== p); await save(); draw(); } } }, "✕")),
          el("div", { class: "body", style: "font-size:12px" }, summary(p.data) || t("n110.prEmptyNow")),
          toggle(p.id), st.open.has(p.id) ? details(el, p.data) : null));
      }
    }
    st.draw = draw;
    draw(); if (!st.busy) load();
    return box;
  }

  CK.instrProfiles = { FIELDS, pick, same, current, apply, view, list };
  // od 14.12: własna pozycja w menu (wcześniej tryb w Promptach)
  CK.ready.then(() => CK.ui.registerTab({ id: "profiles", label: () => t("n110.prTab"), render: (box, ui) => box.append(ui.el("div", { class: "pane" }, view(ui))) }));
})();
