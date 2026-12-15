# Changelog

## v1.10.0 — 2026-12-15
### English
- 🧭 **A tidier panel** — a menu on the left with Chats, Calendar, Search, Prompts, Profiles, Files and Tools (Settings at the bottom) and sub-tabs at the top, instead of one long row of tabs and “⋯ More”. Each group remembers its last sub-tab. Settings are now in collapsible sections with a search box; “About” shows how to rate ChatKit Pro in your browser's store and support it on Ko-fi
- 📅 **Chat calendar** — a new 📅 Calendar item in the menu: a month view and a strip with the last 12 months. Click a day to see the chats you **started** that day and the chats you **wrote in** that day (with the number of your messages); open them, move them to a folder or select them in the chat list. Writing days come from chats you open, from your answers in the open chat and from the full-text index (“Index day history”); chats without that history show only their last activity (~). Kept separately for each ChatGPT account. An open calendar updates by itself while you write
- 👤 **Custom instruction profiles** — 👤 Profiles in the menu: save your ChatGPT personalization (custom instructions, nickname, occupation, more about you, base style and characteristics) as a profile and switch between profiles with one click. “Show everything” shows every field in full; “Undo last change” brings back the settings from before the last switch. Profiles are shared between accounts (so you can copy your instructions to another account) and are included in the JSON backup
- ⚡ **Text shortcuts** — Prompts → ⚡ Shortcuts: type a shortcut such as `;sig` in the message box and press Space or Tab — it turns into the saved text (several lines, `{date}`, `{time}`). Shared between accounts, included in the JSON backup, can be turned off
- 🗄 **Full backup: faster and safer** — it keeps a normal pace when the ChatGPT tab is in the background (the pauses are timed by the extension's background script, which the browser doesn't slow down), ⏹ Stop now saves a ZIP with the chats downloaded so far, the new option “Only new or changed chats since the last backup” (remembered separately for each ChatGPT account) makes the next backup take minutes, and the status shows about how many minutes are left
- 🔍 The full-text index now also remembers on which days you wrote in each chat (for the calendar); chats indexed with an older version are indexed again once
- 🌓 The “Classic dark mode” option is now called “Gray ChatGPT background instead of black (the old look)” — it works as before
- No new permissions
### Polski
- 🧭 **Uporządkowany panel** — menu po lewej: Czaty, Kalendarz, Szukaj, Prompty, Profile, Pliki i Narzędzia (Ustawienia na dole) oraz podzakładki u góry, zamiast długiego rzędu zakładek i „⋯ Więcej”. Każda grupa pamięta ostatnią podzakładkę. Ustawienia są w zwijanych sekcjach z wyszukiwarką; „O wtyczce” pokazuje, jak ocenić ChatKit Pro w sklepie Twojej przeglądarki i wesprzeć go na Ko-fi
- 📅 **Kalendarz czatów** — nowa pozycja 📅 Kalendarz w menu: widok miesiąca i pasek z ostatnimi 12 miesiącami. Kliknij dzień, żeby zobaczyć czaty, które tego dnia **zacząłeś**, i czaty, w których tego dnia **pisałeś** (z liczbą Twoich wiadomości); otwórz je, przenieś do folderu albo zaznacz na liście czatów. Dni pisania pochodzą z czatów, które otwierasz, z odpowiedzi w otwartym czacie i z indeksu pełnotekstowego („Zaindeksuj historię dni”); czaty bez tej historii pokazują tylko ostatnią aktywność (~). Osobno dla każdego konta ChatGPT. Otwarty kalendarz odświeża się sam, gdy piszesz
- 👤 **Profile instrukcji niestandardowych** — 👤 Profile w menu: zapisz personalizację ChatGPT (instrukcje niestandardowe, imię, zajęcie, więcej o Tobie, styl i cechy) jako profil i przełączaj profile jednym kliknięciem. „Pokaż wszystko” pokazuje każde pole w całości; „Cofnij ostatnią zmianę” przywraca ustawienia sprzed ostatniego przełączenia. Profile są wspólne dla kont (możesz przenieść instrukcje na inne konto) i są w kopii JSON
- ⚡ **Skróty tekstowe** — Prompty → ⚡ Skróty: wpisz w polu wiadomości skrót, np. `;podpis`, i naciśnij spację albo Tab — zamieni się w zapisany tekst (kilka linii, `{date}`, `{time}`). Wspólne dla kont, w kopii JSON, do wyłączenia
- 🗄 **Kopia całości: szybsza i bezpieczniejsza** — idzie normalnym tempem także wtedy, gdy karta ChatGPT jest w tle (przerwy odmierza skrypt tła wtyczki, którego przeglądarka nie spowalnia), ⏹ Zatrzymaj zapisuje teraz ZIP z pobranymi do tej pory czatami, nowa opcja „Tylko nowe i zmienione czaty od ostatniej kopii” (osobno dla każdego konta ChatGPT) sprawia, że kolejna kopia trwa minuty, a status pokazuje, ile mniej więcej minut zostało
- 🔍 Indeks pełnotekstowy zapamiętuje też, w które dni pisałeś w każdym czacie (dla kalendarza); czaty zaindeksowane starszą wersją zostaną jednorazowo zaindeksowane ponownie
- 🌓 Opcja „Klasyczny tryb ciemny” nazywa się teraz „Szare tło ChatGPT zamiast czarnego (dawny wygląd)” — działa jak dotąd
- Bez nowych uprawnień

## v1.9.0 — 2026-12-08
### English
- 👤 **Separate data for each ChatGPT account** — folders, tags, stars, bookmarks, chat notes, highlights and rules now belong to the ChatGPT account (and workspace) you are signed in with, so two accounts in one browser no longer share them. Prompts, prompt chains, prompt history, the notepad and settings stay shared. Your existing data moves to the account you use first after the update — nothing is lost. Only a short hash of the account ID is stored, never your e-mail
- 🔢 **Correct folder and tag counts** — counters include only chats that are really on your chat list (a folder no longer says “120” when it is empty, e.g. after importing data from another account)
- ⬆ **Import: Merge or Replace** — importing a JSON backup asks whether to replace the current account's data or merge it in (merge adds missing folders, notes, prompts… and keeps your existing assignments and settings)
- 🔔 **Sound when an answer is finished** — ⚙ Settings → New in 1.9: when the tab is in the background or always, three volume levels and a Test button. Off by default. Generated in the browser (Web Audio), no audio files, no new permissions
- ↕ **Collapse long answers** — a “Collapse / Expand” button on answers longer than about two screens; optionally collapse older long answers in long chats automatically. Clicking a collapsed answer, or jumping to it from the minimap, expands it
- ⏎ **Enter adds a new line (option)** — Ctrl+Enter / ⌘+Enter sends. Works with IME input (Japanese, Chinese, Korean) and with the message queue (Ctrl+Enter while ChatGPT answers = add to the queue). Off by default
- ↑↓ **Previous prompts with the arrow keys (option)** — in an empty message box ↑ / ↓ go through your prompt history; with text in the box the arrows work as usual. Off by default
- 📏 **Conversation length + Continue in a new chat** — above the message box: an estimate of the conversation length (~tokens, about 4 characters per token) and the number of messages. In long chats a “Continue in a new chat” button opens a new chat with the conversation inserted as context — nothing is sent automatically. It is an estimate: the real limit depends on the model and your plan
- 🔒 The remembered chat list now uses the same account hash (the old entry is moved automatically)
- No new permissions
### Polski
- 👤 **Dane osobno dla każdego konta ChatGPT** — foldery, tagi, gwiazdki, zakładki, notatki do czatów, zakreślenia i reguły należą teraz do konta ChatGPT (i workspace), na którym jesteś zalogowany, więc dwa konta w jednej przeglądarce nie mają już wspólnych danych. Prompty, łańcuchy, historia promptów, notatnik i ustawienia są wspólne. Twoje dotychczasowe dane przechodzą do konta, którego użyjesz jako pierwszego po aktualizacji — nic nie ginie. Zapisywany jest tylko krótki skrót identyfikatora konta, nigdy e-mail
- 🔢 **Poprawne liczniki folderów i tagów** — liczą tylko czaty, które naprawdę są na Twojej liście (folder nie pokazuje już „120”, gdy jest pusty, np. po imporcie danych z innego konta)
- ⬆ **Import: Dołącz albo Zastąp** — import kopii JSON pyta, czy zastąpić dane bieżącego konta, czy dołączyć do nich (dołączanie dopisuje brakujące foldery, notatki, prompty… i zostawia Twoje przypisania i ustawienia)
- 🔔 **Dźwięk po zakończeniu odpowiedzi** — ⚙ Ustawienia → Nowości 1.9: gdy karta jest w tle albo zawsze, trzy poziomy głośności i przycisk Test. Domyślnie wyłączony. Generowany w przeglądarce (Web Audio), bez plików audio i bez nowych uprawnień
- ↕ **Zwijanie długich odpowiedzi** — przycisk „Zwiń / Rozwiń” przy odpowiedziach dłuższych niż ok. dwa ekrany; opcjonalnie automatyczne zwijanie starszych długich odpowiedzi w długich czatach. Kliknięcie zwiniętej odpowiedzi albo przejście do niej z minimapy ją rozwija
- ⏎ **Enter dodaje nową linię (opcja)** — Ctrl+Enter / ⌘+Enter wysyła. Działa z IME (japoński, chiński, koreański) i z kolejką wiadomości (Ctrl+Enter, gdy ChatGPT odpowiada = do kolejki). Domyślnie wyłączone
- ↑↓ **Poprzednie prompty strzałkami (opcja)** — w pustym polu wiadomości ↑ / ↓ przechodzą po historii promptów; gdy w polu jest tekst, strzałki działają normalnie. Domyślnie wyłączone
- 📏 **Długość rozmowy + Kontynuuj w nowym czacie** — nad polem wiadomości: szacunkowa długość rozmowy (~tokeny, ok. 4 znaki na token) i liczba wiadomości. W długich czatach przycisk „Kontynuuj w nowym czacie” otwiera nowy czat z rozmową wstawioną jako kontekst — nic nie wysyła się samo. To szacunek: prawdziwy limit zależy od modelu i planu
- 🔒 Zapamiętana lista czatów używa teraz tego samego skrótu konta (stary wpis przenosi się sam)
- Bez nowych uprawnień

## v1.8.2 — 2026-12-07
### English
- 👋 **Welcome page with a mini tutorial** — after the first install ChatKit Pro opens https://chatkit.justplguy.com/welcome/ in your language: three steps to start (pin the icon, open ChatGPT, click the red 🧰 or press Alt+Shift+K) and four short clips showing the basics (the panel, bulk cleanup, folders, export). Updates still open “What's new” as before
- 💬 **Goodbye page with a quick survey** — when you uninstall ChatKit Pro, the browser opens https://chatkit.justplguy.com/goodbye/ where you can tick why and leave a note. Optional; the extension itself sends nothing. The address contains only the language and the version number
- No new permissions (`runtime.setUninstallURL` needs none)
### Polski
- 👋 **Strona powitalna z mini poradnikiem** — po pierwszej instalacji ChatKit Pro otwiera https://chatkit.justplguy.com/welcome/ w Twoim języku: trzy kroki na start (przypnij ikonę, otwórz ChatGPT, kliknij czerwony 🧰 albo Alt+Shift+K) i cztery krótkie klipy z podstawami (panel, sprzątanie hurtem, foldery, eksport). Po aktualizacji nadal otwiera się „Co nowego”
- 💬 **Strona pożegnalna z krótką ankietą** — po odinstalowaniu ChatKit Pro przeglądarka otwiera https://chatkit.justplguy.com/goodbye/, gdzie możesz zaznaczyć powód i zostawić wiadomość. Dobrowolnie; sama wtyczka niczego nie wysyła. W adresie jest tylko język i numer wersji
- Bez nowych uprawnień (`runtime.setUninstallURL` ich nie wymaga)

## v1.8.1 — 2026-12-07
### English
- 📌 **Chats in pinned projects** — chats inside a pinned ChatGPT project were missing from the chat list, the full-text search index, bulk actions and the full backup, because ChatGPT leaves them out of its regular chat list. ChatKit Pro now also loads the chats of every project
- 🦊 **Firefox: no more busy tab after indexing** — the full-text search index opened a new database connection for every operation and never closed it, which could keep a ChatGPT tab at 100% CPU. One shared connection is used now
### Polski
- 📌 **Czaty w przypiętych projektach** — czaty z przypiętego projektu ChatGPT nie pokazywały się na liście czatów, w indeksie wyszukiwania w treści, w akcjach hurtem i w pełnej kopii zapasowej, bo ChatGPT pomija je w swojej zwykłej liście czatów. ChatKit Pro dociąga teraz czaty z każdego projektu
- 🦊 **Firefox: karta nie mieli już po indeksowaniu** — indeks wyszukiwania w treści otwierał nowe połączenie z bazą przy każdej operacji i nigdy go nie zamykał, przez co karta ChatGPT potrafiła zająć 100% procesora. Teraz używane jest jedno wspólne połączenie

## v1.8.0 — 2026-12-06
### English
- ☑️ **Actions appear when you select** — the bar at the bottom of the Chats and Archive tabs stays clean until you select chats; then it shows “N selected”, ★, 📁 Move to…, Archive (Restore), Delete and ⋯ More (Export…, Rename, Links, Tags, Project, Deselect). Button names are unchanged
- ⬇ **Export in one window** — ⋯ More → Export… opens one window with all formats (Markdown, Markdown + YAML, HTML, PDF, ZIP · Markdown / HTML / JSON, pick messages); it remembers your last choice
- 📋 **Rule templates** — Cleanup → 📋 Rule templates: tick ready-made rules (Gifts, Work, Code, Study — sorting into a folder by title words, the folder is created if needed; archive old chats; delete old AI images) and add them in one click. Every rule can be edited later
- 🗄 **Full backup** — one ZIP with all your chats as Markdown files (archived chats optional) plus your ChatKit Pro data as JSON (folders, tags, stars, prompts, notes, highlights, rules) and a README. Chats are downloaded one by one at a calm pace, with a Stop button. Button under the chat list (nothing selected) and in ⚙ Settings
- 🗂 **Tidier tabs** — Bookmarks & notes and Statistics moved to ⋯ More next to the tabs; Load all disappears once the whole list is loaded
- ✨ **A short “what's changed” card** once after the update
- 🔧 **Chat list on some accounts** — when ChatGPT reports fewer chats than are already loaded, ChatKit Pro no longer stops loading the list early or calls it complete, and the background refresh no longer replaces a large remembered list with a much smaller one
### Polski
- ☑️ **Akcje po zaznaczeniu** — pasek na dole zakładek Czaty i Archiwum jest pusty, dopóki nie zaznaczysz czatów; wtedy pokazuje „Zaznaczono: N”, ★, 📁 Przenieś do…, Archiwizuj (Przywróć), Usuń i ⋯ Więcej (Eksport…, Zmień nazwy, Linki, Tagi, Projekt, Odznacz). Nazwy przycisków bez zmian
- ⬇ **Eksport w jednym oknie** — ⋯ Więcej → Eksport… otwiera jedno okno ze wszystkimi formatami (Markdown, Markdown + YAML, HTML, PDF, ZIP · Markdown / HTML / JSON, wybór wiadomości); zapamiętuje ostatni wybór
- 📋 **Szablony reguł** — Sprzątanie → 📋 Szablony reguł: zaznacz gotowe reguły (Prezenty, Praca, Kod, Nauka — przenoszenie do folderu według słów w tytule, folder tworzy się sam; archiwizacja starych czatów; usuwanie starych obrazów AI) i dodaj je jednym kliknięciem. Każdą regułę można potem edytować
- 🗄 **Pełna kopia zapasowa** — jeden ZIP ze wszystkimi czatami jako pliki Markdown (archiwum opcjonalnie), danymi ChatKit Pro w JSON (foldery, tagi, gwiazdki, prompty, notatki, zakreślenia, reguły) i plikiem README. Czaty pobierane są po kolei, w spokojnym tempie, z przyciskiem Stop. Przycisk pod listą czatów (gdy nic nie jest zaznaczone) i w ⚙ Ustawieniach
- 🗂 **Schludniejsze zakładki** — Zakładki i notatki oraz Statystyki są w ⋯ Więcej obok zakładek; Wczytaj wszystkie znika, gdy cała lista jest już wczytana
- ✨ **Krótka karta „co się zmieniło”** raz po aktualizacji
- 🔧 **Lista czatów na niektórych kontach** — gdy ChatGPT podaje mniej czatów, niż jest już wczytanych, ChatKit Pro nie przerywa wczytywania listy i nie uznaje jej za kompletną, a odświeżanie w tle nie podmienia dużej zapamiętanej listy na dużo mniejszą

## v1.7.0 — 2026-11-29
### English
- 📁 **Auto-folders** — a new rule in the Cleanup tab, “Sort into a folder”: words in the title (separated with commas; upper/lower case and accents don't matter) and/or a link to a custom GPT → a folder. With “Sort new chats automatically” on, new chats land in the folder by themselves every time the chat list refreshes. Only chats without a folder are moved; a chat you take out of a folder yourself is left alone
- ⤵ **Insert a chat as context** — click ⤵ next to any chat in the Chats tab (or press Shift+Enter in quick jump) and choose “Whole chat” or “Only my messages”: the text goes into the message box of the chat you have open, ready to edit before you send it. Very long chats are trimmed to the most recent messages; if the message box isn't found, the text is copied to the clipboard
- 🌍 **6 new languages** — Indonesian, Vietnamese, Russian, Hindi, Thai and Chinese (Traditional): 20 languages in total, starter prompts included
- 🧹 **Clearer Cleanup tab** — the text at the top of the Cleanup tab now explains every kind of rule; checkboxes in windows sit next to their labels
### Polski
- 📁 **Auto-foldery** — nowa reguła w zakładce Sprzątanie, „Do folderu”: słowa w tytule (po przecinku; wielkość liter i polskie znaki nie mają znaczenia) i/lub link do własnego GPT → folder. Z włączonym „Przenoś nowe czaty automatycznie” nowe czaty same trafiają do folderu przy każdym odświeżeniu listy czatów. Przenoszone są tylko czaty bez folderu; czat, który sam wyjmiesz z folderu, reguła zostawia w spokoju
- ⤵ **Wstaw czat jako kontekst** — kliknij ⤵ przy dowolnym czacie w zakładce Czaty (albo Shift+Enter w szybkim skoku) i wybierz „Cały czat” albo „Tylko moje wiadomości”: tekst trafia do pola wiadomości otwartego czatu i możesz go poprawić przed wysłaniem. Bardzo długie czaty są przycinane do najnowszych wiadomości; gdy nie ma pola wiadomości, tekst trafia do schowka
- 🌍 **6 nowych języków** — indonezyjski, wietnamski, rosyjski, hindi, tajski i chiński tradycyjny: razem 20 języków, z promptami na start
- 🧹 **Czytelniejsze Sprzątanie** — opis na górze zakładki Sprzątanie wyjaśnia teraz każdy rodzaj reguły; pola wyboru w oknach stoją obok swoich opisów

## Firefox v1.6.0 — 2026-11-27
### English
- ⏳ **Message queue** — keep typing while ChatGPT answers: press Enter and your message waits in a queue above the message box (Ctrl+Shift+Enter = always queue). When the answer is finished, ChatKit Pro sends the next one by itself. Edit, reorder, pause or clear the queue; it stays in its own chat and its own tab
- ⛓ **Prompt chains** — save a few prompts as a chain and run them one after another, each one when the previous answer is done. Variables are filled in once for the whole chain. Prompts tab → “Prompt chains”, or `Alt+Shift+Q`
- 🕘 **Prompt history** — every message you send is kept locally (the last 500, a repeated text jumps to the top with ×N). Prompts tab → “History”: search, insert again, add to the queue, save as a prompt. Can be turned off in ⚙ Settings
- 📒 **Notepad** — one note available in every chat, in a floating window you can move and resize (`Alt+Shift+N`); it saves itself. Bookmarks & notes tab: edit notes on excerpts and chat notes, export / import notes as JSON
- 🖍 **Highlights with annotations** — select text in a message and pick one of 4 colors. Click a highlight to add an annotation, change the color or remove it. Highlights come back after reloading and scrolling; they are listed in the minimap and in the notes manager
- 🆕 **“What's new” after every update** — also after small fixes (can still be turned off in ⚙ Settings)
- ⭐ **A one-time, quiet request for a rating** in the panel (at the earliest after 3 days; “Later” once, ✕ = never again)
- ☕ **Support (optional)** — ⚙ Settings → About now has a link to Ko-fi for anyone who'd like to support development; ChatKit Pro stays free. The Shortcuts list there now includes all shortcuts (quick jump, queue, chains, notepad)
- 🔧 **Fixes** — works with ChatGPT's new send / stop button (also for following long answers); safer file downloads from the Library
- 🖥 **Desktop only** — the add-on is now listed for Firefox on computers only (it was never meant for Firefox for Android)
### Polski
- ⏳ **Kolejka wiadomości** — pisz dalej, kiedy ChatGPT odpowiada: Enter odkłada wiadomość do kolejki nad polem wiadomości (Ctrl+Shift+Enter = zawsze do kolejki). Gdy odpowiedź się skończy, ChatKit Pro sam wyśle następną. Kolejkę można edytować, układać, wstrzymać i wyczyścić; trzyma się swojego czatu i swojej karty
- ⛓ **Łańcuchy promptów** — kilka promptów zapisanych jako łańcuch i wysyłanych po kolei, każdy po zakończeniu poprzedniej odpowiedzi. Zmienne uzupełniasz raz dla całego łańcucha. Zakładka Prompty → „Łańcuchy promptów” albo `Alt+Shift+Q`
- 🕘 **Historia promptów** — każda wysłana wiadomość zapisuje się lokalnie (ostatnie 500, powtórzony tekst wskakuje na górę z ×N). Zakładka Prompty → „Historia”: szukaj, wstaw ponownie, dodaj do kolejki, zapisz jako prompt. Do wyłączenia w ⚙ Ustawieniach
- 📒 **Notatnik** — jedna notatka dostępna w każdym czacie, w pływającym oknie do przesuwania i zmiany rozmiaru (`Alt+Shift+N`); zapisuje się sam. Zakładka Zakładki i notatki: edycja notatek do fragmentów i notatek do czatów, eksport / import notatek do JSON
- 🖍 **Zakreślenia z adnotacjami** — zaznacz tekst w wiadomości i wybierz jeden z 4 kolorów. Kliknij zakreślenie, żeby dodać adnotację, zmienić kolor albo je usunąć. Zakreślenia wracają po przeładowaniu i przewinięciu; ich lista jest w minimapie i w menedżerze notatek
- 🆕 **„Co nowego” po każdej aktualizacji** — także po drobnych poprawkach (nadal do wyłączenia w ⚙ Ustawieniach)
- ⭐ **Jednorazowa, dyskretna prośba o ocenę** w panelu (najwcześniej po 3 dniach; „Później” raz, ✕ = nigdy więcej)
- ☕ **Wsparcie (dobrowolne)** — w ⚙ Ustawienia → O wtyczce jest link do Ko-fi dla chętnych do wsparcia rozwoju; ChatKit Pro zostaje darmowy. Lista Skrótów obejmuje teraz wszystkie skróty (szybki skok, kolejka, łańcuchy, notatnik)
- 🔧 **Poprawki** — działa z nowym przyciskiem wysyłania / zatrzymania w ChatGPT (także przewijanie za odpowiedzią); bezpieczniejsze pobieranie plików z Biblioteki
- 🖥 **Tylko na komputer** — dodatek jest teraz oferowany tylko w Firefoksie na komputerze (nie był przeznaczony na Firefoksa na Androida)

## Firefox v1.5.1 — 2026-11-23
### English
- 📋 **Your chat list opens instantly** — ChatKit Pro now remembers the list of your chats (titles and dates, stored locally per ChatGPT account). The panel shows all of them right away, and in the background it quietly fetches the full list from ChatGPT and updates it — no more clicking “Load all” after every browser start. Chats deleted elsewhere (e.g. on your phone) disappear from the list after this check
### Polski
- 📋 **Lista czatów od razu w całości** — ChatKit Pro zapamiętuje listę Twoich czatów (tytuły i daty, lokalnie, osobno dla każdego konta ChatGPT). Panel pokazuje je wszystkie od razu, a w tle spokojnie pobiera pełną listę z ChatGPT i ją uaktualnia — koniec z klikaniem „Wczytaj wszystkie” po każdym uruchomieniu przeglądarki. Czaty usunięte gdzie indziej (np. w telefonie) znikają z listy po tym sprawdzeniu

## Firefox v1.5.0 — 2026-11-22
### English
- ⬇ **Follow the answer** — ChatGPT no longer scrolls down while it writes a long answer. ChatKit Pro keeps the newest line in view, right above the message box. Scroll up to read calmly and it pauses; scroll back to the end and it follows again; a new message starts following from scratch. Toggle: ⚙ Settings → “Follow the answer while ChatGPT is writing” (on by default)
- 🌐 **New website address** — after an update, “What's new” opens on **https://chatkit.justplguy.com/** (the old justplguy.github.io/chatkit-pro address forwards there). Contact: contact@justplguy.com
- ✉ **Website and contact in Settings** — ⚙ Settings → About: a link to the website and an email address for bugs and ideas (contact@justplguy.com)
### Polski
- ⬇ **Przewijanie za odpowiedzią** — ChatGPT przestał sam przewijać w dół, gdy pisze długą odpowiedź. ChatKit Pro trzyma najnowszą linijkę w widoku, tuż nad polem wiadomości. Przewiń w górę, żeby spokojnie czytać — śledzenie się zatrzyma; zjedź na koniec — śledzi dalej; nowa wiadomość — śledzi od nowa. Przełącznik: ⚙ Ustawienia → „Przewijaj za odpowiedzią, gdy ChatGPT pisze” (domyślnie włączone)
- 🌐 **Nowy adres strony** — po aktualizacji „Co nowego” otwiera się na **https://chatkit.justplguy.com/** (stary adres justplguy.github.io/chatkit-pro przekierowuje tutaj). Kontakt: contact@justplguy.com
- ✉ **Strona i kontakt w Ustawieniach** — ⚙ Ustawienia → O wtyczce: link do strony i adres do zgłaszania błędów i pomysłów (contact@justplguy.com)

## Firefox v1.4.0 — 2026-11-21
### English
- 📎 **Files in the Library** — a new switch: **Images / Files / Images + files**. See everything stored in ChatGPT — PDFs, documents, spreadsheets, presentations, video, audio, archives, code — each with a type icon, extension, size and date. Size sorting, download and bulk delete work like for images
- 🗂 **File-type filter** — PDF, documents, spreadsheets, presentations, text, code, archives, video, audio, other
- 🔎 **Files from deleted chats** (Library) — deleting a chat in ChatGPT doesn't delete its files. ChatKit Pro finds these leftovers, shows how many and how many MB, and lets you remove them in one go. Chats that aren't on your list (e.g. in projects) are checked one by one, so nothing is marked by mistake
- 🗑 **Trash preview** — see the files in the Library trash with their total size (read-only; restore or empty it in ChatGPT)
- ↩ **Take chats out of a project** — 📂 Project → “No project (regular chats)”
- 📋 **Copy links** — the selected chats go to the clipboard as “title — link”, one per line
- ↗ **File → chat** — open the chat a file came from (“↗ chat”, the ↗ icon or a double-click); files from deleted chats are marked “🗑 chat deleted”
- ⚠ **Hidden selection warning** — if some selected items are hidden by filters, the confirmation for deleting files and deleting or archiving chats says so
- ℹ After deleting files, the message says clearly that they go to “Recently deleted” in the Library
### Polski
- 📎 **Pliki w Bibliotece** — nowy przełącznik: **Obrazy / Pliki / Obrazy + pliki**. Widać wszystko, co trzymasz w ChatGPT — PDF-y, dokumenty, arkusze, prezentacje, wideo, audio, archiwa, kod — z ikonką typu, rozszerzeniem, rozmiarem i datą. Sortowanie po rozmiarze, pobieranie i hurtowe usuwanie działają jak przy obrazkach
- 🗂 **Filtr typu pliku** — PDF, dokumenty, arkusze, prezentacje, tekst, kod, archiwa, wideo, audio, inne
- 🔎 **Pliki z usuniętych czatów** (Biblioteka) — usunięcie czatu w ChatGPT nie usuwa jego plików. ChatKit Pro znajduje takie pozostałości, pokazuje ile ich jest i ile zajmują, i pozwala usunąć je jednym ruchem. Czaty spoza listy (np. z projektów) są sprawdzane pojedynczo, żeby nic nie zostało oznaczone przez pomyłkę
- 🗑 **Podgląd kosza** — pliki z kosza Biblioteki z łącznym rozmiarem (tylko podgląd; przywracanie i opróżnianie w ChatGPT)
- ↩ **Wyjmowanie czatów z projektu** — 📂 Projekt → „Bez projektu (zwykłe czaty)”
- 📋 **Kopiowanie linków** — zaznaczone czaty trafiają do schowka jako „tytuł — link”, każdy w osobnej linii
- ↗ **Plik → czat** — przejście do czatu, z którego pochodzi plik („↗ czat”, ikonka ↗ albo podwójne kliknięcie); pliki z usuniętych czatów mają plakietkę „🗑 czat usunięty”
- ⚠ **Ostrzeżenie o ukrytych zaznaczonych** — jeśli część zaznaczonych jest schowana przez filtry, potwierdzenie usuwania plików oraz usuwania i archiwizacji czatów mówi o tym wprost
- ℹ Po usunięciu plików komunikat mówi wprost, że trafiają do „Ostatnio usunięte” w Bibliotece

## Firefox v1.3.1 — 2026-11-20
### English
- 🐞 **Full-text search index with many chats** — building the index no longer gets stuck in a loop on ChatGPT's request limit (“too many requests” every minute). After the first limit it slows down so ChatGPT itself keeps working, the pauses grow longer instead of always lasting 1 minute, and chats refused by the limit are retried instead of skipped. Progress is saved after every chat, so you can stop and continue later.
### Polski
- 🐞 **Indeks „Szukaj w treści” przy wielu czatach** — budowa indeksu nie wpada już w pętlę na limicie zapytań ChatGPT („za dużo zapytań” co minutę). Po pierwszym limicie zwalnia, żeby samo ChatGPT dalej działało, przerwy rosną zamiast zawsze trwać minutę, a czaty odrzucone przez limit są ponawiane zamiast pomijane. Postęp zapisuje się po każdym czacie — możesz przerwać i dokończyć później.

## Firefox v1.3.0 — 2026-11-19
### English
- 📂 **Move chats to a ChatGPT project in bulk** — select chats, click 📂 Project and pick the project
- 🔗 **Shared links manager** (Cleanup tab) — see every public link to your chats and Canvas docs, copy or open it, and delete the ones you no longer want public (the chats stay)
- ⌕ **Quick jump** — press `Alt+Shift+J` (or ⌕ in the panel), type a few letters and jump to any chat, folder, tag or prompt. Works without Polish/French accents (“zolw” finds “Żółw”); `#tag` filters
- 🏷 **Tags on chats** — give a chat several tags (#work, #code…), filter by tag in the panel, type `#tag` in the search box, drag chats onto a tag; rename or delete tags in one place
- 🔢 **Counter above the message box** — characters, words and ~tokens of what you're typing (turn off in ⚙ Settings)
- 📝 **Export for Obsidian / Notion** — Markdown with a YAML header (title, dates, link, folder, tags, star); one file or a ZIP with a file per chat
- ✂️ **Export only the messages you pick** — choose questions and answers from one chat (e.g. only your own prompts)
- ⚡ **Archive and delete without F5** — archived and deleted chats disappear from the ChatGPT sidebar right away
- 🔄 Export always uses the latest version of a chat (no 2-minute cache)
- 🎨 **6 panel themes** in ⚙ Settings — dark (default), black (AMOLED), light, black & red, navy, purple
- 🆕 **“What's new” after an update** — after updating to a new version, the “What's new” page opens once in your language (can be turned off in ⚙ Settings)
- ⚡ **Lighter in very long chats** — timestamps used to slow the page down in chats with hundreds of messages (measured: with 1,000 messages from ~120–140 ms of work per second down to ~3 ms); the result is identical
- 🌍 **10 new languages** — Spanish, Portuguese (Brazil), Italian, Dutch, Czech, Ukrainian, Turkish, Japanese, Chinese (Simplified) and Korean — 14 in total. The language follows ChatGPT automatically (or pick it in ⚙ Settings); dates and numbers use the local format
- 🏷 The extension's name and description in the store are translated into all 14 languages
- 🐞 Fixed: in longer languages (e.g. French, German) the last panel tab dropped to a second row — tabs now always fit in one row
### Polski
- 📂 **Masowe przenoszenie czatów do projektu ChatGPT** — zaznacz czaty, kliknij 📂 Projekt i wybierz projekt
- 🔗 **Menedżer udostępnionych linków** (zakładka Sprzątanie) — wszystkie publiczne linki do Twoich czatów i wpisów z Canvas w jednym miejscu: kopiowanie, otwieranie i usuwanie tych, które nie powinny być publiczne (same czaty zostają)
- ⌕ **Szybki skok** — `Alt+Shift+J` (albo ⌕ w panelu), wpisz kilka liter i przejdź do dowolnego czatu, folderu, tagu albo promptu. Działa bez polskich znaków („zolw” znajdzie „Żółw”); `#tag` filtruje
- 🏷 **Tagi na czatach** — czat może mieć kilka tagów (#praca, #kod…), filtr po tagu w panelu, `#tag` w wyszukiwarce, przeciąganie czatów na tag; zmiana nazwy i usuwanie tagów w jednym miejscu
- 🔢 **Licznik nad polem wiadomości** — znaki, słowa i ~tokeny tego, co piszesz (wyłączysz w ⚙ Ustawieniach)
- 📝 **Eksport do Obsidiana / Notion** — Markdown z nagłówkiem YAML (tytuł, daty, link, folder, tagi, gwiazdka); jeden plik albo ZIP z plikiem na czat
- ✂️ **Eksport tylko wybranych wiadomości** — wybierasz pytania i odpowiedzi z jednego czatu (np. tylko swoje prompty)
- ⚡ **Archiwizacja i usuwanie bez F5** — zarchiwizowane i usunięte czaty od razu znikają z paska bocznego ChatGPT
- 🔄 Eksport zawsze bierze najnowszą wersję czatu (bez 2-minutowej pamięci podręcznej)
- 🎨 **6 motywów panelu** w ⚙ Ustawieniach — ciemny (domyślny), czarny (AMOLED), jasny, czarno-czerwony, granatowy, fioletowy
- 🆕 **„Co nowego” po aktualizacji** — po aktualizacji do nowej wersji raz otwiera się strona „Co nowego” w Twoim języku (można wyłączyć w ⚙ Ustawieniach)
- ⚡ **Lżej w bardzo długich czatach** — znaczniki czasu spowalniały stronę w czatach z setkami wiadomości (pomiar: przy 1000 wiadomości z ok. 120–140 ms pracy na sekundę do ok. 3 ms); wynik bez zmian
- 🌍 **10 nowych języków** — hiszpański, portugalski (Brazylia), włoski, niderlandzki, czeski, ukraiński, turecki, japoński, chiński (uproszczony) i koreański — razem 14. Język dopasowuje się sam do ChatGPT (albo wybierz go w ⚙ Ustawieniach); daty i liczby w lokalnym formacie
- 🏷 Nazwa i opis wtyczki w sklepie przetłumaczone na wszystkie 14 języków
- 🐞 Naprawione: w dłuższych językach (np. francuski, niemiecki) ostatnia zakładka panelu spadała do drugiego wiersza — teraz zakładki zawsze mieszczą się w jednym

## Firefox v1.2.0 — 2026-11-18
### English
- 🔴 **On/off switch** — the CK icon in the toolbar now turns ChatKit Pro on and off: red = on, grey = off (everything disappears from ChatGPT; click again and it comes back on the same page, no reload). The panel opens with the 🧰 button or Alt+Shift+K
- 🐞 Fixed: after reloading ChatGPT the extension sometimes vanished from the page — it now restores itself automatically
- 📦 **Export to ZIP** — one file per chat (Markdown, HTML or JSON) in a single ZIP; folder export uses the format you pick
- ↔️ **Chat width and font size** — two sliders in Settings, applied live (great on wide monitors)
- 💾 **Code blocks** — a “Save” button on every code block saves it as a file with the right extension (.py, .js, .json…); the minimap can download all code from a chat at once
- 🔢 **Chat stats** in the minimap — messages, words, characters and estimated tokens
- ✏️ **Bulk rename** — select chats and add a prefix/suffix (e.g. “[Work]”), remove a piece of text or replace it, with a live preview
- 📚 **Prompts 2.0** — ⭐ favorites always on top, #tags with a filter bar, drag-and-drop ordering (⋮⋮), sorting by my order / most used / A–Z / newest
- 💾 **Backup reminder** — once a week (or every 2 weeks / month / never) the panel reminds you to save a copy of your folders, stars, prompts and notes; one click downloads it
- 🕒 **Clearer timestamps** — each one says whose message it is (👤 You in blue on the right, 🤖 ChatGPT in green on the left) and reads naturally: “Today, 01:30”, “Yesterday, 23:10”, weekday and short date for older messages
- 🐞 Fixed: settings sliders and checkboxes sometimes ignored a second change until the panel was reopened
- ⚡ **Far fewer requests to ChatGPT** — fixes “Too many requests” / “Unable to load conversation” (HTTP 429) that heavy users could hit. Timestamps no longer re-download an open chat every few seconds (one request per chat, and only after you stop on it); chats you just viewed are reused; background tabs make no requests; bulk actions run at a calmer pace
- 🛑 **Respects ChatGPT's limits** — if ChatGPT answers “too many requests”, ChatKit Pro pauses all its requests in every tab (at least 60 s, as long as ChatGPT asks) instead of retrying; bulk actions resume by themselves after the pause and the panel shows a countdown
- 🚫 Installing the extension no longer opens a ChatGPT tab
### Polski
- 🔴 **Włącznik** — ikona CK na pasku przeglądarki włącza i wyłącza ChatKit Pro: czerwona = włączona, szara = wyłączona (wszystko znika z ChatGPT; kliknij ponownie, a wróci na tej samej stronie, bez przeładowania). Panel otwierasz przyciskiem 🧰 albo Alt+Shift+K
- 🐞 Naprawione: po odświeżeniu ChatGPT wtyczka czasem znikała ze strony — teraz sama się przywraca
- 📦 **Eksport do ZIP** — osobny plik dla każdego czatu (Markdown, HTML albo JSON) w jednym ZIP-ie; eksport folderu używa wybranego formatu
- ↔️ **Szerokość czatu i rozmiar czcionki** — dwa suwaki w ustawieniach, zmiany widać od razu (świetne na szerokich monitorach)
- 💾 **Bloki kodu** — przycisk „Zapisz” przy każdym bloku zapisuje go do pliku z dobrym rozszerzeniem (.py, .js, .json…); w minimapie pobierzesz cały kod z czatu naraz
- 🔢 **Liczniki czatu** w minimapie — wiadomości, słowa, znaki i przybliżona liczba tokenów
- ✏️ **Masowa zmiana nazw** — zaznacz czaty i dodaj prefiks/sufiks (np. „[Praca]”), usuń fragment albo zamień go na inny, z podglądem na żywo
- 📚 **Prompty 2.0** — ⭐ ulubione zawsze na górze, #tagi z paskiem filtrów, kolejność ustawiana przeciąganiem (⋮⋮), sortowanie: moja kolejność / najczęściej używane / A–Z / najnowsze
- 💾 **Przypomnienie o kopii zapasowej** — co tydzień (albo co 2 tygodnie / co miesiąc / nigdy) panel przypomina o zapisaniu kopii folderów, gwiazdek, promptów i notatek; jeden klik i gotowe
- 🕒 **Czytelniejsze znaczniki czasu** — każdy mówi, czyja to wiadomość (👤 Ty na niebiesko po prawej, 🤖 ChatGPT na zielono po lewej) i jest zrozumiały od razu: „Dziś, 01:30”, „Wczoraj, 23:10”, dzień tygodnia i krótka data przy starszych wiadomościach
- 🐞 Naprawione: suwaki i przełączniki w ustawieniach czasem ignorowały kolejną zmianę do ponownego otwarcia panelu
- ⚡ **Dużo mniej zapytań do ChatGPT** — naprawia „Too many requests” / „Nie można wczytać konwersacji” (HTTP 429), które mogły się pojawiać przy intensywnym używaniu. Znaczniki czasu nie pobierają już otwartego czatu co kilka sekund (jedno zapytanie na czat i dopiero, gdy się na nim zatrzymasz); przed chwilą oglądane czaty nie są pobierane ponownie; karty w tle nic nie wysyłają; operacje hurtowe idą spokojniejszym tempem
- 🛑 **Szanuje limity ChatGPT** — gdy ChatGPT odpowie „za dużo zapytań”, ChatKit Pro wstrzymuje wszystkie swoje zapytania we wszystkich kartach (min. 60 s, tyle ile prosi ChatGPT) zamiast ponawiać; operacje hurtowe same ruszają po przerwie, a panel pokazuje odliczanie
- 🚫 Instalacja wtyczki nie otwiera już karty z ChatGPT

## Firefox v1.1.0 — 2026-11-17
### English
- First Firefox version — the same features as Chrome v1.1.0
- Firefox-specific: ChatGPT requests run in the page context, the toolbar icon is pinned by default, search highlighting no longer uses innerHTML
### Polski
- Pierwsza wersja na Firefoksa — te same funkcje co Chrome v1.1.0
- Specyficzne dla Firefoksa: zapytania do ChatGPT idą z kontekstu strony, ikona jest od razu przypięta na pasku, podświetlanie wyników wyszukiwania bez innerHTML

## v1.1.0 — 2026-11-17
### English
- Welcome card after installing — 5 quick tips to get started
- Clear “Log in to ChatGPT” message instead of an error when you're logged out
- Fewer permissions: `scripting` removed — a ChatGPT tab opened before installing is simply reloaded and the panel opens
- Removed the experimental “All files” Library filter
- Minimum Chrome version declared (111)
- Fixed: note/bookmark buttons for selected text were empty until the minimap was opened, and overlapped ChatGPT's own “Ask ChatGPT” popup — now labeled and shown below the selection, with a confirmation
- Opening a chat from the list no longer resets the panel: it navigates without a reload when possible, otherwise the loaded list, filters and scroll position are restored; Ctrl+click / middle-click opens a new tab

### Polski
- Karta powitalna po instalacji — 5 wskazówek na start
- Czytelny komunikat „Zaloguj się do ChatGPT” zamiast błędu, gdy nie jesteś zalogowany
- Mniej uprawnień: usunięte `scripting` — karta ChatGPT otwarta przed instalacją jest przeładowywana i panel otwiera się sam
- Usunięty eksperymentalny filtr „Wszystkie pliki” w Bibliotece
- Zadeklarowana minimalna wersja Chrome (111)
- Naprawione: przyciski notatki/zakładki przy zaznaczonym tekście były puste, dopóki nie otworzyło się minimapy, i nachodziły na okienko „Zapytaj ChatGPT” — teraz mają napisy, są pod zaznaczeniem i pokazują potwierdzenie
- Otwarcie czatu z listy nie resetuje już panelu: jeśli się da, przejście bez przeładowania; w przeciwnym razie wczytana lista, filtry i miejsce przewinięcia wracają; Ctrl+klik / środkowy przycisk = nowa karta

## v1.0.1 — 2026-11-17
### English
- Ready for the Chrome Web Store: the store version updates through Chrome and skips the GitHub check
- Store listing translations (name and short description in EN / PL / FR / DE)
- Settings (⚙) moved to the panel header — tabs fit on one line in every language
- Library grid: AI / project badges on the thumbnail corner, cleaner captions

### Polski
- Gotowe pod Chrome Web Store: wersja ze sklepu aktualizuje się przez Chrome i nie sprawdza GitHuba
- Tłumaczenia nazwy i krótkiego opisu (PL / EN / FR / DE)
- Ustawienia (⚙) przeniesione do nagłówka panelu — zakładki mieszczą się w jednej linii w każdym języku
- Siatka Biblioteki: plakietki AI / projekt na rogu miniatury, czytelniejsze podpisy

## v1.0.0 — 2026-11-17 — first public release / pierwsze wydanie

### English
- **Bulk actions on chats** — select any number of chats (Shift+click for ranges) and delete, archive, star or move them to folders
- **Archive tab** — browse archived chats, restore or delete them in bulk
- **Library cleanup** — bulk delete and download images/files (deleting a chat does not delete its files); thumbnail grid, size sorting, AI-generated / uploaded and project filters, running size total
- **Folders & stars** — nested, colored folders with drag & drop; marks also shown in the ChatGPT sidebar
- **Export** — selected chats or whole folders to Markdown, HTML or PDF, with per-message timestamps
- **Timestamps** — date and time above every message
- **Prompt library** — `{{variables}}`, categories, import/export, starter pack; quick insert with Alt+Shift+P or `//`
- **Minimap** — outline of long chats, in-chat search, jump to any message
- **Bookmarks & notes** — on messages, whole chats and selected excerpts
- **Full-text search** across all chats (local index)
- **Cleanup rules** with preview · **Statistics** · **Classic dark mode**
- **Languages:** English, Polish, French, German
- Toolbar icon opens the panel; backup/import of all local data
- Daily update check on GitHub Releases — green bar in the panel and a badge on the icon when a new version is out

### Polski
- **Masowe operacje na czatach** — usuwanie, archiwizacja, gwiazdki, foldery (Shift+klik = zakres)
- **Archiwum** — przeglądanie, przywracanie i usuwanie zarchiwizowanych czatów
- **Czyszczenie Biblioteki** — masowe usuwanie i pobieranie zdjęć/plików; siatka miniatur, sortowanie po rozmiarze, filtry AI/wgrane i projekty, licznik miejsca
- **Foldery i gwiazdki** — zagnieżdżone, kolorowe, przeciąganie; oznaczenia także w pasku bocznym ChatGPT
- **Eksport** do Markdown / HTML / PDF z godziną każdej wiadomości
- **Znaczniki czasu** nad każdą wiadomością
- **Biblioteka promptów** — zmienne `{{...}}`, kategorie, import/eksport, pakiet startowy; Alt+Shift+P albo `//`
- **Minimapa** — spis treści, wyszukiwanie w rozmowie, przeskok do wiadomości
- **Zakładki i notatki** — na wiadomościach, czatach i zaznaczonych fragmentach
- **Wyszukiwanie w treści** wszystkich czatów (lokalny indeks)
- **Reguły sprzątania** z podglądem · **Statystyki** · **Klasyczny tryb ciemny**
- **Języki:** angielski, polski, francuski, niemiecki
- Ikona na pasku otwiera panel; kopia zapasowa i import wszystkich danych
- Codzienne sprawdzanie aktualizacji w GitHub Releases — zielony pasek w panelu i plakietka na ikonie przy nowej wersji
