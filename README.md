<p align="center"><img src="icons/icon128.png" width="96" alt="ChatKit Pro"></p>

<h1 align="center">ChatKit Pro by JustPLGuy — Firefox</h1>

<p align="center">
<b>v1.10.0</b> · Firefox 140+ · MIT<br>
<a href="https://addons.mozilla.org/firefox/addon/chatkit-pro-by-justplguy/"><b>🦊 Add to Firefox (Firefox Add-ons)</b></a> · <a href="https://chromewebstore.google.com/detail/chatkit-pro-by-justplguy/pehdgnogfmaeeldpjdmadfpankacofhh">🛒 Chrome version</a><br>
Free, open-source power tools for ChatGPT.<br>
<sub>✨ New in 1.10: <b>chat calendar</b> · <b>custom instruction profiles</b> · <b>text shortcuts</b> · <b>a tidier panel</b></sub><br>
<a href="#-english">🇬🇧 English</a> · <a href="#-polski">🇵🇱 Polski</a>
</p>

> This is the **`firefox`** branch — the extension source code for Firefox.
> Project overview: **[`main` branch](../../tree/main)** · Website: **https://chatkit.justplguy.com/**
> Using Chrome, Edge, Brave or Opera? Install from the **[Chrome Web Store](https://chromewebstore.google.com/detail/chatkit-pro-by-justplguy/pehdgnogfmaeeldpjdmadfpankacofhh)** — source in the **[`chrome` branch](../../tree/chrome)**.

---

## 🇬🇧 English

### Install
**Recommended:** install from **[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/chatkit-pro-by-justplguy/)** — it updates automatically.

**For testing (temporary, removed when Firefox restarts):**
1. Download **`ChatKit-Pro-Firefox-v1.10.0.zip`** from **[Releases](../../releases)** and unzip it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and pick `manifest.json` from the unzipped folder.
4. Open [chatgpt.com](https://chatgpt.com) and click the round **🧰** button (or press Alt+Shift+K). The **CK icon** in the toolbar is the on/off switch: red = on, grey = off.

### What's inside
Same features as the Chrome version: **chat calendar** (chats started and written in on each day), **custom instruction profiles** (save and switch your ChatGPT personalization, with undo) and **text shortcuts** (`;sig` + Space) *— new in 1.10*, **separate data for each ChatGPT account** (folders, tags, stars, notes and rules), **sound when an answer is finished**, **collapse long answers**, **conversation length + Continue in a new chat**, optional Enter = new line and ↑ / ↓ prompt history, import with Merge or Replace *— new in 1.9*, **a tidier panel** (actions appear when you select chats, export in one window), **rule templates** and **full backup** (every chat as Markdown plus your data in one ZIP) *— new in 1.8*, **auto-folders** (Cleanup rules that sort chats into a folder by title words or by the custom GPT they come from — new chats too) and **an earlier chat as context** (⤵ in the chat list or `Shift+Enter` in quick jump) *— new in 1.7*, message queue (keep typing while ChatGPT answers), prompt chains (`Alt+Shift+Q`), prompt history, notepad (`Alt+Shift+N`), highlights with annotations, bulk delete / archive / restore / rename chats, quick jump (Alt+Shift+J), tags on chats, bulk move to a ChatGPT project (and back out), copy links of selected chats, shared links manager, Library cleanup for images and other files (PDF, documents, video, audio…) with files from deleted chats and a trash preview, folders and stars, export (Markdown, HTML, PDF, ZIP with one file per chat, Markdown + YAML for Obsidian / Notion, only the messages you pick), counter above the message box, following long answers while ChatGPT writes, timestamps, minimap with chat stats, bookmarks and notes, “Save” button on code blocks, chat width and font size, backup reminder, prompt library with tags and favorites, full-text search, cleanup rules, statistics, 6 panel themes, classic dark mode, 20 languages (EN, PL, FR, DE, ES, PT-BR, IT, NL, CS, UK, TR, JA, ZH-CN, KO, ID, VI, RU, HI, TH, ZH-TW).

### Permissions
| Permission | Why |
|---|---|
| `storage` | folders, stars, prompts, prompt history, notes, highlights, auto-folder rules and settings — stored locally |
| `downloads` | saving Library files you choose |
| `chatgpt.com`, `chat.openai.com` | the panel works only on ChatGPT |

No servers, no analytics, no tracking. Tests: `npm install && npm test` (jsdom simulations of chatgpt.com, `tests/auto-folders.js` covers 1.7). See **[PRIVACY.md](PRIVACY.md)**.

### Contact
Bug reports, ideas, questions: **[GitHub Issues](../../issues)** or **[contact@justplguy.com](mailto:contact@justplguy.com)**.

---

## 🇵🇱 Polski

### Instalacja
**Polecane:** zainstaluj z **[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/chatkit-pro-by-justplguy/)** — aktualizuje się sama.

**Do testów (tymczasowo, znika po restarcie Firefoksa):**
1. Pobierz **`ChatKit-Pro-Firefox-v1.10.0.zip`** z **[Releases](../../releases)** i rozpakuj.
2. Otwórz `about:debugging#/runtime/this-firefox`.
3. Kliknij **Załaduj tymczasowy dodatek…** i wskaż `manifest.json` z rozpakowanego folderu.
4. Otwórz [chatgpt.com](https://chatgpt.com) i kliknij okrągły przycisk **🧰** (albo Alt+Shift+K). **Ikona CK** na pasku to włącznik: czerwona = włączona, szara = wyłączona.

### Co jest w środku
To samo co w wersji na Chrome: **kalendarz czatów** (czaty zaczęte i pisane każdego dnia), **profile instrukcji niestandardowych** (zapis i przełączanie personalizacji ChatGPT, z cofaniem) i **skróty tekstowe** (`;podpis` + spacja) *— nowość w 1.10*, **dane osobno dla każdego konta ChatGPT** (foldery, tagi, gwiazdki, notatki i reguły), **dźwięk po zakończeniu odpowiedzi**, **zwijanie długich odpowiedzi**, **długość rozmowy + Kontynuuj w nowym czacie**, opcjonalnie Enter = nowa linia i ↑ / ↓ historia promptów, import z wyborem Dołącz albo Zastąp *— nowość w 1.9*, **schludniejszy panel** (akcje pojawiają się po zaznaczeniu czatów, eksport w jednym oknie), **szablony reguł** i **pełna kopia zapasowa** (wszystkie czaty w Markdown i Twoje dane w jednym ZIP-ie) *— nowość w 1.8*, **auto-foldery** (reguły w Sprzątaniu, które przenoszą czaty do folderu według słów w tytule albo własnego GPT — także nowe czaty) i **wcześniejszy czat jako kontekst** (⤵ na liście czatów albo `Shift+Enter` w szybkim skoku) *— nowość w 1.7*, kolejka wiadomości (pisz dalej, kiedy ChatGPT odpowiada), łańcuchy promptów (`Alt+Shift+Q`), historia promptów, notatnik (`Alt+Shift+N`), zakreślenia z adnotacjami, masowe usuwanie, archiwizacja, przywracanie i zmiana nazw czatów, szybki skok (Alt+Shift+J), tagi na czatach, masowe przenoszenie do projektu ChatGPT (i z powrotem), kopiowanie linków zaznaczonych czatów, menedżer udostępnionych linków, czyszczenie Biblioteki z obrazów i innych plików (PDF, dokumenty, wideo, audio…) z plikami z usuniętych czatów i podglądem kosza, foldery i gwiazdki, eksport (Markdown, HTML, PDF, ZIP z plikiem na czat, Markdown + YAML dla Obsidiana / Notion, tylko wybrane wiadomości), licznik nad polem wiadomości, przewijanie za długą odpowiedzią, znaczniki czasu, minimapa z licznikami czatu, zakładki i notatki, przycisk „Zapisz” przy blokach kodu, szerokość czatu i rozmiar czcionki, przypomnienie o kopii zapasowej, biblioteka promptów z tagami i ulubionymi, wyszukiwanie pełnotekstowe, reguły porządków, statystyki, 6 motywów panelu, klasyczny ciemny motyw, 20 języków (PL, EN, FR, DE, ES, PT-BR, IT, NL, CS, UK, TR, JA, ZH-CN, KO, ID, VI, RU, HI, TH, ZH-TW).

### Uprawnienia
| Uprawnienie | Po co |
|---|---|
| `storage` | foldery, gwiazdki, prompty, historia promptów, notatki, zakreślenia, reguły auto-folderów i ustawienia — zapisane lokalnie |
| `downloads` | zapisywanie wybranych plików z Biblioteki |
| `chatgpt.com`, `chat.openai.com` | panel działa tylko na ChatGPT |

Bez serwerów, analityki i śledzenia. Szczegóły: **[PRIVACY.md](PRIVACY.md)**.

### Kontakt
Błędy, pomysły, pytania: **[GitHub Issues](../../issues)** albo **[contact@justplguy.com](mailto:contact@justplguy.com)**.

---

MIT © JustPLGuy
