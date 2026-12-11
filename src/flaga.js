// Flaga części: punkt webhooka wpuszcza tylko z ciasteczkiem flagi albo nagłówkiem obejścia.
// Usunięcie flagi: skasować ten plik i jedno wywołanie w src/index.js.
const NAZWA = "flaga-webhook-treningow";
const WARTOSC = "wlaczona";

function ciasteczko(request, nazwa) {
  const naglowek = request.headers.get("cookie") ?? "";
  for (const czesc of naglowek.split(";")) {
    const i = czesc.indexOf("=");
    if (i < 0) continue;
    if (czesc.slice(0, i).trim() === nazwa) return czesc.slice(i + 1).trim();
  }
  return null;
}

export function czyFlaga(request, env) {
  if (ciasteczko(request, NAZWA) === WARTOSC) return true;
  const sekret = env?.OBEJSCIE;
  if (typeof sekret === "string" && sekret !== "") {
    return request.headers.get("x-obejscie") === sekret;
  }
  return false;
}

export function linkFlagi() {
  return new Response("flaga włączona", {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "set-cookie": `${NAZWA}=${WARTOSC}; Path=/; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}
