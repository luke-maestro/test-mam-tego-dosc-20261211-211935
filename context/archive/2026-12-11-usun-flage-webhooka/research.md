# Research: usunięcie flagi części z webhooka

## Detailed Findings

### Kod Workera (C1, C2, C3)

- `/webhook` jest dziś za warunkiem `czyFlaga(request, env)`; bez niego spada do `nie_ma()` (404): `src/index.js:29-31`, `src/index.js:32`.
- Trasa linku flagi `/flaga-webhook-treningow` → `linkFlagi()`: `src/index.js:26-28`. Import obu funkcji: `src/index.js:3`.
- `src/flaga.js` zawiera całą flagę (ciasteczko `flaga-webhook-treningow=wlaczona`, nagłówek `x-obejscie` porównywany z `env.OBEJSCIE`, `linkFlagi` z `Set-Cookie`). Nagłówek komentarza mówi, że usunięcie = skasować plik i jedno wywołanie w `index.js` (`src/flaga.js:1-2`).
- `webhook(request)` w `src/webhook.js` jest już gotowy i nie zależy od flagi (nie ma w nim żadnego odwołania do flagi ani `OBEJSCIE`). Odpowiedzi opisu i `{"ok":true}` zostają bez zmian.
- Po usunięciu trasy linku `/flaga-webhook-treningow` trafi na końcowe `nie_ma()`, czyli to samo 404 i ciało co każdy nieistniejący adres, bez `Set-Cookie` (C3). Nic w `index.js` nie trzeba dodawać.
- `src/odpowiedz.js:6` ma komentarz „nieistniejący adres i /webhook bez flagi muszą wyglądać tak samo”. Po zmianie jest nieaktualny (ślad flagi w `src/`; „w kodzie nie ma śladu flagi”).
- `TRENINGI` (`src/index.js:6-9`) nie jest zapisywany przez `webhook`, więc C2 (ta sama długość listy) już dziś spełnia się po stronie logiki; brakuje tylko wpuszczenia bez flagi.

### Testy (`test/webhook.test.js`)

- Istnieje, ale opisuje stan z flagą: `COOKIE` (`:6`), „opis po fladze” (`:12`), „POST po fladze” (`:18`), „bez flagi 404 jak nieistniejący adres” (`:27`), „link ustawia ciasteczko” (`:39`), „obce ciasteczko nie wpuszcza” (`:48`), „nagłówek obejścia” (`:56`), „brak OBEJSCIE nie wpuszcza” (`:66`), „lista po POST” z ciasteczkiem (`:77`).
- Po zmianie te testy padną (404 testy, test linku 200) i trzeba je przepisać: usunąć `COOKIE`, testy obejścia i obcego ciasteczka; GET i POST bez ciasteczka mają dawać 200 (opis niepusty, `{"ok":true}`); lista `TRENINGI` bez zmian po POST; `/flaga-webhook-treningow` ma dawać 404 z ciałem równym ciału `/nie-ma-tego` i bez `set-cookie`.
- Brakuje: testu 404 linku flagi (C3) i testu GET/POST bez ciasteczka (C1, C2) w nowej postaci. `test -e src/flaga.js` z C3 wymaga skasowania pliku.
- `test/strona.test.js` nie dotyka flagi (grep nie znalazł); `/` i `/zdrowie` nie zmieniają się.

### Sprawdzenie na żywo i `CLAUDE.md` (C4)

- `narzedzia/na_zywo_webhook.js`: tryb `bez-flagi` (`:25-33`), pomocnik `ciasteczkoFlagi()` wołający `/flaga-webhook-treningow` (`:17-22`), tryby `opis` (`:34`) i `przyjecie` (`:43`) biorą ciasteczko z linku. Komentarz nagłówkowy (`:1-4`) wymienia `bez-flagi` i flagę. Do zrobienia: usunąć `bez-flagi`, `ciasteczkoFlagi` i komentarz o fladze, a `opis` i `przyjecie` wysyłać bez ciasteczka. Wynik pisany do `NA_ZYWO_WYNIK` zostaje (`:73-76`). Dowody „z flagą” w `:38`, `:49` trzeba przepisać, bo grep z C4 szuka tylko `webhook-bez-flagi` i `za flagą części`, ale „bez flagi” w tekstach powodów lepiej też usunąć.
- `CLAUDE.md:3` zawiera zdanie „…więc idzie za flagą części (pole „flaga części”) do małej zmiany, która ją usuwa.” — C4 każe je usunąć (grep `za flagą części`).
- `CLAUDE.md:33` ma `- webhook-bez-flagi: …` do usunięcia; linie `webhook-opis` i `webhook-przyjecie` już istnieją (C4 `grep -q` na nie się spełni po zachowaniu). 
- Linii `- flaga części:` w `## Wdrożenie` już nie ma (zdjęta commitem `70799e4`); nic do zrobienia, a sekcji `## Wdrożenie` nie wolno zmieniać.
- Pozostałe wystąpienia „flag” w dokumentach: `context/foundation/infrastructure.md:6` (ochrona pierwszej publikacji flagą), `context/foundation/test-plan.md:15` (ryzyko „treść za flagą widoczna bez ciasteczka”), `context/foundation/roadmap.md` (S-02, S-03). Nie są objęte kryteriami; plan zdecyduje, czy je dotykać (C5: zmiana tylko plików z planu).

### Sekret obejścia (poza zakresem)

- `OBEJSCIE` jest użyte też poza flagą: `narzedzia/lokalnie.js:30`, `narzedzia/na_zywo.js:12,16`, `.github/workflows/wgranie.yml:25-28`, `start.yml:22-25`. Zgodnie z „Czego nie robimy” zostają bez zmian; po usunięciu `flaga.js` nic w Workerze już nie czyta `env.OBEJSCIE`, więc zmienna staje się nieszkodliwa i nieużywana w kodzie Workera. `na_zywo_webhook.js` nadal przekazuje `{ OBEJSCIE: lokalny }` do `instancja` (`:12`); to można zostawić (spójne z `na_zywo.js`).

### Lekcje i wcześniejsze zmiany

- `context/foundation/lessons.md` nie istnieje w repo, więc nie ma lekcji do przeczytania. W `context/changes/` jest tylko ta zmiana, `context/archive/` nie istnieje. Historia poprzedniego kawałka (`webhook-treningow`) jest tylko w `context/przebiegi/webhook-treningow.md`.
- Sprawdzenie wykonalności: wszystkie sprawdzenia C1–C5 to polecenia lokalne (`node --test`, `test`, `grep`); `validate_change.py` z C5 leży poza repo (`~/.claude/skills/impl-review/scripts/`) i nie sprawdzałem jego obecności. Sprawdzenia na żywo (webhook-opis, webhook-przyjecie) wymagają adresu wersji i nie były uruchamiane w tym kroku.

## Code References

- `src/index.js:3` — import `czyFlaga`, `linkFlagi` do usunięcia
- `src/index.js:26-31` — trasa linku flagi i warunek `czyFlaga` przy `/webhook`
- `src/flaga.js:1-32` — cały plik do skasowania
- `src/webhook.js` — obsługa `/webhook`, niezależna od flagi, bez zmian
- `src/odpowiedz.js:6` — komentarz o „/webhook bez flagi” do poprawienia
- `test/webhook.test.js:6-87` — testy opisujące zachowanie z flagą, do przepisania
- `narzedzia/na_zywo_webhook.js:1-4,17-33,35,44` — tryb `bez-flagi`, `ciasteczkoFlagi`, komentarz
- `CLAUDE.md:3` — zdanie o fladze części
- `CLAUDE.md:33` — linia `webhook-bez-flagi`

## Architecture Insights

- Flaga jest odizolowana zgodnie z projektem: jeden plik + jedno wywołanie, więc usunięcie to skasowanie `src/flaga.js`, dwóch fragmentów w `src/index.js` i warunku przy `/webhook`. Kolejność tras w `fetch` zostaje, ostatnie `nie_ma()` obsługuje stary link.
- `OBEJSCIE` zostaje w `lokalnie.js`, workflow i `na_zywo.js` (zakaz w change.md); nie usuwać go przy sprzątaniu flagi.
- Testy używają `worker.fetch(new Request(...), env)` bez frameworka; nowe testy muszą trzymać ten wzór i `node --test`.
- Starter na żywo ma zapisywać wynik JSON do `NA_ZYWO_WYNIK` w tym samym formacie; zmiana ma dotknąć tylko trybów.
- Pliki zmiany (C5 „tylko pliki z planu”): `src/index.js`, `src/flaga.js` (usunięcie), `src/odpowiedz.js` (komentarz), `test/webhook.test.js`, `narzedzia/na_zywo_webhook.js`, `CLAUDE.md` (linie 3 i 33, bez `## Wdrożenie`).

## Wcześniejsze zmiany tego problemu

- brak (w repo; poprzedni kawałek `webhook-treningow` zostawił tylko wpis w `context/przebiegi/webhook-treningow.md`, który dodał flagę)

## Ryzyka do decyzji przed planem

- Ocena ryzyka (Wysokie w `change.md`, „mała” w roadmapie) czeka na odpowiedź człowieka w `## Wymaga Twojej decyzji`; nie wpływa na kod.

## Open Questions

- Czy plan ma też zmienić komentarz `src/odpowiedz.js:6` i wpis ryzyka w `context/foundation/test-plan.md:15`? Pierwsze wynika z „bez śladu flagi w kodzie”, drugie nie jest wymagane przez C1–C5; rekomendacja: poprawić komentarz, `test-plan.md` zostawić.
- Czy zachować `{ OBEJSCIE: lokalny }` w `na_zywo_webhook.js:12`? Rekomendacja: zostawić (nieszkodliwe, zgodne z `na_zywo.js`).
