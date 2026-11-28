import assert from "node:assert/strict";
import test from "node:test";

const { default: worker } = await import("../dist/server/index.js");

function render(path) {
  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("bare visits redirect to the default language", async () => {
  const response = await render("/");
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location"), "http://localhost").pathname, "/en");
});

test("Chinese page server-renders children's explanations and accessible listening controls", async () => {
  const response = await render("/zh");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /lang="zh"/);
  assert.match(html, /心脏就像身体里的小水泵/);
  assert.match(html, /aria-label="语音讲解"/);
  assert.match(html, /儿童讲解/);
  assert.match(html, /标准讲解/);
  assert.match(html, /点击自动朗读/);
  assert.match(html, /开始朗读/);
  assert.match(html, /重听/);
  assert.match(html, /语速/);
  assert.match(html, /class="narration-status[^"]*" role="status"/);
  assert.doesNotMatch(html, /Building your site|Your site is taking shape/);
});

test("English supports children's explanations; other locales retain their translated content", async () => {
  const english = await (await render("/en")).text();
  assert.match(english, /Your heart is like a little pump/);
  assert.match(english, /Read aloud/);
  const japanese = await (await render("/ja")).text();
  assert.match(japanese, /lang="ja"/);
  assert.match(japanese, /読み上げる/);
  assert.doesNotMatch(japanese, /class="narration-modes"/);
  const arabic = await (await render("/ar")).text();
  assert.match(arabic, /dir="rtl"/);
  assert.match(arabic, /class="narration-panel"/);
});

test("unknown language paths still return not found", async () => {
  const response = await render("/not-a-language");
  assert.equal(response.status, 404);
});
