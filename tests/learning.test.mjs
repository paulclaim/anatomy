import assert from "node:assert/strict";
import test from "node:test";
import { locales } from "../app/i18n/config.ts";
import { getDictionary } from "../app/i18n/dictionaries.ts";
import { getLearningCopy } from "../app/i18n/learning.ts";
import { buildOrgans } from "../app/i18n/merge.ts";
import { groupBySystem, lessonQuestions, lessonSteps, matchesLibrary, stepNarration } from "../app/lib/learning.ts";

test("system browsing includes every organ and shows the pancreas in both relevant systems", async () => {
  for (const { code } of locales) {
    const organs = buildOrgans((await getDictionary(code)).organs);
    const groups = groupBySystem(organs);
    const pancreas = organs.find(({ id }) => id === "pancreas");
    const intestine = organs.find(({ id }) => id === "intestine");
    assert.deepEqual(new Set([...groups.values()].flat().map(({ id }) => id)), new Set(organs.map(({ id }) => id)), code);
    assert.ok(groups.get(intestine.system).includes(pancreas), code);
    assert.ok(groups.get(pancreas.system).includes(pancreas), code);
  }
});

test("the library can find a localized structure, a case-insensitive Latin term, or a condition", async () => {
  const organs = buildOrgans((await getDictionary("zh")).organs);
  for (const query of [" 主动脉 ", " AORTA ", "心肌炎", "心脏 主动脉"]) {
    assert.deepEqual(organs.filter((organ) => matchesLibrary(organ, query, "zh")).map(({ id }) => id), ["heart"], query);
  }
  assert.ok(organs.every((organ) => matchesLibrary(organ, " ", "zh")));
  assert.ok(organs.every((organ) => !matchesLibrary(organ, "无此器官", "zh")));
});

test("each localized course can read its steps and quiz the same structure the child just learned", async () => {
  for (const { code } of locales) {
    const { ui, organs: content } = await getDictionary(code);
    const organs = buildOrgans(content);
    const copy = getLearningCopy(code);
    for (const organ of organs) {
      const steps = lessonSteps(organ, ui, copy, code);
      const [work, structure] = lessonQuestions(organ, organs, code, copy);
      assert.equal(steps.length, 3);
      assert.equal(steps[1].image, "location");
      assert.ok(steps[2].parts.some(({ label }) => label === structure.correct), `${code}:${organ.id}`);
      assert.ok(stepNarration(organ, steps[2], 2).text.includes(structure.correct));
      for (const item of [work, structure]) {
        assert.ok(item.prompt.includes(organ.name) && !item.prompt.includes("{organ}"));
        assert.equal(item.options.length, 3);
        assert.equal(new Set(item.options).size, 3);
        assert.ok(item.options.includes(item.correct));
      }
    }
  }
});
