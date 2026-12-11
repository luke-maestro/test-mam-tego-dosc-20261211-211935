import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { TRENINGI } from "../src/index.js";

const BAZA = "https://przyklad.invalid";

function zapytanie(sciezka, { metoda = "GET", body } = {}) {
  return new Request(BAZA + sciezka, { method: metoda, body });
}

test("webhook: opis bez flagi", async () => {
  const odp = await worker.fetch(zapytanie("/webhook"));
  assert.equal(odp.status, 200);
  assert.ok((await odp.text()).length > 0);
});

test("webhook: POST bez flagi, lista bez zmian", async () => {
  const przed = TRENINGI.length;
  const odp = await worker.fetch(zapytanie("/webhook", { metoda: "POST", body: '{"rodzaj":"bieg"}' }));
  assert.equal(odp.status, 200);
  assert.deepEqual(await odp.json(), { ok: true });
  assert.equal(TRENINGI.length, przed);
});

test("webhook: link flagi 404", async () => {
  const wzor = await worker.fetch(zapytanie("/nie-ma-tego"));
  const link = await worker.fetch(zapytanie("/flaga-webhook-treningow"));
  assert.equal(link.status, 404);
  assert.equal(await link.text(), await wzor.text());
  assert.equal(link.headers.get("set-cookie"), null);
});
