import assert from "node:assert/strict";
import test from "node:test";
import { ESLint } from "eslint";
import { chatGPTSignInPath, chatGPTSignOutPath } from "../app/chatgpt-auth.ts";

test("chatGPTSignInPath and chatGPTSignOutPath allow safe same-origin relative paths and sanitize unsafe redirects", () => {
  assert.equal(
    chatGPTSignInPath("/zh?view=notes&organ=heart#saved"),
    "/signin-with-chatgpt?return_to=%2Fzh%3Fview%3Dnotes%26organ%3Dheart%23saved",
  );
  assert.equal(
    chatGPTSignOutPath("/en?view=lessons"),
    "/signout-with-chatgpt?return_to=%2Fen%3Fview%3Dlessons",
  );
  assert.equal(chatGPTSignOutPath(), "/signout-with-chatgpt?return_to=%2F");

  for (const unsafe of [
    "https://evil.example/phish",
    "//evil.example/protocol-relative",
    "dashboard",
    "/signin-with-chatgpt",
    "/signout-with-chatgpt?next=/",
    "/callback?code=123",
  ]) {
    assert.equal(chatGPTSignInPath(unsafe), "/signin-with-chatgpt?return_to=%2F", unsafe);
    assert.equal(chatGPTSignOutPath(unsafe), "/signout-with-chatgpt?return_to=%2F", unsafe);
  }
});

test("ESLint repo rules enforce force-dynamic on ChatGPT auth routes and forbid reserved Dispatch routes", async () => {
  const eslint = new ESLint({
    overrideConfigFile: new URL("../eslint.config.mjs", import.meta.url).pathname,
  });

  const missingDynamic = await eslint.lintText(
    [
      'import { requireChatGPTUser } from "../../chatgpt-auth";',
      'export default async function AccountPage() {',
      '  const user = await requireChatGPTUser("/en");',
      "  return <div>{user.email}</div>;",
      "}",
    ].join("\n"),
    { filePath: "app/[locale]/account/page.tsx" },
  );
  assert.ok(
    missingDynamic[0].messages.some(
      (msg) => msg.ruleId === "repo/require-force-dynamic-for-chatgpt-auth" && msg.severity === 2,
    ),
  );

  const validDynamic = await eslint.lintText(
    [
      'import { requireChatGPTUser } from "../../chatgpt-auth";',
      'export const dynamic = "force-dynamic";',
      'export default async function AccountPage() {',
      '  const user = await requireChatGPTUser("/en");',
      "  return <div>{user.email}</div>;",
      "}",
    ].join("\n"),
    { filePath: "app/[locale]/account/page.tsx" },
  );
  assert.equal(
    validDynamic[0].messages.filter((msg) => msg.severity === 2).length,
    0,
  );

  for (const reservedFile of [
    "app/callback/route.ts",
    "app/[locale]/signin-with-chatgpt/page.tsx",
    "app/(auth)/signout-with-chatgpt/page.tsx",
  ]) {
    const result = await eslint.lintText("export default function Reserved() { return null; }\n", {
      filePath: reservedFile,
    });
    assert.ok(
      result[0].messages.some(
        (msg) => msg.ruleId === "repo/no-reserved-dispatch-routes" && msg.severity === 2,
      ),
      reservedFile,
    );
  }
});
