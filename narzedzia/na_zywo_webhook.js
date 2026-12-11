// Sprawdzenie na żywo kroków webhooka według wzoru `na_zywo.js`: z PORT starter uruchamia instancję testową Workera
// z losowym sekretem OBEJSCIE w jej środowisku, bez PORT sprawdza wersję pod NA_ZYWO_ADRES. Tryb w argv[2]:
// bez-flagi, opis, przyjecie. Starter nigdy nie wysyła nagłówka obejścia ani ciasteczka z zewnątrz: sekret wersji
// wpuściłby /webhook bez flagi, a jedyne ciasteczko pochodzi z odpowiedzi /flaga-webhook-treningow.
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { instancja } from "./lokalnie.js";

const tryb = process.argv[2];
const lokalny = process.env.PORT ? randomUUID() : "";
const serwer = lokalny
  ? await instancja(process.env.PORT, process.env.HOST || "127.0.0.1", { OBEJSCIE: lokalny })
  : null;
const adres = process.env.NA_ZYWO_ADRES;
const TRENING = JSON.stringify({ data: "2026-12-11", rodzaj: "bieg", minuty: 30 });

async function ciasteczkoFlagi() {
  const odpowiedz = await fetch(new URL("/flaga-webhook-treningow", adres));
  const ustawione = odpowiedz.headers.get("set-cookie");
  if (odpowiedz.status !== 200 || !ustawione) throw new Error(`link flagi: HTTP ${odpowiedz.status}, bez Set-Cookie`);
  return ustawione.split(";")[0];
}

const proby = {
  async "bez-flagi"() {
    const get = await fetch(new URL("/webhook", adres));
    const post = await fetch(new URL("/webhook", adres), { method: "POST", body: TRENING });
    const strona = await fetch(new URL("/", adres));
    const dowod = `GET /webhook ${get.status}, POST /webhook ${post.status}, GET / ${strona.status}`;
    return get.status === 404 && post.status === 404 && strona.status === 200
      ? { wynik: "przeszło", powod: "webhook bez flagi 404, strona 200", dowod }
      : { wynik: "nie przeszło", powod: dowod, dowod };
  },
  async opis() {
    const cookie = await ciasteczkoFlagi();
    const odpowiedz = await fetch(new URL("/webhook", adres), { headers: { cookie } });
    const tekst = await odpowiedz.text();
    const dowod = `GET /webhook z flagą ${odpowiedz.status}`;
    return odpowiedz.status === 200 && tekst.trim() !== ""
      ? { wynik: "przeszło", powod: "opis webhooka po fladze", dowod }
      : { wynik: "nie przeszło", powod: dowod, dowod };
  },
  async przyjecie() {
    const cookie = await ciasteczkoFlagi();
    const przed = await (await fetch(new URL("/", adres))).text();
    const odpowiedz = await fetch(new URL("/webhook", adres), { method: "POST", headers: { cookie }, body: TRENING });
    const tekst = await odpowiedz.text();
    const po = await (await fetch(new URL("/", adres))).text();
    const dowod = `POST /webhook z flagą ${odpowiedz.status}`;
    let ok = false;
    try { ok = JSON.parse(tekst).ok === true; } catch { /* ciało nie jest JSON */ }
    if (odpowiedz.status !== 200 || !ok) return { wynik: "nie przeszło", powod: `${dowod}, ciało ${tekst}`, dowod };
    return po === przed
      ? { wynik: "przeszło", powod: "potwierdzenie {\"ok\":true}, lista bez zmian", dowod }
      : { wynik: "nie przeszło", powod: "lista treningów zmieniła się po POST", dowod };
  },
};

let wynik;
let dowod = `webhook ${tryb}: brak odpowiedzi`;
try {
  if (!Object.hasOwn(proby, tryb)) {
    wynik = { wynik: "nie przeszło", powod: `nieznany tryb: ${tryb}` };
    dowod = `webhook: nieznany tryb ${tryb}`;
  } else {
    const rezultat = await proby[tryb]();
    dowod = `webhook ${tryb}: ${rezultat.dowod}`;
    wynik = { wynik: rezultat.wynik, powod: rezultat.powod };
  }
} catch (blad) {
  wynik = { wynik: "nie przeszło", powod: `brak odpowiedzi: ${blad.message}` };
}
writeFileSync(process.env.NA_ZYWO_WYNIK, JSON.stringify({
  ...wynik, ustawienia: "docelowe", atrapy: [], uslugi: [], dowod,
  sprzatanie: { usuniete: [], wynik: "nic nie tworzy" },
}));
if (serwer) serwer.close();
