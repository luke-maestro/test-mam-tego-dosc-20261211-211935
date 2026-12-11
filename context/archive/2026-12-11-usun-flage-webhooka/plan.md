# Usunięcie flagi części z webhooka Implementation Plan

## Overview

Worker przestaje wymagać flagi przy `/webhook` i przestaje obsługiwać link `/flaga-webhook-treningow`; plik `src/flaga.js`, jego testy, tryb sprawdzenia na żywo `bez-flagi` i opis flagi w `CLAUDE.md` znikają. Odpowiedzi `webhook(request)` zostają bez zmian (problem i kryteria: `change.md`; stan kodu: `research.md`, „Kod Workera”).

**Co usuwa albo zastępuje.** Tymczasową flagę części: `src/flaga.js` (ciasteczko i nagłówek obejścia), warunek `czyFlaga` przy `/webhook` i trasę `/flaga-webhook-treningow` w `src/index.js`, testy opisujące zachowanie z flagą, tryb `bez-flagi` i pomocnik `ciasteczkoFlagi` w `narzedzia/na_zywo_webhook.js`, linię `webhook-bez-flagi` i zdanie o fladze części w `CLAUDE.md`.

## Części

- Worker (trasy) — `src/index.js`, `src/flaga.js` (usunięcie), `src/odpowiedz.js`
- Testy Workera — `test/webhook.test.js`
- Sprawdzenie na żywo — `narzedzia/na_zywo_webhook.js`
- Opis projektu — `CLAUDE.md` (linia 3 i `## Sprawdzenie na żywo`; `## Wdrożenie` bez zmian)

Zmienia układ: nie

## Current State Analysis

Stan kodu, testów, startera i `CLAUDE.md` opisuje `research.md` (sekcje „Kod Workera”, „Testy”, „Sprawdzenie na żywo i `CLAUDE.md`”). Dodatkowo sprawdzone w kodzie: `src/index.js:26-31` to jedyne miejsca użycia `flaga.js`; nic innego w `src/` nie importuje `czyFlaga` ani `linkFlagi`.

## Desired End State

`GET` i `POST /webhook` odpowiadają 200 każdemu, `/flaga-webhook-treningow` odpowiada tym samym 404 co `/nie-ma-tego` i bez `Set-Cookie`, `src/flaga.js` nie istnieje, `CLAUDE.md` i starter na żywo nie mają śladu flagi, a `node --test` przechodzi.

### Key Discoveries:

- Po usunięciu trasy linku stary adres trafia na końcowe `nie_ma()` (`src/index.js:32`), więc nic nie trzeba dopisywać.
- `webhook(request)` nie zależy od flagi ani od `OBEJSCIE` (`src/webhook.js`), więc C2 (lista bez zmian) spełnia się samo po wpuszczeniu żądania.
- `OBEJSCIE` zostaje w `narzedzia/lokalnie.js`, `na_zywo.js` i workflow (`change.md`, „Czego nie robimy”).

## Decyzje planu

| Decyzja | Wybór | Uzasadnienie |
|---|---|---|
| Komentarz `src/odpowiedz.js:6` („/webhook bez flagi”) | Poprawić na samo „nieistniejący adres”, plik w planie | Intencja mówi „w kodzie nie ma śladu flagi”, a komentarz po zmianie kłamie. |
| Wpis ryzyka `context/foundation/test-plan.md:15` | Nie ruszać | Żadne kryterium go nie wymaga, a C5 liczy zmianę tylko po plikach planu; wpis to dokument podstawowy, nie kod. |
| `{ OBEJSCIE: lokalny }` w `na_zywo_webhook.js:12` | Zostawić | Nieszkodliwe i zgodne z `na_zywo.js`; `change.md` każe nie ruszać sekretu obejścia. |
| Liczba nowych testów | Trzy przypadki w `test/webhook.test.js`: opis bez flagi (C1), POST z listą bez zmian (C2), link flagi 404 (C3) | Jeden test na krok scenariusza i kryterium, bez testów ponad opis; testy obejścia, obcego ciasteczka i linku znikają razem z kodem. |
| Rozdział faz | Faza 1 Worker i testy (C1–C3), faza 2 starter i `CLAUDE.md` (C4, C5) | Faza 1 daje działający punkt sprawdzalny testami, faza 2 to narzędzia i opis; pełny zestaw testów tylko w ostatniej fazie. |
| Polecenie `validate_change.py` w C5 | Jak w `change.md` (`~/.claude/skills/impl-review/scripts/validate_change.py`); gdy pliku tam nie ma, krok budowy używa ścieżki skilla `impl-review` z tego samego środowiska | Kryterium C5 jest zatwierdzone z tą ścieżką, a jej obecność zależy od środowiska. |

## What We're NOT Doing

- Uwierzytelniania ani innej ochrony `/webhook`; zapisu treningów; zmian `/` i `/zdrowie`.
- Zmian `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, workflow i sekretu obejścia.
- Zmian `## Wdrożenie` w `CLAUDE.md` (pole `flaga części` już zdjęte).
- Zmian `context/foundation/*` (w tym `test-plan.md`, `roadmap.md`).

## Implementation Approach

Najpierw kod Workera razem z testami (zachowanie z flagą ginie, a nowe testy od razu to pilnują), potem narzędzia i opis, które odwołują się do flagi. Wszystkie zmiany to usunięcia i uproszczenia, bez nowych zależności.

## Phase 1: Worker bez flagi i jego testy

**Criteria**: C1, C2, C3

### Overview

`/webhook` obsługiwany bez warunku, trasa linku flagi i plik `flaga.js` usunięte, testy przepisane na nowe zachowanie.

### Changes Required:

#### 1. Trasy Workera

**File**: `src/index.js`, `src/flaga.js`, `src/odpowiedz.js`

**Intent**: Usunąć import `czyFlaga`/`linkFlagi`, trasę `/flaga-webhook-treningow` i warunek `czyFlaga` przy `/webhook`; skasować `src/flaga.js`; poprawić komentarz przy `nie_ma()`, żeby nie wspominał flagi.

**Contract**: `fetch` zwraca `webhook(request)` dla `url.pathname === "/webhook"` bez patrzenia na ciasteczka, nagłówki i `env`; każdy inny nieobsłużony adres, także stary link flagi, kończy się `nie_ma()`. `/` i `/zdrowie` bez zmian.

#### 2. Testy webhooka

**File**: `test/webhook.test.js`

**Intent**: Zastąpić testy zachowania z flagą trzema przypadkami bez ciasteczka i bez `env`, w istniejącym wzorze `worker.fetch(new Request(...))`.

**Contract**: przypadki o nazwach zaczynających się od `webhook: `: „opis bez flagi” (GET 200, niepuste ciało), „POST bez flagi, lista bez zmian” (POST 200, `{"ok":true}`, `TRENINGI.length` jak przed), „link flagi 404” (`/flaga-webhook-treningow` ma status 404, ciało równe ciału `/nie-ma-tego`, brak nagłówka `set-cookie`). Stała `COOKIE` i testy obejścia, obcego ciasteczka i linku znikają.

### Success Criteria:

#### Automated Verification:

- Przypadki tej fazy przechodzą i wszystkie trzy się uruchomiły (w wyniku „webhook: opis bez flagi”, „webhook: POST bez flagi, lista bez zmian”, „webhook: link flagi 404”): `node --test --test-name-pattern='^webhook: '`
- Plik flagi nie istnieje, a kod Workera nie ma jej śladu: `test ! -e src/flaga.js && ! grep -rniE "flag|obejscie" src/`

#### Manual Verification:

- Brak.

---

## Phase 2: Starter na żywo i opis w CLAUDE.md

**Criteria**: C4, C5

### Overview

Sprawdzenie na żywo `webhook-opis` i `webhook-przyjecie` idą bez ciasteczka, tryb `bez-flagi` znika, a `CLAUDE.md` przestaje opisywać flagę.

### Changes Required:

#### 1. Starter sprawdzenia webhooka

**File**: `narzedzia/na_zywo_webhook.js`

**Intent**: Usunąć tryb `bez-flagi`, pomocnik `ciasteczkoFlagi` i wzmianki o fladze w komentarzu nagłówkowym oraz w tekstach powodów i dowodów; `opis` i `przyjecie` wysyłają żądania bez ciasteczka.

**Contract**: tryby `opis` (GET `/webhook` → 200 i niepuste ciało) i `przyjecie` (POST → 200 i `{"ok":true}`, strona `/` przed i po identyczna) zachowują swoją logikę oceny; plik wyniku `NA_ZYWO_WYNIK` ma ten sam format; `{ OBEJSCIE: lokalny }` w uruchomieniu instancji zostaje; komentarz nagłówkowy wymienia tryby `opis, przyjecie` i nie wspomina flagi ani `/flaga-webhook-treningow`.

#### 2. Opis projektu

**File**: `CLAUDE.md`

**Intent**: Usunąć z pierwszego akapitu zdanie, że webhook idzie za flagą części, i linię `webhook-bez-flagi` z `## Sprawdzenie na żywo`.

**Contract**: sekcja `## Sprawdzenie na żywo` ma linie `strona`, `webhook-opis` i `webhook-przyjecie` z niezmienionymi poleceniami; sekcja `## Wdrożenie` i `## Dostępy` bez zmian; w pliku nie ma frazy „za flagą części” ani linii `- flaga części:`.

### Success Criteria:

#### Automated Verification:

- Opis projektu i starter bez śladu flagi, linie sprawdzeń na żywo na miejscu: `! grep -nE "^- flaga części:|webhook-bez-flagi|za flagą części" CLAUDE.md narzedzia/na_zywo_webhook.js && grep -q "^- webhook-opis:" CLAUDE.md && grep -q "^- webhook-przyjecie:" CLAUDE.md`
- Starter nie wywołuje linku flagi: `! grep -n "flaga-webhook-treningow" narzedzia/na_zywo_webhook.js`
- Cały zestaw testów przechodzi i zmiana dotyka tylko plików z planu: `node --test && python3 ~/.claude/skills/impl-review/scripts/validate_change.py usun-flage-webhooka --rules 6`

#### Manual Verification:

- Brak.

---

## Plan Changes

> Append-only. One entry per departure from the plan, written in the same commit as the phase. See `references/progress-format.md`.

- **PC1 (Phase 2)**: Polecenie validate_change.py w kryterium 2.3 uruchomione ze ścieżki skilla impl-review środowiska zamiast ~/.claude/skills/impl-review/scripts/validate_change.py
  - **Why**: Pliku nie ma pod ~/.claude/skills; plan (Decyzje planu) dopuszcza ścieżkę skilla impl-review z tego samego środowiska
  - **Criteria**: C5
  - **Files**: `plan.md`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Worker bez flagi i jego testy

#### Automated

- [x] 1.1 Przypadki tej fazy przechodzą i wszystkie trzy się uruchomiły — 63f0cfe
- [x] 1.2 Plik flagi nie istnieje, a kod Workera nie ma jej śladu — 63f0cfe

### Phase 2: Starter na żywo i opis w CLAUDE.md

#### Automated

- [x] 2.1 Opis projektu i starter bez śladu flagi, linie sprawdzeń na żywo na miejscu — 07be817
- [x] 2.2 Starter nie wywołuje linku flagi — 07be817
- [x] 2.3 Cały zestaw testów przechodzi i zmiana dotyka tylko plików z planu — 07be817
