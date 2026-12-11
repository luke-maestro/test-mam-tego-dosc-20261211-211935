<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Usunięcie flagi części z webhooka

- **Plan**: context/changes/usun-flage-webhooka/plan.md
- **Mode**: Deep (weryfikacja twierdzeń planu wykonana wprost w głównej sesji, bez pod-agenta: wszystkie dotknięte pliki mają po kilkadziesiąt linii)
- **Date**: 2026-12-11
- **Verdict**: SOUND
- **Findings**: 0 critical, 0 warnings, 1 observation

## Grounding

Grounding: 8/8 ścieżek ✓ (`src/index.js`, `src/flaga.js`, `src/odpowiedz.js`, `src/webhook.js`, `test/webhook.test.js`, `narzedzia/na_zywo_webhook.js`, `narzedzia/lokalnie.js`, `CLAUDE.md`), symbole `czyFlaga`, `linkFlagi`, `ciasteczkoFlagi`, `nie_ma` ✓. Skrypty reguł: `--rules 10` (brak `limitations.md`, nic do odpowiedzi), `--rules 4`, `--rules 9` i `--rules 6` przechodzą. Przegląd całego repo (poza `context/archive`, `.autopilot-local`) na „flag”: ślady flagi są tylko w plikach planu oraz w `context/foundation/{roadmap,infrastructure,test-plan}.md`, które plan świadomie zostawia.

Najmniejsza zmiana (Krok 1): usunąć `src/flaga.js`, import, trasę linku i warunek `czyFlaga` w `src/index.js`; przepisać testy webhooka na trzy przypadki bez flagi; usunąć tryb `bez-flagi` i `ciasteczkoFlagi` ze startera oraz linię i zdanie o fladze w `CLAUDE.md`. Plan jest dokładnie tym zakresem (komentarz w `odpowiedz.js` jest potrzebny do kryterium „w kodzie nie ma śladu flagi” i do polecenia fazy 1). Lean Execution: bez uwag.

Skany Kroku 1: sprzeczności — brak; granice piramidy (instalacja, pieniądze, dane, terminal, nieodwracalne, tymczasowe) — żadna faza ich nie przekracza; `Gdzie zmiana nie działa:` — brak takiej części; luki obietnic — C1–C5 mają fazy; Progress↔Phase — spójne (1.1–1.2, 2.1–2.3); kryteria C1–C5 pokryte (`--rules 4`).

## Findings

### F1 — Polecenie C5 w fazie 2 wskazuje ścieżkę, której w tym środowisku nie ma

- **Severity**: 👁 OBSERVATION
- **Location**: Phase 2 — Success Criteria, pozycja 2.3; `Decyzje planu`, ostatni wiersz
- **Detail**: Kryterium 2.3 używa `~/.claude/skills/impl-review/scripts/validate_change.py`, a przy `HOME=/tmp` plik `/tmp/.claude/skills/impl-review/scripts/validate_change.py` nie istnieje. Plan sam to przewiduje w `Decyzje planu` (fallback na ścieżkę skilla `impl-review`), ale sama linia kryterium o tym nie mówi, więc wykonawca fazy 2 może wziąć ją dosłownie.
- **Fix**: Dopisać w bloku fazy 2 krótką notkę przy 2.3, że przy braku pliku pod `~` używa się `validate_change.py` ze skilla `impl-review` tego środowiska (treść kryterium w `change.md` bez zmian).
  - Intent: within
- **Decision**: AUTO-SKIP (styl): Plan już opisuje użycie ścieżki skilla `impl-review` w `Decyzje planu`, więc brakująca notka przy 2.3 to kwestia opisu, a nie błąd, który łamie kryterium akceptacji.
