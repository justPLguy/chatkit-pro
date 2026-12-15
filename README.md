<p align="center"><img src="icons/icon128.png" width="96" alt="ChatKit Pro"></p>

<h1 align="center">ChatKit Pro by JustPLGuy — Chrome</h1>

<p align="center">
<b>v1.10.0</b> · Chrome / Edge / Brave / Opera · MIT<br>
<a href="https://chromewebstore.google.com/detail/chatkit-pro-by-justplguy/pehdgnogfmaeeldpjdmadfpankacofhh"><b>🛒 Add to Chrome (Chrome Web Store)</b></a> · <a href="https://addons.mozilla.org/firefox/addon/chatkit-pro-by-justplguy/">🦊 Firefox version</a><br>
Free, open-source power tools for ChatGPT.<br>
<sub>✨ New in 1.10: <b>chat calendar</b> · <b>custom instruction profiles</b> · <b>text shortcuts</b> · <b>a tidier panel</b></sub><br>
<a href="#-english">🇬🇧 English</a> · <a href="#-polski">🇵🇱 Polski</a>
</p>

> This is the **`chrome`** branch — the extension source code.
> Project overview and website: **[`main` branch](../../tree/main)** · Website: **https://chatkit.justplguy.com/**
> Using Firefox? Install from **[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/chatkit-pro-by-justplguy/)** — source in the **[`firefox` branch](../../tree/firefox)**.

---

## 🇬🇧 English

### Install
**Recommended:** [**Add to Chrome — Chrome Web Store**](https://chromewebstore.google.com/detail/chatkit-pro-by-justplguy/pehdgnogfmaeeldpjdmadfpankacofhh) — one click, automatic updates. Works in Chrome, Edge, Brave and Opera. Using Firefox? → [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/chatkit-pro-by-justplguy/).

**Manual install from GitHub (2 minutes):**
1. Download **`ChatKit-Pro-Chrome-v1.10.0.zip`** from **[Releases](../../releases)** (not “Code → Download ZIP”) and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode** (top-right).
3. Click **Load unpacked** and pick the unzipped folder (the one that contains `manifest.json`).
4. Pin the extension: 🧩 → 📌 next to **ChatKit Pro by JustPLGuy**.
5. Open [chatgpt.com](https://chatgpt.com) and click the round **🧰** button (or press `Alt+Shift+K`). The **CK icon** in the toolbar is the on/off switch: red = on, grey = off.

**Update (GitHub version):** download the new ZIP from [Releases](../../releases), replace the files, click ↻ on the extension card in `chrome://extensions`, reload ChatGPT.

**Moving from the GitHub version to the store version?** Your folders, stars, prompts and notes belong to each installation, so move them: in the GitHub version open the panel → ⚙ Settings → **Export data (JSON)**, remove the GitHub version, add ChatKit Pro from the [Chrome Web Store](https://chromewebstore.google.com/detail/chatkit-pro-by-justplguy/pehdgnogfmaeeldpjdmadfpankacofhh), then ⚙ Settings → **Import data**.

### What's inside
| Area | Features |
|---|---|
| **Chats** | actions appear when you select chats: Archive, Delete, 📁 Move to… and ⋯ More (Export…, Rename, Links, Tags, Project) *(1.8)*; bulk delete / archive / star / move to folder / rename (prefix, suffix, replace), Shift+click ranges, filters (title, older than X days, starred), #tags, move to a ChatGPT project and back out, copy links of selected chats, exact date & time |
| **Archive** | browse, restore or delete archived chats |
| **Library** | images **and** other files (PDF, documents, spreadsheets, video, audio, archives, code) with a file-type filter; find files from deleted chats; read-only trash preview; open the chat a file came from; bulk delete & download, thumbnail grid, size sort, AI / uploaded / project filters, size counter |
| **Quick jump** | `Alt+Shift+J`: jump to any chat, folder, tag or prompt by typing a few letters |
| **Folders, tags & stars** | **separate for each ChatGPT account** — two accounts in one browser no longer share folders, tags, stars, notes and rules; counts include only chats on your list *(1.9)*; **auto-folders** — rules that sort chats into a folder by words in the title or by the custom GPT they come from, new chats included *(1.7)*; tags on chats (filter, `#tag` search), nested colored folders, drag & drop, marks in the ChatGPT sidebar, export a whole folder |
| **Export** | ⋯ More → Export…: pick the format in one window *(1.8)*; Markdown, HTML, PDF — with per-message timestamps; ZIP with one file per chat (Markdown / HTML / JSON); Markdown + YAML for Obsidian / Notion; only the messages you pick |
| **Calendar** | **📅 chat calendar** — month view and a 12-month activity strip; click a day to see the chats you started and the chats you wrote in that day, open them, move them to a folder or select them *(1.10)* |
| **In the chat** | **sound when an answer is finished**, **collapse long answers**, **conversation length (~tokens) + Continue in a new chat**, optional Enter = new line (Ctrl+Enter sends) and ↑ / ↓ prompt history *(1.9)*; **insert an earlier chat as context** — the whole chat or only your messages, with ⤵ in the chat list or `Shift+Enter` in quick jump *(1.7)*; message queue (keep typing while ChatGPT answers — sent automatically when it's done), highlights in 4 colors with annotations, notepad available in every chat, timestamps above messages, minimap (outline + search), bookmarks, notes on excerpts, chat stats (messages, words, characters, ~tokens), “Save” button on code blocks, download all code from a chat, counter above the message box (characters, words, ~tokens), follows long answers while ChatGPT writes (scroll up = pause) |
| **Prompts** | **custom instruction profiles** (👤 Profiles in the menu) — save your ChatGPT personalization and switch with one click, with undo *(1.10)*; **text shortcuts** — `;sig` + Space or Tab turns into your text *(1.10)*; prompt chains (several prompts sent one after another), history of sent messages, library with `{{variables}}`, categories, #tags, ⭐ favorites on top, drag-and-drop order, import/export, starter pack, quick insert |
| **Search** | full-text search across all chats (local index) |
| **Cleanup** | rules with preview and “Run”: archive or delete old chats, delete old Library files, **sort chats into a folder** (automatically for new chats) *(1.7)*; **rule templates** — Gifts, Work, Code, Study, archive old chats, delete old AI images, added in one click *(1.8)*; every kind of rule explained in the tab; shared links manager (see and delete public links) |
| **Statistics** | chats, files, Library size, chats per month, largest files |
| **Backup** | import asks: **Merge or Replace** *(1.9)*; **full backup** — one ZIP with every chat as Markdown (archived chats optional) plus all extension data as JSON *(1.8)*; export / import all extension data as JSON, reminder every week (configurable) |
| **Look** | 6 panel themes, chat width and font size sliders, classic gray dark mode, 20 languages (EN, PL, FR, DE, ES, PT-BR, IT, NL, CS, UK, TR, JA, ZH-CN, KO, ID, VI, RU, HI, TH, ZH-TW) |

### Shortcuts
| Keys | Action |
|---|---|
| 🧰 / `Alt+Shift+K` | open / close the panel |
| CK icon in the toolbar | turn ChatKit Pro on / off (red / grey) |
| `Alt+Shift+P` or `//` in an empty message box | quick prompt |
| `Alt+Shift+M` | chat minimap |
| `Alt+Shift+J` | quick jump (chats, folders, tags, prompts) |
| `Shift+Enter` in quick jump · ⤵ in the chat list | insert the chat as context |
| `Enter` while ChatGPT answers · `Ctrl+Shift+Enter` | add the message to the queue |
| `Alt+Shift+Q` | run a prompt chain |
| `Alt+Shift+N` | notepad |
| `Ctrl+Enter` / `⌘+Enter` *(option)* | send, when “Enter adds a new line” is on |
| `↑` / `↓` in an empty message box *(option)* | previous / next prompt from history |
| `;shortcut` + `Space` / `Tab` | expand a text shortcut |
| `Shift` + click | select a range |
| `Esc` | close |

### Privacy
- Your chats and files are handled **only on chatgpt.com**, using your existing session — exactly like the website itself.
- Once a day it asks the public GitHub API whether a newer release exists (no data about you is sent).
- No external servers, no analytics, no tracking, no account.
- Folders, stars, prompts, prompt history, notes, the notepad, highlights, auto-folder rules and settings are stored locally (`chrome.storage.local`); the search index lives in IndexedDB in your browser.
- Auto-folders work only on the chat list the extension already has — no extra requests. Inserting a chat as context downloads that one chat (the same request as export) and nothing is sent until you click “Send”.
- Details: [PRIVACY.md](PRIVACY.md) · [chatkit.justplguy.com/privacy](https://chatkit.justplguy.com/privacy/)

### Permissions
| Permission | Why |
|---|---|
| `storage` | save folders, stars, prompts, notes, auto-folder rules, settings |
| `downloads` | save Library files to your Downloads folder |
| `alarms` | check for a new version once a day |
| `chatgpt.com` | the extension works only there |

### Updates
The extension checks GitHub Releases once a day. When a new version is out you'll see a green bar in the panel and a “1” badge on the icon. Download the ZIP, replace the files, click ↻ in `chrome://extensions` — your data stays.

### Known limitations
- Uses ChatGPT's unofficial internal API — changes on OpenAI's side may require an update.
- The ChatGPT sidebar refreshes only after a page reload (F5).
- Deleted Library files go to “Recently deleted” in ChatGPT's Library (preview: 🗑 Trash in the panel).

### Development
```
manifest.json      Manifest V3 · content scripts load in the order listed there
src/
  core.js          ChatGPT API, local storage, folders, tags, helpers
  dom.js           knowledge about ChatGPT's page structure (in one place)
  i18n.js          translations EN / PL / FR / DE
  i18n-more.js     ES / PT-BR / IT / NL / CS / UK / TR / JA / ZH-CN / KO
  i18n-16.js       texts added in 1.6 (all languages)
  i18n-17.js       ID / VI / RU / HI / TH / ZH-TW — full dictionaries (1.7)
  i18n-17f.js      texts of the 1.7 features (all 20 languages)
  i18n-18.js       texts of the 1.8 features: action bar, rule templates, full backup (all 20 languages)
  panel.js         main panel: chats, archive, library, settings, tab registry
  tabs-extra.js    bookmarks & notes, full-text search, cleanup rules, statistics
  f17.js           auto-folders and “insert a chat as context” (1.7)
  palette.js       quick jump (Alt+Shift+J)
  prompts.js       prompt library, {{variables}}, quick insert
  queue.js         message queue and prompt chains
  history.js       prompt history
  notes.js         notepad and note editing
  highlights.js    highlights with annotations (CSS Custom Highlight API)
  minimap.js       minimap, bookmarks, notes on excerpts
  timestamps.js    per-message timestamps
  composer.js      counter above the message box
  code.js          “Save” button on code blocks
  follow.js        follows long answers while ChatGPT writes
  export.js        Markdown / HTML / PDF / ZIP export
  search.js        full-text index (IndexedDB)
  sidebar.js       marks in the ChatGPT sidebar
  theme.js         classic dark mode, chat width, font size
  background.js    on/off switch (toolbar icon), downloads, update check
_locales/          store name and description in 20 languages
tests/             jsdom simulations of chatgpt.com
```
Tests: `npm install && npm test` — runs every file in `tests/` (`auto-folders.js` covers the 1.7 features).

Adding a language: add a dictionary like the ones in `src/i18n-17.js` and a `_locales/<code>/messages.json` — `tests/i18n-check.js` reports missing keys and placeholders.

### Contact
Bug reports, ideas, questions: **[GitHub Issues](../../issues)** or **[contact@justplguy.com](mailto:contact@justplguy.com)**.

---

## 🇵🇱 Polski

### Instalacja
**Polecane:** [**Dodaj do Chrome — Chrome Web Store**](https://chromewebstore.google.com/detail/chatkit-pro-by-justplguy/pehdgnogfmaeeldpjdmadfpankacofhh) — jedno kliknięcie, aktualizacje automatyczne. Działa w Chrome, Edge, Brave i Operze. Masz Firefoksa? → [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/chatkit-pro-by-justplguy/).

**Instalacja ręczna z GitHuba (2 minuty):**
1. Pobierz **`ChatKit-Pro-Chrome-v1.10.0.zip`** z **[Releases](../../releases)** (nie „Code → Download ZIP”) i rozpakuj.
2. Otwórz `chrome://extensions` i włącz **Tryb dewelopera** (prawy górny róg).
3. Kliknij **Załaduj rozpakowane** i wskaż rozpakowany folder (ten z plikiem `manifest.json`).
4. Przypnij wtyczkę: 🧩 → 📌 przy **ChatKit Pro by JustPLGuy**.
5. Wejdź na [chatgpt.com](https://chatgpt.com) i kliknij okrągły przycisk **🧰** (albo `Alt+Shift+K`). **Ikona CK** na pasku to włącznik: czerwona = włączona, szara = wyłączona.

**Aktualizacja (wersja z GitHuba):** pobierz nowy ZIP z [Releases](../../releases), podmień pliki, kliknij ↻ na karcie wtyczki w `chrome://extensions`, odśwież ChatGPT.

**Przechodzisz z wersji z GitHuba na wersję ze sklepu?** Foldery, gwiazdki, prompty i notatki należą do konkretnej instalacji, więc przenieś je: w wersji z GitHuba otwórz panel → ⚙ Ustawienia → **Eksportuj dane (JSON)**, usuń wersję z GitHuba, dodaj ChatKit Pro z [Chrome Web Store](https://chromewebstore.google.com/detail/chatkit-pro-by-justplguy/pehdgnogfmaeeldpjdmadfpankacofhh), potem ⚙ Ustawienia → **Importuj dane**.

### Co jest w środku
| Obszar | Funkcje |
|---|---|
| **Czaty** | akcje pojawiają się po zaznaczeniu czatów: Archiwizuj, Usuń, 📁 Przenieś do… i ⋯ Więcej (Eksport…, Zmień nazwy, Linki, Tagi, Projekt) *(1.8)*; masowe usuwanie / archiwizacja / gwiazdki / foldery / zmiana nazw (prefiks, sufiks, zamiana), Shift+klik, filtry (tytuł, starsze niż X dni, z gwiazdką), #tagi, przenoszenie do projektu ChatGPT i z powrotem, kopiowanie linków zaznaczonych czatów, dokładna data i godzina |
| **Archiwum** | przeglądanie, przywracanie i usuwanie zarchiwizowanych czatów |
| **Biblioteka** | obrazy **i** inne pliki (PDF, dokumenty, arkusze, wideo, audio, archiwa, kod) z filtrem typu; wyszukiwanie plików z usuniętych czatów; podgląd kosza; przejście do czatu, z którego pochodzi plik; masowe usuwanie i pobieranie, siatka miniatur, sortowanie po rozmiarze, filtry AI / wgrane / projekty, licznik miejsca |
| **Szybki skok** | `Alt+Shift+J`: przejście do dowolnego czatu, folderu, tagu albo promptu po kilku literach |
| **Foldery, tagi i gwiazdki** | **osobno dla każdego konta ChatGPT** — dwa konta w jednej przeglądarce nie mają już wspólnych folderów, tagów, gwiazdek, notatek i reguł; liczniki liczą tylko czaty z listy *(1.9)*; **auto-foldery** — reguły, które przenoszą czaty do folderu według słów w tytule albo własnego GPT, z którego pochodzą, także nowe czaty *(1.7)*; tagi na czatach (filtr, `#tag` w wyszukiwarce), zagnieżdżone foldery, kolorowe, przeciąganie, oznaczenia w pasku bocznym ChatGPT, eksport folderu |
| **Eksport** | ⋯ Więcej → Eksport…: format wybierasz w jednym oknie *(1.8)*; Markdown, HTML, PDF — z godziną każdej wiadomości; ZIP z osobnym plikiem dla każdego czatu (Markdown / HTML / JSON); Markdown + YAML dla Obsidiana / Notion; tylko wybrane wiadomości |
| **Kalendarz** | **📅 kalendarz czatów** — widok miesiąca i pasek aktywności z 12 miesięcy; kliknij dzień, żeby zobaczyć czaty zaczęte i pisane tego dnia, otworzyć je, przenieść do folderu albo zaznaczyć *(1.10)* |
| **W czacie** | **dźwięk po zakończeniu odpowiedzi**, **zwijanie długich odpowiedzi**, **długość rozmowy (~tokeny) + Kontynuuj w nowym czacie**, opcjonalnie Enter = nowa linia (Ctrl+Enter wysyła) i ↑ / ↓ historia promptów *(1.9)*; **wcześniejszy czat jako kontekst** — cały czat albo tylko Twoje wiadomości, przez ⤵ na liście czatów albo `Shift+Enter` w szybkim skoku *(1.7)*; kolejka wiadomości (pisz dalej, kiedy ChatGPT odpowiada — wyśle się sama po odpowiedzi), zakreślenia w 4 kolorach z adnotacjami, notatnik dostępny w każdym czacie, znaczniki czasu, minimapa (spis treści + wyszukiwanie), zakładki, notatki do fragmentów, liczniki czatu (wiadomości, słowa, znaki, ~tokeny), przycisk „Zapisz” przy blokach kodu, pobieranie całego kodu z czatu, licznik nad polem wiadomości (znaki, słowa, ~tokeny), przewijanie za długą odpowiedzią, gdy ChatGPT pisze (przewiń w górę = pauza) |
| **Prompty** | **profile instrukcji niestandardowych** (👤 Profile w menu) — zapisz personalizację ChatGPT i przełączaj jednym kliknięciem, z cofaniem *(1.10)*; **skróty tekstowe** — `;podpis` + spacja albo Tab zamienia się w Twój tekst *(1.10)*; łańcuchy promptów (kilka promptów wysyłanych po kolei), historia wysłanych wiadomości, biblioteka ze zmiennymi `{{...}}`, kategorie, #tagi, ⭐ ulubione na górze, kolejność przeciąganiem, import/eksport, pakiet startowy, szybkie wstawianie |
| **Wyszukiwanie** | w treści wszystkich czatów (lokalny indeks) |
| **Sprzątanie** | **szablony reguł** — Prezenty, Praca, Kod, Nauka, archiwizacja starych czatów, usuwanie starych obrazów AI, dodawane jednym kliknięciem *(1.8)*; reguły z podglądem i „Uruchom”: archiwizacja lub usuwanie starych czatów, usuwanie starych plików z Biblioteki, **przenoszenie czatów do folderu** (dla nowych czatów automatycznie) *(1.7)*; każdy rodzaj reguły wyjaśniony w zakładce; menedżer udostępnionych linków (podgląd i usuwanie publicznych linków) |
| **Statystyki** | czaty, pliki, rozmiar Biblioteki, czaty wg miesięcy, największe pliki |
| **Kopia zapasowa** | import pyta: **Dołącz albo Zastąp** *(1.9)*; **pełna kopia zapasowa** — jeden ZIP ze wszystkimi czatami w Markdown (archiwum opcjonalnie) i wszystkimi danymi wtyczki w JSON *(1.8)*; eksport / import wszystkich danych wtyczki (JSON), przypomnienie co tydzień (do ustawienia) |
| **Wygląd** | 6 motywów panelu, suwaki szerokości czatu i rozmiaru czcionki, klasyczny szary tryb ciemny, 20 języków (PL, EN, FR, DE, ES, PT-BR, IT, NL, CS, UK, TR, JA, ZH-CN, KO, ID, VI, RU, HI, TH, ZH-TW) |

### Skróty
| Klawisze | Akcja |
|---|---|
| 🧰 / `Alt+Shift+K` | otwórz / zamknij panel |
| ikona CK na pasku | włącz / wyłącz ChatKit Pro (czerwona / szara) |
| `Alt+Shift+P` albo `//` w pustym polu wiadomości | szybki prompt |
| `Alt+Shift+M` | minimapa czatu |
| `Alt+Shift+J` | szybki skok (czaty, foldery, tagi, prompty) |
| `Shift+Enter` w szybkim skoku · ⤵ na liście czatów | wstaw czat jako kontekst |
| `Enter`, gdy ChatGPT odpowiada · `Ctrl+Shift+Enter` | wiadomość do kolejki |
| `Alt+Shift+Q` | uruchom łańcuch promptów |
| `Alt+Shift+N` | notatnik |
| `Ctrl+Enter` / `⌘+Enter` *(opcja)* | wyślij, gdy włączone „Enter dodaje nową linię” |
| `↑` / `↓` w pustym polu wiadomości *(opcja)* | poprzedni / następny prompt z historii |
| `;skrót` + `spacja` / `Tab` | rozwiń skrót tekstowy |
| `Shift` + klik | zaznacz zakres |
| `Esc` | zamknij |

### Prywatność
Twoje czaty i pliki obsługiwane są **wyłącznie na chatgpt.com** z Twojej zalogowanej sesji. Raz dziennie wtyczka pyta publiczne API GitHuba, czy jest nowsza wersja (nic o Tobie nie wysyła). Żadnych własnych serwerów, analityki ani kont. Reguły auto-folderów zostają w przeglądarce; wstawienie czatu jako kontekstu pobiera tylko ten jeden czat (jak eksport) i nic nie jest wysyłane, dopóki nie klikniesz „Wyślij”. Szczegóły: [PRIVACY.md](PRIVACY.md).

### Aktualizacje
Wtyczka sama sprawdza GitHub Releases raz dziennie. Gdy wyjdzie nowa wersja, zobaczysz zielony pasek w panelu i plakietkę „1” na ikonie. Pobierz ZIP, podmień pliki, kliknij ↻ na `chrome://extensions` — dane zostają.

### Ograniczenia
- Korzysta z nieoficjalnego, wewnętrznego API ChatGPT — zmiany po stronie OpenAI mogą wymagać aktualizacji.
- Pasek boczny ChatGPT odświeża się dopiero po przeładowaniu strony (F5).
- Usunięte pliki Biblioteki trafiają do „Ostatnio usunięte” w Bibliotece ChatGPT (podgląd: 🗑 Kosz w panelu).

### Kontakt
Błędy, pomysły, pytania: **[GitHub Issues](../../issues)** albo **[contact@justplguy.com](mailto:contact@justplguy.com)**.

---

**License / Licencja:** [MIT](LICENSE)

*ChatKit Pro by JustPLGuy is an independent project and is not affiliated with, endorsed by, or sponsored by OpenAI. ChatGPT is a trademark of OpenAI.*
