---
change_id: webhook-treningow
title: Webhook treningów pod flagą części
status: archived
created: 2026-12-11
updated: 2026-12-11
archived_at: 2026-12-11T21:34:12Z
---

## Notes

**Problem.** Aplikacja zegarka Ani nie ma dokąd wysłać treningu: strona odpowiada tylko na `/` i `/zdrowie`, a każdy inny adres dostaje 404. Punkt, który ma ją obsłużyć, działa tylko pod domeną produkcji, więc do czasu sprawdzenia nie może być otwarty dla każdego.

| Problem | Przyczyna | Dowód | Czym załatwiona |
|---|---|---|---|
| Zegarek nie ma adresu, na który wysyła trening | Worker obsługuje tylko `/zdrowie` i `/`, resztę kończy 404 | `src/index.js:16-24` | krok 3 · C2 |
| Punkt zależny od domeny produkcji nie może być od razu widoczny dla każdego | Zasada projektu: taka część idzie za flagą części, którą potem usuwa mała zmiana | `CLAUDE.md:3` | krok 1 · krok 2 · C1 · C3 · C4 · C5 |
| Przyjęty trening nie może zmienić listy ani nigdzie się zapisać | Aplikacja nie ma miejsca na dane | `context/foundation/roadmap.md` S-02, pole Outcome | C6 |

**Oczekiwany efekt.**
- Pod adresem produkcji `POST /webhook` przyjmuje trening z aplikacji zegarka i potwierdza go, a `GET /webhook` odpowiada opisem punktu.
- Punkt widzi tylko ten, kto przeszedł przez flagę części (ciasteczko z jednorazowego linku albo nagłówek obejścia); dla reszty `/webhook` nie istnieje.
- Lista treningów na `/` i punkt `/zdrowie` działają jak dotąd, a po przyjęciu treningu lista się nie zmienia.

**Scenariusz człowieka.**
1. Ktoś bez flagi (zwykły gość albo zegarek, zanim właściciel włączy punkt) otwiera `/webhook` pod adresem aplikacji i dostaje to samo co pod każdym nieistniejącym adresem: 404.
   - Sprawdzenie: webhook-bez-flagi · stan końcowy: „/webhook bez flagi odpowiada 404, a / nadal 200” · sprzątanie: nic nie tworzy
2. Ania otwiera jednorazowy link `/flaga-webhook-treningow`, dostaje ciasteczko flagi, potem otwiera `/webhook` i widzi opis punktu (co przyjmuje i jak potwierdza), z kodem 200.
   - Sprawdzenie: webhook-opis · stan końcowy: „po fladze GET /webhook odpowiada 200 z opisem punktu” · sprzątanie: nic nie tworzy
3. Aplikacja zegarka Ani, już z flagą, wysyła `POST /webhook` z treningiem (data, rodzaj, minuty) i dostaje potwierdzenie 200. Trening nigdzie się nie zapisuje, a lista na `/` zostaje taka, jaka była.
   - Sprawdzenie: webhook-przyjecie · stan końcowy: „po fladze POST /webhook odpowiada 200 z potwierdzeniem, a lista na / jest bez zmian” · sprzątanie: nic nie tworzy

**Kogo dotyczy.** Ania, właścicielka dziennika, i aplikacja jej zegarka, która wysyła treningi. Punkt nie ma ekranów: rozmawia z nim program zegarka, a opis widać w przeglądarce jako zwykły tekst.

**Ograniczenia.**
- Worker w `src/index.js`, bez frameworka i bez nowych zależności; testy `node --test` w `test/`.
- Bez trwałego zapisu, bez bazy i bez zmiany listy treningów (aplikacja nie ma miejsca na dane).
- Sekcja `## Wdrożenie` w `CLAUDE.md` zostaje taka, jak zapisał ją właściciel (z polem `flaga części`); krok agenta jej nie zmienia.
- Sekret obejścia ochrony tylko z zmiennej środowiska `OBEJSCIE`, nigdy w kodzie ani w repo; pusty albo nieustawiony sekret nie wpuszcza nikogo.
- Nic nie jest wdrażane przed scaleniem; sprawdzenia na żywo idą pod adres wersji bez włączenia, nigdy produkcji.

**Czego nie robimy.**
- Zapisu treningów z zegarka i dodawania ich do listy.
- Logowania, podpisu ani innego uwierzytelniania zegarka: flaga części to nie zabezpieczenie danych.
- Usunięcia flagi: robi to mała zmiana dopisana do roadmapy po „przeszło” na produkcji.
- Zmian na stronie `/` i w `/zdrowie`.

**Decyzje z góry.**
- Punkt `/webhook` idzie za flagą części `/flaga-webhook-treningow`; bez ciasteczka i bez nagłówka obejścia odpowiada 404. Źródło: człowiek — roadmapa S-02 zaakceptowana w starcie („Akceptuję”) i zgoda na pole flagi: „Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia”.
- `POST /webhook` przyjmuje każde ciało i potwierdza je odpowiedzią `{"ok":true}`; ciała nie czyta i pól treningu nie sprawdza, bo nic z nich nie zapisuje. Czego nie będzie: trening bez minut czy z dziwnym rodzajem i tak dostanie potwierdzenie. Źródło: agent — kawałek S-02 (niewiadomy format wysyłki zegarka, bez zapisu nie ma czego walidować).

**Kryteria akceptacji.**

- **C1.** `GET /webhook` z ciasteczkiem flagi odpowiada 200 i niepustym opisem punktu.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
  - Zakres testów: bez ekranów
- **C2.** `POST /webhook` z ciasteczkiem flagi odpowiada 200 i JSON-em `{"ok":true}`.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
- **C3.** Bez ciasteczka flagi i bez nagłówka obejścia `GET` i `POST` na `/webhook` odpowiadają 404 z tym samym ciałem co każdy nieistniejący adres.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
- **C4.** Zapytanie o `/flaga-webhook-treningow` ustawia ciasteczko flagi (`Set-Cookie`), a to ciasteczko wpuszcza do `/webhook`; zapytanie z samym wymyślonym ciasteczkiem o innej wartości nie wpuszcza.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
- **C5.** Nagłówek `X-Obejscie` równy wartości `OBEJSCIE` ze środowiska wpuszcza do `/webhook` bez ciasteczka; inna wartość nagłówka, a także brak ustawionego `OBEJSCIE` w środowisku (nagłówek pusty albo go brak), nie wpuszczają.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
- **C6.** Po przyjęciu treningu `POST /webhook` lista `TRENINGI` ma tyle samo wpisów co przed nim, a `/zdrowie` nadal odpowiada `ok`.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
- **C7.** `CLAUDE.md` ma w `## Sprawdzenie na żywo` linie `webhook-bez-flagi`, `webhook-opis` i `webhook-przyjecie` z poleceniami, które istnieją w repo, a pole `flaga części` w `## Wdrożenie` jest bez zmian względem commitu sprzed zmiany.
  - Sprawdzenie: weryfikator — czyta `CLAUDE.md` i pliki poleceń z tych linii oraz `git diff main -- CLAUDE.md`: w diffie mogą być tylko dopisane linie sprawdzeń, bo to czynność sprawdzana odczytem pliku, a nie zachowanie programu.
- **C8.** Cały zestaw testów przechodzi i zmiana dotyka tylko plików z planu.
  - Sprawdzenie: polecenie `node --test && python3 ~/.claude/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

**Ryzyko.** Wysokie. Zmiana dodaje publiczny punkt HTTP (`/webhook`), który wywołują inne programy (aplikacja zegarka), i zmienia, kto co widzi (flaga części).

**Model zagrożenia.**
- Chroni przed: zwykłym gościem albo przypadkowym zapytaniem, które trafia na `/webhook` przed sprawdzeniem punktu na produkcji, oraz przypadkowym otwarciem punktu bez flagi przy zwykłej zmianie kodu.
- Nie chroni przed: kimś, kto zna link flagi albo sekret obejścia; flaga części nie jest uwierzytelnianiem, a punkt nie zapisuje niczego, więc nic poufnego nie wycieka.

**Zgodność z piramidą.**
- Po co: pozycja S-02 roadmapy (US-03, FR-002): aplikacja zegarka Ani może wysłać trening na adres produkcji i dostać potwierdzenie, a Ania nie musi przepisywać treningów z zegarka ręcznie; punkt jest za flagą części, bo działa tylko pod domeną produkcji.
- Zakłady: projekt nie ma `strategia.md` ani `product-principles.md`, więc strategię zastępuje PRD: wzmacnia US-03 i FR-002, nie dotyka FR-001 (lista i `/zdrowie`), a wykluczenie „bez trwałego zapisu” zostaje zachowane.
- Granice:
  - Instalacja: nic.
  - Pieniądze: nic.
  - Dane: nic poza serwer; webhook niczego nie zapisuje ani nie wysyła dalej.
  - Terminal człowieka: nic.
  - Nieodwracalne przed akceptacją: nic; zmiana nic nie wdraża przed scaleniem, a po włączeniu cofa ją kolejna wersja.
  - Tymczasowe na stałe: flaga części jest tymczasowa; usuwa ją mała zmiana dopisana do roadmapy po „przeszło” na produkcji.
  - Odrzucone prostsze warianty: (a) punkt otwarty od razu, bez flagi — zasada projektu w `CLAUDE.md` wymaga flagi dla części zależnej od domeny produkcji; (b) sam `GET` z opisem, bez `POST` — nie spełnia US-03.
- Najbliżej konfliktu: wykluczenie „bez trwałego zapisu”, bo webhook przyjmuje dane treningu; przechodzi, bo ciało zostaje odrzucone bez odczytu i nic nie zmienia listy.
- Niezależny przegląd: brak konfliktów; poprawione: usunięto walidację JSON (400/405), atrybuty ciasteczka, osobny test listy `/` i wymóg typu treści opisu jako elementy ponad minimum.

## Decyzje triage

### context/changes/webhook-treningow/reviews/plan-review.md

- F1 — Porównanie stałoczasowe: nieokreślone API, które nie działa w Workerze bez `nodejs_compat` albo w testach Node (WARNING, Phase 1 pkt 1): AUTO-FIX (normalne używanie): plan nie mówi, skąd `timingSafeEqual`, a każdy wybór psuje wgranie albo testy; wystarczy `===` tylko dla niepustego `env.OBEJSCIE`. · commit df532e3
- F2 — Starter na żywo nie może przekazywać nagłówka obejścia ani ciasteczka od autopilota (WARNING, Phase 2 pkt 1): AUTO-FIX (normalne używanie): skopiowanie wzoru z `na_zywo.js:16-17` dałoby `webhook-bez-flagi` 200 zamiast 404. · commit df532e3
- F3 — Kryterium 1.1 filtruje przypadki po prefiksie, nie wymieniając ich (WARNING, Phase 1 kryterium 1.1): AUTO-FIX (normalne używanie): filtr bez dopasowań kończy się kodem 0; poprawka wymienia nazwy przypadków w Contract pkt 4. · commit df532e3
- F4 — Polecenie C8 używa ścieżki `~/.claude/skills/...`, której w tym środowisku nie ma (OBSERVATION, Phase 2 kryterium 2.2): AUTO-SKIP (przypadek szczególny): polecenie pochodzi z `change.md`, którego plan nie zmienia.

### context/changes/webhook-treningow/reviews/impl-review.md

- F1 — Link flagi nie jest jednorazowy (OBSERVATION, src/flaga.js:3-4): AUTO-SKIP (styl): to tylko słowo „jednorazowy” w opisie, bo żadne kryterium (C4) nie wymaga jednorazowości, a model zagrożenia wprost nie chroni przed kimś, kto zna link flagi.
- F2 — Punkt odniesienia kryterium C7 dla linii `flaga części` (OBSERVATION, change.md C7): AUTO-SKIP (styl): nieścisłe sformułowanie punktu odniesienia w opisie kryterium; linię dopisał commit intencji `46e3e22` ze zgodą człowieka, a kod się nie zmienia.

## Pytania do człowieka

- rodzaj: inne · krok: dostępy · pytanie: Opis: Do `## Wdrożenie` w `CLAUDE.md` dopiszę jedną linię `- flaga części: /flaga-webhook-treningow`; pod tym adresem będzie jednorazowy link, który ustawia ciasteczko, a z ciasteczkiem albo z nagłówkiem `X-Obejscie` robot sprawdzi `GET /webhook` i `POST /webhook` na produkcji, a zwykły gość bez ciasteczka nie zobaczy webhooka; po sprawdzeniu dopiszę do roadmapy małą zmianę, która flagę usuwa; żadnych nowych kont, kluczy ani płatnych usług nie ma. Rekomendacja: Dopisać tę jedną linię i nic więcej w `## Wdrożenie`. Pytanie: Czy zgadzasz się na dopisanie linii `- flaga części: /flaga-webhook-treningow` do `## Wdrożenie`? Odpowiedź człowieka: „wybór: tak · Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia” · rekomendacja: Dopisać tę jedną linię i nic więcej w `## Wdrożenie`. · wybór: rekomendacja · rozstrzygnął: człowiek · granica: 14 pytaj mnie (dostępy i sekrety kawałka)
- rodzaj: inne · krok: plan · pytanie: Jaką nazwę i wartość ma ciasteczko flagi (open question research.md)? (technika) · rekomendacja: Nazwa `flaga-webhook-treningow`, stała wartość `wlaczona` w kodzie; flaga to nie uwierzytelnianie, więc wartość nie jest sekretem. · wybór: rekomendacja · rozstrzygnął: agent · granica: brak
- rodzaj: inne · krok: plan · pytanie: Skąd polecenia `webhook-opis` i `webhook-przyjecie` biorą ciasteczko (open question research.md)? (technika) · rekomendacja: Same wołają `GET /flaga-webhook-treningow` i czytają `Set-Cookie`, bez `NA_ZYWO_CIASTECZKO`; sprawdzają przy tym trasę linku. · wybór: rekomendacja · rozstrzygnął: agent · granica: brak
- rodzaj: inne · krok: plan · pytanie: Czy `/flaga-webhook-treningow` odpowiada 200 czy przekierowuje na `/webhook` (open question research.md)? (widoczne) · rekomendacja: Zawsze 200 z krótkim tekstem „flaga włączona” i `Set-Cookie`, bez przekierowania; Ania po kliknięciu linku widzi potwierdzenie i sama otwiera `/webhook`. · wybór: rekomendacja · rozstrzygnął: agent · granica: brak
