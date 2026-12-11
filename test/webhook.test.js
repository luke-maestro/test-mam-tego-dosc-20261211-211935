import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { TRENINGI } from "../src/index.js";

const BAZA = "https://przyklad.invalid";
const COOKIE = "flaga-webhook-treningow=wlaczona";

function zapytanie(sciezka, { metoda = "GET", naglowki = {}, body } = {}) {
  return new Request(BAZA + sciezka, { method: metoda, headers: naglowki, body });
}

test("webhook: opis po fladze", async () => {
  const odp = await worker.fetch(zapytanie("/webhook", { naglowki: { cookie: COOKIE } }), {});
  assert.equal(odp.status, 200);
  assert.ok((await odp.text()).length > 0);
});

test("webhook: POST po fladze", async () => {
  const odp = await worker.fetch(
    zapytanie("/webhook", { metoda: "POST", naglowki: { cookie: COOKIE }, body: '{"data":"2026-12-11"}' }),
    {},
  );
  assert.equal(odp.status, 200);
  assert.deepEqual(await odp.json(), { ok: true });
});

test("webhook: bez flagi 404 jak nieistniejący adres", async () => {
  const wzor = await worker.fetch(zapytanie("/nie-ma-tego"), {});
  assert.equal(wzor.status, 404);
  const wzorCialo = await wzor.text();
  const get = await worker.fetch(zapytanie("/webhook"), {});
  const post = await worker.fetch(zapytanie("/webhook", { metoda: "POST", body: "{}" }), {});
  for (const odp of [get, post]) {
    assert.equal(odp.status, 404);
    assert.equal(await odp.text(), wzorCialo);
  }
});

test("webhook: link ustawia ciasteczko", async () => {
  const link = await worker.fetch(zapytanie("/flaga-webhook-treningow"), {});
  assert.equal(link.status, 200);
  const ustawione = link.headers.get("set-cookie");
  assert.match(ustawione, /^flaga-webhook-treningow=wlaczona;/);
  const odp = await worker.fetch(zapytanie("/webhook", { naglowki: { cookie: ustawione.split(";")[0] } }), {});
  assert.equal(odp.status, 200);
});

test("webhook: obce ciasteczko nie wpuszcza", async () => {
  const odp = await worker.fetch(
    zapytanie("/webhook", { naglowki: { cookie: "flaga-webhook-treningow=wymyslona" } }),
    {},
  );
  assert.equal(odp.status, 404);
});

test("webhook: nagłówek obejścia", async () => {
  const env = { OBEJSCIE: "sekret-testowy" };
  const dobry = await worker.fetch(zapytanie("/webhook", { naglowki: { "x-obejscie": "sekret-testowy" } }), env);
  assert.equal(dobry.status, 200);
  const inny = await worker.fetch(zapytanie("/webhook", { naglowki: { "x-obejscie": "inny" } }), env);
  assert.equal(inny.status, 404);
  const brak = await worker.fetch(zapytanie("/webhook"), env);
  assert.equal(brak.status, 404);
});

test("webhook: brak OBEJSCIE nie wpuszcza", async () => {
  for (const env of [undefined, {}, { OBEJSCIE: "" }]) {
    for (const wartosc of ["", "cokolwiek"]) {
      const odp = await worker.fetch(zapytanie("/webhook", { naglowki: { "x-obejscie": wartosc } }), env);
      assert.equal(odp.status, 404);
    }
    const bez = await worker.fetch(zapytanie("/webhook"), env);
    assert.equal(bez.status, 404);
  }
});

test("webhook: lista po POST", async () => {
  const przed = TRENINGI.length;
  const post = await worker.fetch(
    zapytanie("/webhook", { metoda: "POST", naglowki: { cookie: COOKIE }, body: '{"rodzaj":"bieg"}' }),
    {},
  );
  assert.equal(post.status, 200);
  assert.equal(TRENINGI.length, przed);
  const zdrowie = await worker.fetch(zapytanie("/zdrowie"), {});
  assert.equal(await zdrowie.text(), "ok");
});
