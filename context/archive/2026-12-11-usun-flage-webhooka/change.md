---
change_id: usun-flage-webhooka
title: Usunięcie flagi części z webhooka
status: archived
created: 2026-12-11
updated: 2026-12-11
archived_at: 2026-12-11T21:46:04Z
---

## Notes

**Problem.** Punkt `/webhook` jest od poprzedniego kawałka za flagą części: bez ciasteczka albo nagłówka obejścia odpowiada 404, więc aplikacja zegarka Ani nie może z niego korzystać. Flaga miała być tymczasowa i po sprawdzeniu punktu na produkcji ma zniknąć razem z linkiem `/flaga-webhook-treningow`.

| Problem | Przyczyna | Dowód | Czym załatwiona |
|---|---|---|---|
| Zegarek nie może wysłać treningu na `/webhook` bez ciasteczka flagi | Warunek `czyFlaga` przed obsługą `/webhook` | `src/index.js:29` | krok 1 · krok 2 · C1 · C2 |
| Kod flagi i link zostają w aplikacji po sprawdzeniu | Flaga ma osobny plik i trasę, które nikt jeszcze nie usunął | `src/index.js:26-28` | C3 |
| Sprawdzenie na żywo `webhook-bez-flagi` i opis flagi w `CLAUDE.md` nie mają już sensu | Sprawdzenie oczekuje 404 na `/webhook`, a `CLAUDE.md` mówi, że punkt idzie za flagą | `CLAUDE.md:3` | C4 |

**Oczekiwany efekt.**
- `GET /webhook` i `POST /webhook` działają pod adresem produkcji dla każdego, bez ciasteczka i bez nagłówka.
- Link `/flaga-webhook-treningow` nie istnieje (404), a w kodzie nie ma śladu flagi.
- Strona `/` i `/zdrowie` działają jak dotąd, a po przyjęciu treningu lista się nie zmienia.

**Scenariusz człowieka.**
1. Ktoś (Ania w przeglądarce albo zegarek) otwiera `/webhook` bez żadnego ciasteczka i widzi opis punktu z kodem 200.
   - Sprawdzenie: webhook-opis · stan końcowy: „GET /webhook bez flagi odpowiada 200 z opisem punktu” · sprzątanie: nic nie tworzy
2. Aplikacja zegarka wysyła `POST /webhook` z treningiem, bez ciasteczka, i dostaje potwierdzenie 200; trening nigdzie się nie zapisuje, a lista na `/` zostaje taka, jaka była.
   - Sprawdzenie: webhook-przyjecie · stan końcowy: „POST /webhook bez flagi odpowiada 200 z potwierdzeniem, a lista na / jest bez zmian” · sprzątanie: nic nie tworzy

**Kogo dotyczy.** Ania, właścicielka dziennika, i aplikacja jej zegarka, która wysyła treningi. Punkt nie ma ekranów: rozmawia z nim program zegarka, a opis widać w przeglądarce jako zwykły tekst.

**Ograniczenia.**
- Zmiana tylko usuwa flagę: odpowiedzi `/webhook` (opis, potwierdzenie `{"ok":true}`) zostają takie, jak zbudował je poprzedni kawałek.
- Bez trwałego zapisu i bez zmiany listy treningów.
- Pole `flaga części` jest już zdjęte z `## Wdrożenie` poleceniem programu; krok agenta go nie przywraca i nie zmienia innych pól tej sekcji.
- Bez nowych zależności; testy `node --test` w `test/`.
- Nic nie jest wdrażane przed scaleniem; sprawdzenia na żywo idą pod adres wersji bez włączenia, nigdy produkcji.

**Czego nie robimy.**
- Uwierzytelniania zegarka ani innej ochrony `/webhook`: punkt jest otwarty, bo nic nie zapisuje.
- Zapisu treningów z zegarka i zmian na stronie `/` i w `/zdrowie`.
- Zmiany `lokalnie.js` i sekretu obejścia ochrony w `## Dostępy`: zostają dla sprawdzeń strony.

**Decyzje z góry.**
- Po usunięciu flagi `/flaga-webhook-treningow` odpowiada 404 jak każdy nieistniejący adres. Czego nie będzie: stara zakładka z linkiem flagi nie ustawi już ciasteczka i niczego nie pokaże. Źródło: agent — pozycja S-03 roadmapy, dopisana po „przeszło” S-02 według reguły usuwania flagi części.
- Sprawdzenie na żywo `webhook-bez-flagi` znika, a `webhook-opis` i `webhook-przyjecie` idą bez flagi. Źródło: agent — kawałek S-03 (technika)

**Kryteria akceptacji.**

- **C1.** `GET /webhook` bez ciasteczka i bez nagłówka obejścia odpowiada 200 i niepustym opisem punktu.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
  - Zakres testów: bez ekranów
- **C2.** `POST /webhook` bez ciasteczka odpowiada 200 i JSON-em `{"ok":true}`, a lista `TRENINGI` ma po nim tyle samo wpisów co przed nim.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js`
- **C3.** `/flaga-webhook-treningow` odpowiada 404 z tym samym ciałem co każdy nieistniejący adres i bez nagłówka `Set-Cookie`, a w `src/` nie ma pliku `flaga.js`.
  - Sprawdzenie: polecenie `node --test test/webhook.test.js && test ! -e src/flaga.js`
- **C4.** `CLAUDE.md` ma w `## Sprawdzenie na żywo` linie `webhook-opis` i `webhook-przyjecie` z poleceniami, które istnieją w repo, i nie ma linii `webhook-bez-flagi`; starter `narzedzia/na_zywo_webhook.js` nie wywołuje `/flaga-webhook-treningow`; `CLAUDE.md` nie ma linii `- flaga części:` ani zdania o tym, że webhook idzie za flagą części.
  - Sprawdzenie: polecenie `! grep -nE "^- flaga części:|webhook-bez-flagi|za flagą części" CLAUDE.md narzedzia/na_zywo_webhook.js && grep -q "^- webhook-opis:" CLAUDE.md && grep -q "^- webhook-przyjecie:" CLAUDE.md`
- **C5.** Cały zestaw testów przechodzi i zmiana dotyka tylko plików z planu.
  - Sprawdzenie: polecenie `node --test && python3 ~/.claude/skills/impl-review/scripts/validate_change.py usun-flage-webhooka --rules 6`

**Ryzyko.** Wysokie. Zmiana otwiera publiczny punkt HTTP `/webhook` dla każdego i zmienia, kto co widzi (zdejmuje flagę części).

**Zgodność z piramidą.**
- Po co: pozycja S-03 roadmapy (US-03, FR-002): po sprawdzeniu punktu na produkcji aplikacja zegarka Ani wysyła treningi na `/webhook` bez linku z ciasteczkiem, a w aplikacji nie zostaje tymczasowy kod flagi.
- Zakłady: projekt nie ma `strategia.md` ani `product-principles.md`, więc strategię zastępuje PRD: wzmacnia US-03 i FR-002, nie dotyka FR-001, a wykluczenie „bez trwałego zapisu” zostaje zachowane.
- Granice:
  - Instalacja: nic.
  - Pieniądze: nic.
  - Dane: nic poza serwer; webhook niczego nie zapisuje ani nie wysyła dalej.
  - Terminal człowieka: nic.
  - Nieodwracalne przed akceptacją: nic; zmiana nic nie wdraża przed scaleniem, a po włączeniu cofa ją kolejna wersja.
  - Tymczasowe na stałe: nic; zmiana usuwa tymczasową flagę.
  - Odrzucone prostsze warianty: (a) zostawić flagę na stałe — roadmapa i `CLAUDE.md` mówią, że flaga jest tymczasowa; (b) usunąć tylko pole `flaga części` z `CLAUDE.md`, a kod zostawić — kod flagi dalej ukrywałby `/webhook` przed zegarkiem.
- Najbliżej konfliktu: wykluczenie „bez trwałego zapisu”, bo `/webhook` przyjmuje dane treningu od każdego; przechodzi, bo nic z nich nie jest czytane ani zapisywane.
- Niezależny przegląd: 1 konflikt; poprawione: usunięto trzecie sprawdzenie na żywo `webhook-otwarty`, powtórzenie `/zdrowie` w C2 i grep po nazwach w C3 jako elementy ponad minimum; do decyzji: ocena ryzyka różni się od pola Risk roadmapy (wpis w `## Wymaga Twojej decyzji`).

## Decyzje triage

### context/changes/usun-flage-webhooka/reviews/plan-review.md

- F1 — Polecenie C5 w fazie 2 wskazuje ścieżkę, której w tym środowisku nie ma (OBSERVATION, Phase 2 — Success Criteria 2.3): AUTO-SKIP (styl): Plan już opisuje użycie ścieżki skilla `impl-review` w `Decyzje planu`, więc brakująca notka przy 2.3 to kwestia opisu, a nie błąd, który łamie kryterium akceptacji.

### context/changes/usun-flage-webhooka/reviews/impl-review.md

- F1 — Opisy w dokumentach podstawowych nadal mówią o fladze (OBSERVATION, context/foundation/infrastructure.md:6, context/foundation/test-plan.md:15): AUTO-SKIP (styl): Opisy flagi w `context/foundation/infrastructure.md:6` i `test-plan.md:15` to nieaktualny opis w dokumentach podstawowych, a nie błąd kodu, więc nie psują żadnego kryterium akceptacji. Plan i C5 świadomie zostawiają `context/foundation/*` poza zakresem, a poprawka wyszłaby poza pliki z planu.
- F2 — Nieużywany parametr `env` w `fetch` (OBSERVATION, src/index.js:20): AUTO-SKIP (styl): Nieużywany parametr `env = {}` w `fetch` to kwestia kosmetyczna, bo podpis zgadza się z interfejsem Workera i nic się nie psuje. Parametr istniał przed zmianą, a jego usunięcie nie zmienia zachowania ani kryteriów C1–C5.

## Wymaga Twojej decyzji

- **Roadmapa nazywa tę zmianę małą i nieupubliczniającą, a blok ocenia ją jako ryzyko Wysokie**
  - Opis: po zmianie każdy, kto zna adres, może wysłać do webhooka trening i dostanie potwierdzenie; nic się nie zapisuje, więc Ania nie zauważy skutków, ale punkt przestaje być ukryty.
  - Rekomendacja: ryzyko Wysokie — zmiana zdejmuje ukrycie punktu, czyli zmienia, kto co widzi, a to warunek wysokiego ryzyka z zasad Factory.
  - Pytanie: czy zostawić ocenę Wysokie?
  - Odpowiedź do zatwierdzenia: „tak” przyjmuje rekomendację

## Pytania do człowieka

- rodzaj: zakres · krok: plan · pytanie: czy plan zmienia też komentarz `src/odpowiedz.js:6` i wpis ryzyka w `context/foundation/test-plan.md:15`? (technika) · rekomendacja: poprawić komentarz (to ślad flagi w kodzie), `test-plan.md` zostawić (żadne kryterium go nie wymaga) · wybór: rekomendacja · rozstrzygnął: agent
- rodzaj: zakres · krok: plan · pytanie: czy zachować `{ OBEJSCIE: lokalny }` w `narzedzia/na_zywo_webhook.js`? (technika) · rekomendacja: zostawić (nieszkodliwe, zgodne z `na_zywo.js`, sekret obejścia poza zakresem) · wybór: rekomendacja · rozstrzygnął: agent
