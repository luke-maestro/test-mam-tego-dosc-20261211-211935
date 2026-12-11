// Odpowiedź HTML strony dziennika.
export function html(tresc) {
  return new Response(tresc, { headers: { "content-type": "text/html; charset=utf-8" } });
}

// Wspólne 404: nieistniejący adres i /webhook bez flagi muszą wyglądać tak samo.
export function nie_ma() {
  return new Response("nie ma takiej strony", { status: 404 });
}
