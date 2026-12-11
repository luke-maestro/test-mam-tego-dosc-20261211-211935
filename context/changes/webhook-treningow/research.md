# Research: Webhook treningów pod flagą części

## Detailed Findings

### Worker (`src/index.js`)

- Worker ma tylko `/zdrowie` (200 `ok`, text/plain), `/` (HTML z listy `TRENINGI`) i resztę kończy 404 z ciałem `nie ma takiej strony` (`src/index.js:16-24`). Brak `/webhook`, brak `/flaga-webhook-treningow` — C1–C6 nie są spełnione.
- `fetch(request)` przyjmuje tylko `request`; nie czyta drugiego argumentu `env`, więc `OBEJSCIE` nie jest nigdzie używane (`src/index.js:16`). Dla C5 trzeba dodać `env`.
- 404 jest zbudowany inline (`src/index.js:24`). C3 wymaga identycznego ciała dla `/webhook` bez flagi, więc najprościej przekierować oba przypadki do jednej funkcji/stałej 404.
- `TRENINGI` jest eksportowaną stałą tablicą (`src/index.js:4-7`); C6 może sprawdzić jej długość przed i po `POST`. Bez zapisu nic jej nie zmienia.
- `src/odpowiedz.js:2-4` ma tylko pomocnik `html`; brak pomocnika JSON ani 404.

### Środowisko lokalne i sprawdzenie na żywo

- `narzedzia/lokalnie.js:9-27` przekazuje do `worker.fetch` drugi argument `env` i pełne ciało oraz nagłówki (`zapytanie.headers`, w tym `cookie` i `x-obejscie`). Używa metody zapytania, więc `POST` działa. Przy bezpośrednim uruchomieniu `env = { OBEJSCIE: process.env.OBEJSCIE }` (`:30`), gdy zmienna nieustawiona, jest `undefined`, co kod musi traktować jak „nikogo nie wpuszcza”.
- `narzedzia/na_zywo.js:21` sprawdza tylko `GET /` i szuka tekstu „Dziennik treningów”. Nie ma w repo poleceń dla `webhook-bez-flagi`, `webhook-opis`, `webhook-przyjecie` (C7). Starter: z `PORT` uruchamia instancję z losowym `OBEJSCIE` i nagłówkiem `X-Obejscie` (`:10-15`), ciasteczko z `NA_ZYWO_CIASTECZKO` ustawia jako `cookie` (`:17`), wynik pisze do `NA_ZYWO_WYNIK` (`:30-33`).
- Ten starter dodaje `X-Obejscie` zawsze przy `PORT`, więc sprawdzenie „bez flagi” (scenariusz 1) uruchomione tym samym wzorem z `PORT` byłoby wpuszczone przez nagłówek; polecenie `webhook-bez-flagi` musi zatem samo nie wysyłać nagłówka obejścia (albo użyć własnej instancji bez `OBEJSCIE`/z innym nagłówkiem).
- `CLAUDE.md` `## Sprawdzenie na żywo` ma dziś jedną linię: `strona: node narzedzia/na_zywo.js`. `## Wdrożenie` ma już pole `flaga części: /flaga-webhook-treningow` i `obejście ochrony: X-Obejscie obejscie` — dopisane przed zmianą, więc C7 wymaga tylko dopisania trzech linii sprawdzeń.

### Testy

- Jedyny plik testów `test/strona.test.js` (testuje `strona` i `/zdrowie`, wywołując `worker.fetch(new Request(...))` bez `env`, `:11-15`). `test/webhook.test.js` nie istnieje — wszystkie sprawdzenia C1–C6 trzeba w nim napisać. Starych testów zmiana nie psuje, o ile `env` jest opcjonalne (`env = {}`/`env?.OBEJSCIE`).

### Wymagania i roadmapa

- PRD: US-03 i FR-002 (`context/foundation/prd.md:26,28`), roadmapa S-02 (`context/foundation/roadmap.md:21,43-52`) — zgodne z `change.md`, bez rozbieżności.

### Czego brakuje (podsumowanie wobec kryteriów)

- C1–C6: trasa `/webhook` (GET opis, POST `{"ok":true}`), trasa `/flaga-webhook-treningow` z `Set-Cookie`, sprawdzenie ciasteczka i `X-Obejscie` względem `env.OBEJSCIE`, plik `test/webhook.test.js`.
- C7: trzy linie w `CLAUDE.md` oraz pliki poleceń (np. w `narzedzia/`) dla trzech sprawdzeń.
- C8: nic poza powyższym; `validate_change.py` leży poza repo (`~/.claude/skills/impl-review/...`), nie sprawdzałem jego istnienia.

## Code References

- `src/index.js:16-24` — jedyny router: `/zdrowie`, `/`, reszta 404
- `src/index.js:4-7` — `TRENINGI`, lista, która ma się nie zmienić (C6)
- `src/odpowiedz.js:2-4` — pomocnik `html`, brak JSON/404
- `narzedzia/lokalnie.js:16-17,30` — przekazanie `env` z `OBEJSCIE` do Workera
- `narzedzia/na_zywo.js:10-21` — wzór startera sprawdzenia na żywo (tylko `GET /`)
- `test/strona.test.js:11-15` — wzór testu wywołującego `worker.fetch` bez `env`
- `CLAUDE.md` `## Sprawdzenie na żywo`, `## Wdrożenie` — miejsce na linie C7; pole flagi już jest

## Architecture Insights

- Bez frameworka, ES modules; routing po `url.pathname` w jednej funkcji `fetch`. Nowa logika flagi najlepiej w osobnym module w `src/` (np. `src/flaga.js`), by `index.js` zostało małe i by usunięcie flagi było małą zmianą.
- Sekret tylko z `env.OBEJSCIE`; pusty/`undefined` nie wpuszcza (porównanie tylko gdy niepusty). Dobrze porównać stałoczasowo, choć flaga nie jest uwierzytelnianiem.
- Wartość ciasteczka flagi musi być stała w kodzie (nie sekret), a „wymyślone ciasteczko o innej wartości” (C4) nie wpuszcza — trzeba parsować nagłówek `cookie` po nazwie i porównać wartość dokładnie.
- 404 dla niewpuszczonych ma być bajt w bajt jak dla nieistniejącego adresu (`nie ma takiej strony`, status 404), także dla `POST`.
- `POST` nie czyta ciała (decyzja z góry); metody inne niż GET/POST na `/webhook` po fladze nie są opisane w `change.md`.
- Starter sprawdzenia na żywo zawsze wysyła `X-Obejscie` przy `PORT` — polecenia C7 muszą to uwzględnić (patrz wyżej).

## Wcześniejsze zmiany tego problemu

- brak

## Ryzyka do decyzji przed planem

- Polecenie `webhook-bez-flagi` nie może użyć startera z `PORT` w obecnej postaci (dodaje `X-Obejscie` zawsze), więc plan musi dać mu własną ścieżkę bez nagłówka obejścia; to wpływa na kształt plików poleceń w C7, nie na podejście.

## Open Questions

- Nazwa i wartość ciasteczka flagi nie są podane w `change.md` ani `CLAUDE.md`; autopilot dostaje je przez `NA_ZYWO_CIASTECZKO` — plan musi je ustalić (np. nazwa `flaga-webhook-treningow`, stała wartość) i polecenia sprawdzeń muszą je znać z linku, a nie z sekretu.
- Jak polecenia `webhook-opis`/`webhook-przyjecie` zdobywają ciasteczko na produkcji/wersji: przez `GET /flaga-webhook-treningow` i odczyt `Set-Cookie` w poleceniu, czy z `NA_ZYWO_CIASTECZKO` — kod nie rozstrzyga (`narzedzia/na_zywo.js:17` tylko przekazuje je dalej).
- Czy `/flaga-webhook-treningow` ma zawsze ustawiać ciasteczko i odpowiadać 200 czy przekierować na `/webhook` — `change.md` mówi tylko „ustawia ciasteczko” (C4); do wyboru w planie.
- Nie sprawdzałem `validate_change.py` ani `lessons.md` (pliku `context/foundation/lessons.md` w repo nie ma).
