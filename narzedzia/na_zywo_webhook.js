// Sprawdzenie na żywo kroków webhooka według wzoru `na_zywo.js`: z PORT starter uruchamia instancję testową Workera
// z losowym sekretem OBEJSCIE w jej środowisku, bez PORT sprawdza wersję pod NA_ZYWO_ADRES. Tryb w argv[2]:
// opis, przyjecie. Starter nie wysyła nagłówka obejścia ani ciasteczka.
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

const proby = {
  async opis() {
    const odpowiedz = await fetch(new URL("/webhook", adres));
    const tekst = await odpowiedz.text();
    const dowod = `GET /webhook ${odpowiedz.status}`;
    return odpowiedz.status === 200 && tekst.trim() !== ""
      ? { wynik: "przeszło", powod: "opis webhooka", dowod }
      : { wynik: "nie przeszło", powod: dowod, dowod };
  },
  async przyjecie() {
    const przed = await (await fetch(new URL("/", adres))).text();
    const odpowiedz = await fetch(new URL("/webhook", adres), { method: "POST", body: TRENING });
    const tekst = await odpowiedz.text();
    const po = await (await fetch(new URL("/", adres))).text();
    const dowod = `POST /webhook ${odpowiedz.status}`;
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
