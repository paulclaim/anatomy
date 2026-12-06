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

test("bare visits redirect to Simplified Chinese", async () => {
  const response = await render("/");
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location"), "http://localhost").pathname, "/zh");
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

test("English supports children's explanations and the language picker contains only English and Simplified Chinese", async () => {
  const response = await render("/en");
  assert.equal(response.status, 200);
  const english = await response.text();
  assert.match(english, /lang="en"/);
  assert.match(english, /Your heart is like a little pump/);
  assert.match(english, /Read aloud/);
  const picker = english.match(/class="language-switcher"[^>]*>(.*?)<\/select>/s)?.[1];
  assert.ok(picker, "Language picker rendered");
  const options = [...picker.matchAll(/<option[^>]* value="([^"]+)"[^>]*>([^<]+)<\/option>/g)];
  assert.deepEqual(options.map(([, code, label]) => [code, label]), [
    ["en", "English"], ["zh", "简体中文"],
  ]);
  assert.deepEqual([...english.matchAll(/hreflang="([^"]+)"/gi)].map(([, code]) => code), ["en", "zh", "x-default"]);
  assert.match(english, /hreflang="x-default" href="https?:\/\/[^/"]+\/zh"/i);
});

test("retired and unknown language paths return not found", async () => {
  for (const code of ["es", "hi", "ar", "pt", "fr", "de", "ja", "ru", "id", "ko", "not-a-language"]) {
    assert.equal((await render(`/${code}`)).status, 404, code);
  }
});
