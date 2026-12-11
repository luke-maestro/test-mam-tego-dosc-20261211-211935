# Webhook treningów pod flagą części Implementation Plan

## Overview

Worker dostaje punkt `/webhook` (GET opis, POST potwierdzenie `{"ok":true}`) schowany za flagą części: ciasteczko z jednorazowego linku `/flaga-webhook-treningow` albo nagłówek `X-Obejscie` równy `env.OBEJSCIE`. Bez flagi `/webhook` odpowiada tym samym 404 co każdy nieistniejący adres. Logika flagi siedzi w jednym module, żeby mała zmiana usuwająca flagę wycięła tylko ten moduł i jedno wywołanie. Problem i kryteria: `change.md`; stan kodu: `research.md`.

**Co usuwa albo zastępuje.** Nic, bo żaden istniejący mechanizm nie obsługuje `/webhook` ani flagi części; zmienia się tylko router w `src/index.js` (404 przechodzi do wspólnej funkcji).

## Części

- Worker (router i trasy) — `src/index.js`, `src/odpowiedz.js`
- Flaga części (ciasteczko, obejście) — `src/flaga.js` (nowy)
- Webhook (opis, potwierdzenie) — `src/webhook.js` (nowy)
- Sprawdzenie na żywo — `narzedzia/na_zywo_webhook.js` (nowy), `CLAUDE.md` (`## Sprawdzenie na żywo`)
- Testy — `test/webhook.test.js` (nowy)

Zmienia układ: nie

## Current State Analysis

Wg `research.md`: router ma tylko `/zdrowie` i `/` (`src/index.js:16-24`), `fetch` nie czyta `env` (`:16`), 404 jest inline (`:24`), `test/webhook.test.js` nie istnieje, `CLAUDE.md` ma jedną linię sprawdzenia, a pole `flaga części` w `## Wdrożenie` już jest. `narzedzia/lokalnie.js:9-27` przekazuje do Workera `env`, metodę, nagłówki i ciało, więc POST i ciasteczko działają lokalnie bez zmian. Starter `narzedzia/na_zywo.js:10-15` zawsze dodaje `X-Obejscie` przy `PORT`, więc nie nadaje się do `webhook-bez-flagi`.

## Desired End State

- `GET`/`POST /webhook` bez flagi: 404 `nie ma takiej strony`, bajt w bajt jak nieistniejący adres.
- `GET /flaga-webhook-treningow` ustawia `Set-Cookie`; z tym ciasteczkiem `/webhook` wpuszcza. `X-Obejscie` równe niepustemu `env.OBEJSCIE` też wpuszcza.
- `GET /webhook` po fladze: 200, tekst z opisem; `POST /webhook` po fladze: 200 `{"ok":true}`, ciało nieczytane, `TRENINGI` bez zmian.
- `CLAUDE.md` ma trzy linie sprawdzeń na żywo z istniejącymi poleceniami; `## Wdrożenie` bez zmian.
- Weryfikacja: `node --test`.

### Key Discoveries:

- `OBEJSCIE` w Workerze to ten sam sekret co ochrona adresu (`.github/workflows/wgranie.yml:25-28`), więc `webhook-bez-flagi` na żywo nie może wysyłać żadnego nagłówka obejścia, bo ten wpuściłby do `/webhook`.
- `fetch(request)` dziś ignoruje `env`; test `test/strona.test.js:11-15` woła `fetch` bez `env`, więc `env` musi być opcjonalne.

## Decyzje planu

| Decyzja | Wybór | Uzasadnienie |
|---|---|---|
| Nazwa i wartość ciasteczka flagi | Nazwa `flaga-webhook-treningow`, stała wartość `wlaczona` w kodzie (`src/flaga.js`), `Path=/; HttpOnly; Secure; SameSite=Lax` | Wartość nie jest sekretem (flaga to nie uwierzytelnianie); dokładne porównanie wartości spełnia C4. Atrybuty to standard ciasteczka, bez dodatków; `Secure` działa też na `127.0.0.1` w Node, bo testy nie używają przeglądarki. |
| Odpowiedź linku `/flaga-webhook-treningow` | Zawsze 200, `text/plain`, krótki tekst „flaga włączona”, z `Set-Cookie`; bez przekierowania | Najprostsze, a polecenia sprawdzeń czytają `Set-Cookie` bez śledzenia przekierowania. |
| Skąd polecenia `webhook-opis` i `webhook-przyjecie` biorą ciasteczko | Same wołają `GET /flaga-webhook-treningow` pod `NA_ZYWO_ADRES` i czytają `Set-Cookie`; nie używają `NA_ZYWO_CIASTECZKO` ani nagłówka obejścia | Sprawdzają też trasę linku (scenariusz kroku 2) i nie zależą od tego, co autopilot poda w zmiennych. |
| Polecenie `webhook-bez-flagi` | Własny starter bez nagłówka obejścia i bez ciasteczka: `GET /webhook` i `POST /webhook` muszą dać 404, a `GET /` 200 | Stan końcowy scenariusza 1 to „/webhook 404, a / nadal 200”; wysłany `X-Obejscie` unieważniłby sprawdzenie. |
| Kształt plików poleceń | Jeden plik `narzedzia/na_zywo_webhook.js` z argumentem trybu (`bez-flagi`, `opis`, `przyjecie`), ten sam wzór co `na_zywo.js` (PORT → `instancja` z losowym `OBEJSCIE` w środowisku, wynik do `NA_ZYWO_WYNIK`) | Jedna kopia wzoru zamiast trzech; linie w `CLAUDE.md` różnią się tylko argumentem. Przy `PORT` instancja ma losowy sekret, ale tryby go nie wysyłają. |
| Porównanie sekretu `X-Obejscie` | Zwykłe `===` na stringach, tylko gdy `env.OBEJSCIE` jest niepustym stringiem | Pusty albo nieustawiony sekret nie wpuszcza nikogo (Ograniczenia w `change.md`). Porównanie stałoczasowe odpada: `node:crypto` nie działa w Workerze bez `nodejs_compat` (`wrangler.toml` go nie ma), a `crypto.subtle.timingSafeEqual` nie istnieje w Node 22 testów; model zagrożenia go nie wymaga (plan-review F1). |
| Metody inne niż GET/POST na `/webhook` po fladze | 404 jak nieistniejący adres | `change.md` ich nie opisuje; najmniej do utrzymania, bez nowego kodu 405. |
| Wspólne 404 | `nie_ma()` w `src/odpowiedz.js` zwraca `new Response("nie ma takiej strony", { status: 404 })`; używają jej router i `/webhook` bez flagi | C3 wymaga identycznego ciała; jedna funkcja gwarantuje to z konstrukcji. |
| Test listy po POST (C6) | W `test/webhook.test.js` porównanie `TRENINGI.length` i `/zdrowie` przed i po `POST`, bez osobnego testu `/` | `change.md` (niezależny przegląd) usunął osobny test listy; to jest jeden test dla C6. |

## What We're NOT Doing

- Zapisu treningów, czytania ciała `POST`, walidacji pól (400/405).
- Uwierzytelniania zegarka, podpisów, logowania.
- Usunięcia flagi (osobna mała zmiana po „przeszło” na produkcji).
- Zmian w `/`, `/zdrowie`, `narzedzia/na_zywo.js`, `narzedzia/lokalnie.js`, workflow i `## Wdrożenie` w `CLAUDE.md`.
- Nowych zależności.

## Implementation Approach

Faza 1 dodaje flagę, webhook i router razem z testami (C1–C6), bo kod i testy tego samego zachowania idą razem. Faza 2 dodaje starter sprawdzeń na żywo i linie w `CLAUDE.md` (C7) i uruchamia pełny zestaw (C8).

## Critical Implementation Details

Kolejność w routerze: `/zdrowie` i `/` jak dotąd; `/flaga-webhook-treningow` i `/webhook` obsługuje moduł flagi; reszta idzie do `nie_ma()`. Dla `/webhook` bez flagi router zwraca dokładnie `nie_ma()`, więc nie ma ścieżki, która ujawniłaby różnicę. `fetch(request, env = {})`: `env` może być `undefined` w starych testach i w `lokalnie.js` bez `OBEJSCIE`.

## Phase 1: Flaga części i punkt webhooka

**Criteria**: C1, C2, C3, C4, C5, C6

### Overview

Trasy `/webhook` i `/flaga-webhook-treningow` z flagą części oraz testy `test/webhook.test.js`.

### Changes Required:

#### 1. Flaga części

**File**: `src/flaga.js`

**Intent**: Jedno miejsce, które wie, czy zapytanie przeszło przez flagę: ciasteczko `flaga-webhook-treningow=wlaczona` albo nagłówek `X-Obejscie` równy niepustemu `env.OBEJSCIE`; plus odpowiedź linku ustawiającego ciasteczko. Usunięcie flagi ma polegać na skasowaniu tego pliku i jednego wywołania w routerze.

**Contract**: eksporty `czyFlaga(request, env)` (boolean; ciasteczko parsowane z nagłówka `cookie` po nazwie, wartość porównywana dokładnie; obejście zwykłym `===`, tylko dla niepustego sekretu, bez `node:crypto`) i `linkFlagi()` (Response 200 `text/plain` z `Set-Cookie`).

#### 2. Webhook

**File**: `src/webhook.js`

**Intent**: Obsługa `/webhook` po przejściu flagi: GET zwraca opis punktu (co przyjmuje: trening z datą, rodzajem i minutami; jak potwierdza: `{"ok":true}`; że niczego nie zapisuje), POST zwraca `{"ok":true}` bez czytania ciała.

**Contract**: eksport `webhook(request)` → Response; GET 200 `text/plain; charset=utf-8` z niepustym opisem; POST 200 `application/json` z ciałem `{"ok":true}`; inna metoda → `nie_ma()`.

#### 3. Pomocnik 404 i router

**File**: `src/odpowiedz.js`, `src/index.js`

**Intent**: Dodać `nie_ma()` w `odpowiedz.js` i użyć jej w routerze zamiast inline 404; `fetch` przyjmuje `env`, kieruje `/flaga-webhook-treningow` do `linkFlagi()`, a `/webhook` do `webhook()` tylko gdy `czyFlaga`, inaczej `nie_ma()`.

**Contract**: `fetch(request, env = {})`; `TRENINGI`, `strona`, `/zdrowie` i `/` bez zmian.

#### 4. Testy

**File**: `test/webhook.test.js`

**Intent**: Testy kryteriów C1–C6 przez `worker.fetch(new Request(...), env)`: opis po fladze (200, niepusty), POST po fladze (200, `{"ok":true}`), 404 bez flagi dla GET i POST z ciałem równym ciału nieistniejącego adresu, link ustawia `Set-Cookie` a to ciasteczko wpuszcza, a ciasteczko o innej wartości nie, nagłówek równy `env.OBEJSCIE` wpuszcza, a inny, pusty, brakujący albo brak `env.OBEJSCIE` nie, długość `TRENINGI` i `/zdrowie` po POST.

**Contract**: nazwy testów zawierają prefiks `webhook:`, żeby filtr `--test-name-pattern='webhook:'` je wybierał. Przypadki, które mają powstać i które muszą się pokazać w wyniku jako uruchomione (faza nie przechodzi, gdy któregoś brak): `webhook: opis po fladze` (C1), `webhook: POST po fladze` (C2), `webhook: bez flagi 404 jak nieistniejący adres` (C3), `webhook: link ustawia ciasteczko` i `webhook: obce ciasteczko nie wpuszcza` (C4), `webhook: nagłówek obejścia` i `webhook: brak OBEJSCIE nie wpuszcza` (C5), `webhook: lista po POST` (C6).

### Success Criteria:

#### Automated Verification:

- Przypadki fazy przechodzą (w wyniku muszą się uruchomić testy `webhook:` dla C1–C6): `node --test --test-name-pattern='webhook:' test/webhook.test.js`

#### Manual Verification:

- Brak.

---

## Phase 2: Sprawdzenie na żywo i pełny zestaw

**Criteria**: C7, C8

### Overview

Polecenia sprawdzeń na żywo dla trzech kroków scenariusza i linie w `CLAUDE.md`.

### Changes Required:

#### 1. Starter sprawdzeń webhooka

**File**: `narzedzia/na_zywo_webhook.js`

**Intent**: Starter wg wzoru `narzedzia/na_zywo.js`: z `PORT` uruchamia `instancja` z losowym `OBEJSCIE` w środowisku (bez wysyłania go), bez `PORT` sprawdza `NA_ZYWO_ADRES`; tryb z `process.argv[2]`: `bez-flagi` (GET i POST `/webhook` bez ciasteczka i bez nagłówków obejścia → 404, `GET /` → 200), `opis` (GET `/flaga-webhook-treningow`, odczyt `Set-Cookie`, GET `/webhook` z ciasteczkiem → 200 i niepusty tekst), `przyjecie` (to samo ciasteczko, POST `/webhook` z przykładowym treningiem → 200 `{"ok":true}`, `GET /` po nim zawiera te same wpisy co przed). We wszystkich trzech trybach, z `PORT` i bez, starter nie wysyła `X-Obejscie` ani `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE`, ani `NA_ZYWO_CIASTECZKO` (nie kopiuje linii 16-17 z `na_zywo.js`): sekret wersji to ten sam, który wysyła autopilot, więc nagłówek wpuściłby `bez-flagi`, a `opis` i `przyjecie` przeszłyby bez sprawdzenia trasy linku; jedyne ciasteczko pochodzi z odpowiedzi `/flaga-webhook-treningow` (do nagłówka `cookie` idzie samo `nazwa=wartość`, bez atrybutów). Wynik do `NA_ZYWO_WYNIK` w formacie `na_zywo.js`.

**Contract**: wywołanie `node narzedzia/na_zywo_webhook.js <tryb>`; nieznany tryb kończy się wynikiem „nie przeszło”; plik wyniku ma pola jak w `na_zywo.js`.

#### 2. Linie sprawdzeń

**File**: `CLAUDE.md`

**Intent**: Dopisać w `## Sprawdzenie na żywo` trzy linie: `webhook-bez-flagi`, `webhook-opis`, `webhook-przyjecie` z poleceniem `node narzedzia/na_zywo_webhook.js <tryb>`. Żadnej innej zmiany, w szczególności `## Wdrożenie` zostaje bez zmian.

**Contract**: sekcja `## Sprawdzenie na żywo`, format linii jak istniejąca `- strona: \`...\``.

### Success Criteria:

#### Automated Verification:

- Starter przechodzi trzy tryby na lokalnej instancji: `PORT=18787 NA_ZYWO_ADRES=http://127.0.0.1:18787 NA_ZYWO_WYNIK=/tmp/wynik-webhook.json node narzedzia/na_zywo_webhook.js bez-flagi` (kolejno `opis` i `przyjecie`), a plik wyniku ma `"wynik":"przeszło"`
- Pełny zestaw i zakres plików zmiany: `node --test && python3 ~/.claude/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

#### Manual Verification:

- Brak.

---

## Plan Changes

> Append-only. One entry per departure from the plan, written in the same commit as the phase. See `references/progress-format.md`.

- **PC1 (Phase 2)**: Polecenie kryterium 2.2 używa validate_change.py ze ścieżki skilla kroku zamiast ~/.claude/skills/impl-review/...
  - **Why**: Ścieżka ~/.claude/skills/impl-review/scripts/validate_change.py nie istnieje w tym środowisku; skrypt jest w katalogu skilli kroku
  - **Criteria**: C8
  - **Files**: `narzedzia/na_zywo_webhook.js`, `CLAUDE.md`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Flaga części i punkt webhooka

#### Automated

- [x] 1.1 Przypadki fazy przechodzą (w wyniku muszą się uruchomić testy `webhook:` dla C1–C6): `node --test --test-name-pattern='webhook:' test/webhook.test.js` — 1d914ae

### Phase 2: Sprawdzenie na żywo i pełny zestaw

#### Automated

- [x] 2.1 Starter przechodzi trzy tryby na lokalnej instancji, plik wyniku ma `"wynik":"przeszło"` — b86444e
- [x] 2.2 Pełny zestaw i zakres plików zmiany: `node --test && python3 ~/.claude/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6` — b86444e
