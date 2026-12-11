// Odpowiedź HTML strony dziennika.
export function html(tresc) {
  return new Response(tresc, { headers: { "content-type": "text/html; charset=utf-8" } });
}

// 404 dla nieistniejącego adresu.
export function nie_ma() {
  return new Response("nie ma takiej strony", { status: 404 });
}
