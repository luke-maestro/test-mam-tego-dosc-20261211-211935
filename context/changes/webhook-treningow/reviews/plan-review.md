<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Webhook treningów pod flagą części

- **Plan**: context/changes/webhook-treningow/plan.md
- **Mode**: Quick (bez sub-agenta weryfikacji kodu; kod jest mały i przeczytany w całości)
- **Date**: 2026-12-11
- **Verdict**: REVISE
- **Findings**: 0 critical, 3 warnings, 1 observation

## Grounding

Grounding: 6/6 ścieżek ✓ (`src/index.js`, `src/odpowiedz.js`, `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, `test/strona.test.js`, `.github/workflows/wgranie.yml`), symbole ✓ (`instancja`, `TRENINGI`, `html`, `OBEJSCIE`). Walidatory: reguła 10, 4, 9 i 6 — OK.

Najmniejsza zmiana (z `change.md`): dodać w Workerze trasy `/flaga-webhook-treningow` (200 + `Set-Cookie`) i `/webhook` (GET opis, POST `{"ok":true}` bez czytania ciała), wpuszczane tylko z ciasteczkiem flagi albo z `X-Obejscie` równym niepustemu `env.OBEJSCIE`, a bez flagi z tym samym 404 co każdy inny adres; do tego `test/webhook.test.js` i trzy linie sprawdzeń na żywo z istniejącymi poleceniami. Lean Execution: plan jest blisko tego minimum (osobne moduły flagi i webhooka uzasadnia „mała zmiana usuwa flagę”, wspólne `nie_ma()` wynika z C3); ponad minimum wychodzi tylko porównanie stałoczasowe (F1).

## Findings

### F1 — Porównanie stałoczasowe: nieokreślone API, które nie działa w Workerze bez `nodejs_compat` albo w testach Node, i wykracza poza minimum

- **Severity**: ⚠️ WARNING
- **Location**: Decyzje planu, wiersz „Porównanie sekretu `X-Obejscie`”; Phase 1, pkt 1 (`src/flaga.js`)
- **Detail**: Plan wymaga `timingSafeEqual` po równych długościach, ale nie mówi, skąd on pochodzi. `wrangler.toml` nie ma `compatibility_flags = ["nodejs_compat"]` (jest tylko `compatibility_date`), więc `import ... from "node:crypto"` (jak w `narzedzia/na_zywo.js:6`) przy wgraniu wersji kończy się błędem modułu, a `crypto.subtle.timingSafeEqual` istnieje w runtime Workera, ale nie w Node 22, na którym idą testy `node --test` (C5). Którykolwiek wybór implementatora psuje albo wgranie, albo testy. Poza tym `change.md` nie żąda porównania stałoczasowego (Model zagrożenia: chroni przed zwykłym gościem, nie przed kimś, kto zna sekret), a research.md pisze „choć flaga nie jest uwierzytelnianiem”: to element ponad minimum bez zdarzenia, w którym prostsza wersja zawiodła.
- **Fix ⭐ Recommended**: Zastąpić porównanie stałoczasowe zwykłym `===` na stringach, wykonywanym tylko gdy `env.OBEJSCIE` jest niepustym stringiem; usunąć z planu wiersz o `timingSafeEqual`.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): plan każe użyć `timingSafeEqual`, ale nie mówi skąd, a `node:crypto` nie działa w Workerze bez `nodejs_compat`, podczas gdy `crypto.subtle.timingSafeEqual` nie istnieje w Node 22, więc każdy wybór implementatora psuje wgranie wersji albo testy `node --test`. C5 i „Chroni przed” (zwykły gość) nie wymagają porównania stałoczasowego, więc wystarczy `===` tylko dla niepustego `env.OBEJSCIE`.

### F2 — Starter na żywo: plan nie mówi, że w żadnym trybie nie przekazuje nagłówka obejścia ani ciasteczka od autopilota

- **Severity**: ⚠️ WARNING
- **Location**: Phase 2, pkt 1 (`narzedzia/na_zywo_webhook.js`); Decyzje planu, wiersze o poleceniach
- **Detail**: Sekret `OBEJSCIE` wersji pod adresem `spr-…` to ten sam sekret, który autopilot wysyła jako `X-Obejscie` (`.github/workflows/wgranie.yml:25-28`, `CLAUDE.md`: „obejście ochrony: X-Obejscie obejscie”). Wzór `narzedzia/na_zywo.js:16-17` kopiuje do nagłówków `NA_ZYWO_OBEJSCIE_NAGLOWEK` i `NA_ZYWO_CIASTECZKO`. Plan każe „ten sam wzór co `na_zywo.js`” i mówi tylko, że tryby nie wysyłają losowego sekretu z `PORT`; o ścieżce bez `PORT` (wersja pod adresem) milczy. Implementator, który skopiuje linie 16-17, sprawi, że `webhook-bez-flagi` dostanie 200 (nagłówek równy sekretowi wpuszcza), więc krok 1 scenariusza nigdy nie przejdzie na wersji, a `webhook-opis` i `webhook-przyjecie` przejdą bez sprawdzenia trasy linku. `infrastructure.md` mówi o ochronie pierwszej publikacji „flaga w kodzie, bez Access”, więc nagłówek obejścia nie jest tu potrzebny do dojścia do adresu.
- **Fix ⭐ Recommended**: Dopisać w Intent startera: we wszystkich trzech trybach, z `PORT` i bez, starter nie wysyła `X-Obejscie`, `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE` ani `NA_ZYWO_CIASTECZKO`; jedyne ciasteczko pochodzi z odpowiedzi `/flaga-webhook-treningow`.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): plan nie mówi, że starter bez `PORT` nie wysyła `X-Obejscie` ani `NA_ZYWO_CIASTECZKO`, a skopiowanie wzoru z `na_zywo.js:16-17` sprawi, że `webhook-bez-flagi` dostanie 200 zamiast 404 i krok 1 scenariusza człowieka nie przejdzie na wersji pod adresem `spr-…`.

### F3 — Kryterium 1.1 filtruje przypadki po prefiksie, nie wymieniając ich

- **Severity**: ⚠️ WARNING
- **Location**: Phase 1, Success Criteria 1.1 i Changes Required pkt 4 (`test/webhook.test.js`)
- **Detail**: Kryterium faz przed ostatnią z filtrem `--test-name-pattern='webhook:'` jest poprawne tylko wtedy, gdy wymienia przypadki, które mają się uruchomić; tu jest tylko prefiks i „testy dla C1–C6”. Filtr bez dopasowań kończy się kodem 0 (jak przy `node --test --test-name-pattern`), więc faza przejdzie także wtedy, gdy któryś z przypadków C1–C6 nie powstanie albo nazwa nie będzie miała prefiksu.
- **Fix ⭐ Recommended**: Wymienić w Contract pkt 4 i w kryterium 1.1 nazwy przypadków (po jednym lub dwa na C1–C6, np. `webhook: opis po fladze`, `webhook: POST po fladze`, `webhook: bez flagi 404 jak nieistniejący adres`, `webhook: link ustawia ciasteczko`, `webhook: obce ciasteczko nie wpuszcza`, `webhook: nagłówek obejścia`, `webhook: brak OBEJSCIE nie wpuszcza`, `webhook: lista po POST`) i zapisać, że faza przechodzi, gdy wynik pokazuje każdy z nich jako uruchomiony.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): kryterium 1.1 z filtrem `--test-name-pattern='webhook:'` przechodzi z kodem 0 także wtedy, gdy żaden przypadek C1–C6 się nie uruchomi, więc nie sprawdza tego, co obiecuje. Poprawka wymienia nazwy przypadków w Contract pkt 4, bez zmiany kryteriów w `change.md`.

### F4 — Polecenie C8 używa ścieżki `~/.claude/skills/...`, której w tym środowisku nie ma

- **Severity**: 👁 OBSERVATION
- **Location**: Phase 2, kryterium 2.2 (kopia C8 z `change.md`)
- **Detail**: `HOME` to `/tmp`, a `/tmp/.claude` nie istnieje; walidator leży w `<factory>/skills/impl-review/scripts/validate_change.py` (reguła 6 tam przechodzi). Polecenie pochodzi z kryterium w `change.md`, którego plan nie zmienia.
- **Fix**: Bez zmiany planu; uruchamiający krok (autopilot) ma dać `HOME` ze ścieżką Factory albo człowiek poprawia kryterium C8.
- **Decision**: AUTO-SKIP (przypadek szczególny): to uwaga o środowisku uruchomienia, bo `HOME` to `/tmp`, a walidator leży w `<factory>/skills/impl-review/scripts/`; polecenie C8 pochodzi z `change.md`, którego plan nie zmienia, więc uwaga zostaje jedną linią w raporcie, bez poprawki planu.
