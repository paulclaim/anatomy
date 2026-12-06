import assert from "node:assert/strict";
import { access, open, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getLocale, locales } from "../app/i18n/config.ts";
import { getChildCareUi } from "../app/i18n/child-care.ts";
import { getDictionary } from "../app/i18n/dictionaries.ts";
import { getEarExperiment } from "../app/i18n/ear-experiment.ts";
import { getElbowCopy } from "../app/i18n/elbow-motion.ts";
import { getExplorerPassportCopy } from "../app/i18n/explorer-passport.ts";
import { getHeartExperiment } from "../app/i18n/heart-experiment.ts";
import { getLearningCopy } from "../app/i18n/learning.ts";
import { getLungAtlasCopy } from "../app/i18n/lung-atlas.ts";
import { buildOrgans } from "../app/i18n/merge.ts";
import {
  getPathway,
  pathwayFeedbackNarration,
  pathwayIds,
  pathwayQuizNarration,
  pathwayStopNarration,
} from "../app/i18n/pathways.ts";
import { getPupilExperiment } from "../app/i18n/pupil-experiment.ts";
import { getScaleComparisonCopy } from "../app/i18n/scale-comparison.ts";
import { organIds, organStructures } from "../app/lib/anatomy-data.ts";
import { bodyMapPoints } from "../app/lib/body-map-quiz.ts";
import { AnatomyApp } from "../app/components/AnatomyApp.tsx";
import { LibraryPage } from "../app/components/LearningPages.tsx";

const ROOT = new URL("..", import.meta.url);

async function exists(relativePath) {
  try {
    await access(new URL(relativePath, ROOT));
    return true;
  } catch {
    return false;
  }
}

async function listAppRoutes(dirUrl, prefix = []) {
  const entries = await readdir(dirUrl, { withFileTypes: true });
  const routes = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      routes.push(...(await listAppRoutes(new URL(`${entry.name}/`, dirUrl), [...prefix, entry.name])));
    } else if (/^(?:page|route)\.(?:[cm]?[jt]sx?)$/.test(entry.name)) {
      routes.push(prefix);
    }
  }
  return routes;
}

function extractPythonStringTuple(source, identifier) {
  const match = source.match(new RegExp(`${identifier}\\s*=\\s*\\(([\\s\\S]*?)\\)`));
  assert.ok(match, `Missing Python tuple ${identifier}`);
  return [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
}

test("repo forbids wrangler config files and reserved Dispatch auth routes", async () => {
  assert.equal(await exists("wrangler.jsonc"), false);
  assert.equal(await exists("wrangler.toml"), false);

  const reserved = new Set(["signin-with-chatgpt", "signout-with-chatgpt", "callback"]);
  const routes = await listAppRoutes(new URL("app/", ROOT));
  for (const segments of routes) {
    const stripped = segments.filter((segment) => !/^\(.*\)$/.test(segment) && !/^\[.*\]$/.test(segment));
    assert.equal(
      stripped.length > 0 && reserved.has(stripped[0]),
      false,
      `Reserved Dispatch route detected: app/${segments.join("/")}`,
    );
  }
});

test("deploy/remote-deploy.py LOCALES and MODELS match app config and every public glb binary exists", async () => {
  const receiverSource = await readFile(new URL("deploy/remote-deploy.py", ROOT), "utf8");
  const deployLocales = extractPythonStringTuple(receiverSource, "LOCALES");
  const deployModels = extractPythonStringTuple(receiverSource, "MODELS");

  assert.deepEqual(locales.map(({ code }) => code), ["en", "zh"]);
  assert.deepEqual([...deployLocales].sort(), locales.map(({ code }) => code).sort());
  assert.deepEqual([...deployModels].sort(), [...organIds].sort());

  for (const id of organIds) {
    const modelUrl = new URL(`public/models/${id}.glb`, ROOT);
    const handle = await open(modelUrl, "r");
    try {
      const header = Buffer.alloc(4);
      const { bytesRead } = await handle.read(header, 0, 4, 0);
      const stats = await handle.stat();
      assert.equal(bytesRead, 4, id);
      assert.equal(header.toString("ascii"), "glTF", `${id}.glb header`);
      assert.ok(stats.size >= 1000, `${id}.glb size`);
    } finally {
      await handle.close();
    }
  }
});

test("every organ has bodyMap coordinates, static illustrations, and valid CC BY-SA model metadata", async () => {
  assert.deepEqual(Object.keys(bodyMapPoints).sort(), [...organIds].sort());

  const requiredAssets = ["organ.webp", "location.webp", "microscopic.webp", "compare.webp", "thumb.webp"];
  for (const organ of organStructures) {
    assert.equal(organ.illustrated, true, organ.id);
    for (const file of requiredAssets) {
      assert.equal(await exists(`public/anatomy/${organ.id}/${file}`), true, `${organ.id}/${file}`);
    }
    if (organ.id === "heart") {
      assert.equal(await exists("public/anatomy/heart/section.webp"), true);
    }
    if (organ.modelCredit) {
      for (const link of [organ.modelCredit.url, organ.modelCredit.upstreamSource, organ.modelCredit.licenseUrl]) {
        assert.match(link, /^https:\/\//, `${organ.id}:${link}`);
      }
      assert.ok(organ.modelCredit.label.trim().length > 0, organ.id);
      assert.ok(organ.modelCredit.license.trim().length > 0, organ.id);
    }
  }

  const attributed = organStructures.filter((organ) => Boolean(organ.modelCredit)).map((organ) => organ.id);
  assert.deepEqual(attributed.sort(), [
    "bladder", "ear", "gallbladder", "muscles", "skeleton", "spinal-cord", "spleen", "stomach", "thyroid",
  ]);
});

test("childrenMode protects explore and library views by hiding or collapsing adult clinical conditions", async () => {
  const dictionary = await getDictionary("zh");
  const organs = buildOrgans(dictionary.organs);
  const copy = getLearningCopy("zh");
  const noop = () => {};

  const appHtml = renderToStaticMarkup(
    React.createElement(AnatomyApp, { locale: getLocale("zh"), dictionary }),
  );
  assert.match(appHtml, /身体小卫士/);
  assert.doesNotMatch(appHtml, new RegExp(dictionary.ui.cards.commonConditions));

  const renderLibrary = (childrenMode) =>
    renderToStaticMarkup(
      React.createElement(LibraryPage, {
        organs,
        t: dictionary.ui,
        copy,
        locale: "zh",
        selected: "heart",
        focus: "conditions",
        childrenMode,
        canRead: false,
        onRead: noop,
        onSelect: noop,
        onExplore: noop,
        onLesson: noop,
        onNote: noop,
      }),
    );

  const kidLibrary = renderLibrary(true);
  const adultLibrary = renderLibrary(false);
  const conditionsSummary = `<summary>${dictionary.ui.cards.commonConditions}</summary>`;
  assert.ok(kidLibrary.includes(`<details>${conditionsSummary}`));
  assert.ok(adultLibrary.includes(`<details open="">${conditionsSummary}`));
});

test("CI workflow pins all actions to full commit SHAs, restricts permissions, and enforces full checks", async () => {
  const workflow = await readFile(new URL(".github/workflows/deploy-vps.yml", ROOT), "utf8");
  const usesLines = [...workflow.matchAll(/^\s*uses:\s*(\S+)/gm)].map((match) => match[1]);
  assert.ok(usesLines.length >= 2);
  for (const ref of usesLines) {
    assert.match(ref, /@[0-9a-f]{40}$/, `Unpinned action ref: ${ref}`);
  }
  assert.match(workflow, /permissions:\s*\n\s*contents:\s*read/);
  assert.doesNotMatch(workflow, /:\s*write\b/);
  assert.match(workflow, /cancel-in-progress:\s*false/);
  for (const cmd of ["npm run typecheck", "npm run lint", "npm run i18n:audit", "npm run test:unit", "npm run test:deploy"]) {
    assert.ok(workflow.includes(cmd), `Missing CI step: ${cmd}`);
  }
});

test("package.json test:unit executes every unit test file under tests/", async () => {
  const pkg = JSON.parse(await readFile(new URL("package.json", ROOT), "utf8"));
  const testFiles = (await readdir(new URL("tests/", ROOT)))
    .filter((name) => name.endsWith(".test.mjs") && name !== "rendered-html.test.mjs")
    .sort();
  const unitCmd = pkg.scripts["test:unit"];
  for (const file of testFiles) {
    assert.ok(unitCmd.includes(path.posix.join("tests", file)), `test:unit omits tests/${file}`);
  }
});

test("all system pathways enforce non-trivial quiz permutations, HTTPS sources, and English fallback", () => {
  for (const id of pathwayIds) {
    const en = getPathway(id, "en");
    assert.match(en.sourceUrl, /^https:\/\//, `${id}: invalid sourceUrl`);
    assert.deepEqual([...en.choices].sort((a, b) => a - b), [0, 1, 2, 3], `${id}: choices permutation`);
    assert.notDeepEqual([...en.choices], [...en.order], `${id}: choices must not equal order`);
    assert.notDeepEqual([...en.choices], [0, 1, 2, 3], `${id}: choices must not be identity [0,1,2,3]`);

    for (const code of ["en", "zh", "ja"]) {
      const p = getPathway(id, code);
      const expectedSpeech = code === "zh" ? "zh-CN" : "en-US";
      assert.equal(p.speechLang, expectedSpeech, `${id}:${code}:speechLang`);
      if (code !== "zh" && code !== "en") {
        assert.deepEqual(p, en, `${id}:${code}: must fall back identically to en`);
      }
      assert.equal(pathwayStopNarration(id, code, 0).lang, expectedSpeech, `${id}:${code}:stop`);
      assert.equal(pathwayQuizNarration(id, code).lang, expectedSpeech, `${id}:${code}:quiz`);
      assert.equal(pathwayFeedbackNarration(id, code, true).lang, expectedSpeech, `${id}:${code}:ok`);
      assert.equal(pathwayFeedbackNarration(id, code, false, true).lang, expectedSpeech, `${id}:${code}:review`);
    }
  }
});

test("bilingual modules align lang and speechLang and fall back to English", () => {
  const speechModules = [
    ["child-care", getChildCareUi],
    ["ear-experiment", getEarExperiment],
    ["explorer-passport", getExplorerPassportCopy],
    ["heart-experiment", getHeartExperiment],
    ["pupil-experiment", getPupilExperiment],
  ];
  const langModules = [
    ["elbow-motion", getElbowCopy],
    ["lung-atlas", getLungAtlasCopy],
    ["scale-comparison", getScaleComparisonCopy],
  ];

  for (const code of ["en", "zh", "ja"]) {
    const expectedLang = code === "zh" ? "zh" : "en";
    const expectedSpeech = code === "zh" ? "zh-CN" : "en-US";
    for (const [name, getter] of speechModules) {
      const copy = getter(code);
      assert.equal(copy.lang, expectedLang, `${name}:${code}:lang`);
      assert.equal(copy.speechLang, expectedSpeech, `${name}:${code}:speechLang`);
      if (code !== "zh" && code !== "en") {
        assert.deepEqual(copy, getter("en"), `${name}:${code}:fallback`);
      }
    }
    for (const [name, getter] of langModules) {
      const copy = getter(code);
      assert.equal(copy.lang, expectedLang, `${name}:${code}:lang`);
      if (code !== "zh" && code !== "en") {
        assert.deepEqual(copy, getter("en"), `${name}:${code}:fallback`);
      }
    }
  }
});

test("app/ introduces no unregistered localStorage keys outside study-backup and UI preferences", async () => {
  const allowedKeys = new Set([
    "anatomy-organ-notes-v1",
    "anatomy-learner-v1",
    "anatomy-recent-lesson-v1",
    "anatomy-lesson-v1:",
    "anatomy-pathway-v1:",
    "anatomy-body-map-v1",
    "anatomy-structure-review-v1",
    "anatomy-practice-review-v1",
    "anatomy-listening-v1",
    "anatomy-note-draft-v1:",
  ]);

  async function walkTs(dirUrl) {
    const entries = await readdir(dirUrl, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      const next = new URL(entry.isDirectory() ? `${entry.name}/` : entry.name, dirUrl);
      if (entry.isDirectory()) files.push(...(await walkTs(next)));
      else if (/\.(?:ts|tsx)$/.test(entry.name)) files.push(next);
    }
    return files;
  }

  for (const fileUrl of await walkTs(new URL("app/", ROOT))) {
    const src = await readFile(fileUrl, "utf8");
    for (const match of src.matchAll(/"(anatomy-[a-z0-9-]+-v\d+:?)/g)) {
      const key = match[1];
      assert.ok(allowedKeys.has(key), `Unregistered storage key "${key}" in ${fileUrl.pathname}`);
    }
  }
});

test("bilingual i18n modules uphold anatomical terminology accuracy and child-safe tone", async () => {
  const invalidTerms = /表皮血管|epidermal blood vessel|epidermal vessel/i;
  const alarmingTerms = /癌|肿瘤|绝症|死亡|cancer|tumor|fatal/i;
  const i18nFiles = (await readdir(new URL("app/i18n/", ROOT))).filter((name) => name.endsWith(".ts"));
  for (const file of i18nFiles) {
    const src = await readFile(new URL(`app/i18n/${file}`, ROOT), "utf8");
    assert.equal(invalidTerms.test(src), false, `Anatomical inaccuracy in app/i18n/${file}`);
    if (/(?:experiment|pathways|child-care|explorer-passport|elbow-motion|lung-atlas)\.ts$/.test(file)) {
      assert.equal(alarmingTerms.test(src), false, `Alarming clinical term in app/i18n/${file}`);
    }
  }
});
