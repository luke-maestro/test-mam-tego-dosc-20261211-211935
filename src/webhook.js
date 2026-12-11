// Punkt webhooka z aplikacji zegarka: opis (GET) i potwierdzenie (POST). Niczego nie zapisuje.
import { nie_ma } from "./odpowiedz.js";

const OPIS =
  "Punkt przyjmuje trening z datą, rodzajem i liczbą minut (POST). " +
  'Potwierdza odpowiedzią {"ok":true}. Niczego nie zapisuje.';

export function webhook(request) {
  if (request.method === "GET") {
    return new Response(OPIS, { headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if (request.method === "POST") {
    return new Response('{"ok":true}', { headers: { "content-type": "application/json" } });
  }
  return nie_ma();
}
