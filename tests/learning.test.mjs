import assert from "node:assert/strict";
import test from "node:test";
import { locales } from "../app/i18n/config.ts";
import { getDictionary } from "../app/i18n/dictionaries.ts";
import { getLearningCopy } from "../app/i18n/learning.ts";
import { buildOrgans } from "../app/i18n/merge.ts";
import { groupBySystem, lessonNarration, lessonQuestions, lessonSteps, matchesLibrary, stepNarration } from "../app/lib/learning.ts";

import { initialLessonProgress, parseLessonProgress, readStudyLocation } from "../app/lib/study-state.ts";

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
      assert.deepEqual(steps[2].parts, organ.hotspots);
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

test("heart chamber and valve questions use the section diagram", async () => {
  const { ui, organs: content } = await getDictionary("zh");
  const heart = buildOrgans(content).find(({ id }) => id === "heart");
  assert.deepEqual(heart.hotspots.filter(({ position }) => position).map(({ id }) => id), ["aorta"]);
  assert.equal(heart.hotspots.length, 6);
  for (const { diagram } of heart.hotspots) {
    assert.ok(diagram?.every((value) => value > 0 && value < 100));
  }
  const [, , structures] = lessonSteps(heart, ui, getLearningCopy("zh"), "zh");
  assert.equal(structures.image, "section");
  assert.deepEqual(structures.parts, heart.hotspots);
});

test("answers keep the same identity when restoring course work across locales", async () => {
  const allQuestions = async (code) => {
    const { organs } = await getDictionary(code);
    const built = buildOrgans(organs);
    return built.flatMap((organ) => lessonQuestions(organ, built, code, getLearningCopy(code)));
  };
  const ids = (questions) => questions.map(({ optionIds }) => optionIds);
  const english = ids(await allQuestions("en"));
  for (const { code } of locales) assert.deepEqual(ids(await allQuestions(code)), english, code);

  const { ui, organs } = await getDictionary("zh");
  const built = buildOrgans(organs);
  const organ = built.find(({ id }) => id === "brain");
  const saved = { step: 3, question: 0, picked: "brain", score: 1 };
  const restored = parseLessonProgress(JSON.stringify(saved));
  assert.deepEqual(restored, saved);
  assert.equal(lessonNarration(organ, built, ui, getLearningCopy("zh"), "zh", restored).title, ui.quiz.correct);
  assert.equal(parseLessonProgress('{"step":3,"question":2,"picked":"brain","score":2}'), initialLessonProgress);
  assert.equal(parseLessonProgress("invalid"), initialLessonProgress);
});

test("study links reopen the same organ and sanitize invalid route fields", () => {
  assert.equal(readStudyLocation("?view=lessons&lesson=brain").courseId, "brain");
  assert.equal(readStudyLocation("?view=notes&organ=lungs&note=heart").noteId, "heart");
  assert.equal(readStudyLocation("?view=notes&organ=lungs").noteId, "lungs");
  assert.equal(readStudyLocation("?view=broken&lesson=brain&organ=undefined").page, "explore");
  assert.equal(readStudyLocation("?view=lessons&lesson=invalid&focus=tissue").courseId, null);
  assert.equal(readStudyLocation("?view=lessons&lesson=brain&focus=tissue").entryFocus, null);
});

test("the pupil experiment deep link belongs to the eye lesson only", () => {
  const link = readStudyLocation("?view=lessons&lesson=eyeball&experiment=pupil");
  assert.equal(link.courseId, "eyeball");
  assert.equal(link.experiment, "pupil");
  for (const url of [
    "?view=lessons&lesson=eyeball",
    "?view=lessons&lesson=eyeball&experiment=unknown",
    "?view=lessons&lesson=heart&experiment=pupil",
    "?view=systems&lesson=eyeball&experiment=pupil",
  ]) {
    assert.equal(readStudyLocation(url).experiment, null, url);
  }
});

test("the hearing experiment belongs to the ear lesson only and maps pitch monotonically from apex to base", async () => {
  const { cochleaResonancePosition, cochleaSpiralPoint, earFeedbackNarration, earQuestionNarration, getEarExperiment } =
    await import("../app/i18n/ear-experiment.ts");
  const link = readStudyLocation("?view=lessons&lesson=ear&experiment=hearing");
  assert.equal(link.courseId, "ear");
  assert.equal(link.experiment, "hearing");
  for (const url of [
    "?view=lessons&lesson=ear&experiment=pupil",
    "?view=lessons&lesson=eyeball&experiment=hearing",
    "?view=systems&lesson=ear&experiment=hearing",
  ]) {
    assert.equal(readStudyLocation(url).experiment, null, url);
  }
  const lowPos = cochleaResonancePosition(0);
  const midPos = cochleaResonancePosition(50);
  const highPos = cochleaResonancePosition(100);
  assert.ok(lowPos > midPos && midPos > highPos);
  assert.ok(cochleaSpiralPoint(lowPos).x > 0 && cochleaSpiralPoint(highPos).x > 0);
  for (const locale of ["zh", "en", "ja"]) {
    const copy = getEarExperiment(locale);
    assert.equal(copy.speechLang, locale === "zh" ? "zh-CN" : "en-US");
    assert.ok(earQuestionNarration(copy).text.includes(copy.question));
    assert.ok(earFeedbackNarration(copy, "base").text.includes(copy.explanation));
  }
});

test("the heartbeat experiment deep link belongs to the heart lesson only", () => {
  const link = readStudyLocation("?view=lessons&lesson=heart&experiment=heartbeat");
  assert.equal(link.courseId, "heart");
  assert.equal(link.experiment, "heartbeat");
  for (const url of [
    "?view=lessons&lesson=heart",
    "?view=lessons&lesson=heart&experiment=pupil",
    "?view=lessons&lesson=heart&experiment=unknown",
    "?view=lessons&lesson=eyeball&experiment=heartbeat",
    "?view=systems&lesson=heart&experiment=heartbeat",
  ]) {
    assert.equal(readStudyLocation(url).experiment, null, url);
  }
});

test("the elbow activity opens only in Systems and dragging respects the elbow range", async () => {
  const { elbowDiagram, elbowDragAngle, elbowGripPoint, elbowPointerAngle, moveElbowFlexion } = await import("../app/lib/elbow-motion.ts");
  assert.equal(readStudyLocation("?view=systems&system=elbow-motion").systemView, "elbow-motion");
  assert.equal(readStudyLocation("?view=lessons&system=elbow-motion").systemView, null);
  const { x, y } = elbowDiagram.joint;
  assert.equal(elbowDragAngle(x, y + 30), 0);
  assert.equal(elbowDragAngle(x + 30, y), 90);
  assert.equal(elbowPointerAngle(x + 3, y + 4), null);
  assert.equal(elbowPointerAngle(x, y + 30), 0);
  assert.equal(elbowPointerAngle(x + 30, y), 90);
  assert.deepEqual(elbowGripPoint(0), { x: x + 13, y: y + 132 });
  assert.deepEqual(
    { x: Math.round(elbowGripPoint(90).x), y: Math.round(elbowGripPoint(90).y) },
    { x: x + 132, y: y - 13 },
  );
  assert.equal(moveElbowFlexion(10, 25, 50), 35);
  assert.equal(moveElbowFlexion(15, 25, -10), 0);
  assert.equal(moveElbowFlexion(100, 85, 140), elbowDiagram.maxFlexion);
  assert.equal(moveElbowFlexion(125, 179, -179), elbowDiagram.maxFlexion);
  assert.equal(moveElbowFlexion(125, -179, 179), 123);
});

test("lung atlas links open the requested layer and ignore unrelated layer parameters", async () => {
  const { lungAtlasLayers } = await import("../app/lib/lung-atlas.ts");
  for (const layer of lungAtlasLayers) {
    const location = readStudyLocation(`?view=systems&system=lung-atlas&layer=${layer}`);
    assert.equal(location.systemView, "lung-atlas");
    assert.equal(location.lungLayer, layer);
  }
  assert.equal(readStudyLocation("?view=systems&system=lung-atlas").lungLayer, "lungs");
  assert.equal(readStudyLocation("?view=systems&system=lung-atlas&layer=unknown").lungLayer, "lungs");
  assert.equal(readStudyLocation("?view=systems&system=map&layer=alveoli").lungLayer, null);
  assert.equal(readStudyLocation("?view=lessons&system=lung-atlas&layer=alveoli").lungLayer, null);
});

test("every lung atlas marker has a position, a local image, and an explanation in both languages", async () => {
  const { access } = await import("node:fs/promises");
  const { lungAtlasDiagrams, lungAtlasLayers } = await import("../app/lib/lung-atlas.ts");
  const { getLungAtlasCopy } = await import("../app/i18n/lung-atlas.ts");
  for (const layer of lungAtlasLayers) {
    const { image, markers } = lungAtlasDiagrams[layer];
    await access(new URL(`../public/anatomy/lungs/${image}`, import.meta.url));
    assert.ok(markers.length >= 3);
    assert.equal(new Set(markers.map(({ id }) => id)).size, markers.length);
    for (const { id, point } of markers) {
      assert.ok(point.every((value) => value > 0 && value < 100));
      for (const locale of ["zh", "en"]) {
        assert.ok(getLungAtlasCopy(locale).notes[id].every((text) => text.trim().length > 0));
      }
    }
  }
  assert.equal(getLungAtlasCopy("ja").lang, "en");
});

test("each specimen has a different, valid comparison and a localized function sequence", async () => {
  const { access } = await import("node:fs/promises");
  const { comparisonIllustrations, comparisonReference, organIds } = await import("../app/lib/anatomy-data.ts");
  const { getFunctionFlow } = await import("../app/i18n/function-flow.ts");
  assert.deepEqual(Object.keys(comparisonReference).sort(), [...organIds].sort());
  assert.equal(comparisonReference.brain, "eyeball");
  assert.equal(comparisonReference.skin, "intestine");
  for (const id of organIds) {
    assert.notEqual(comparisonReference[id], id);
    assert.ok(organIds.includes(comparisonReference[id]));
    assert.equal(comparisonIllustrations[id], comparisonReference[id]);
    await access(new URL(`../public/anatomy/${id}/compare.webp`, import.meta.url));
  }
  for (const { code } of locales) {
    const sequences = organIds.map((id) => getFunctionFlow(code, id));
    assert.equal(new Set(sequences.map((steps) => steps.join("|"))).size, organIds.length, code);
    for (const steps of sequences) assert.equal(new Set(steps).size, 3, code);
  }
});

test("invalid learner storage cannot introduce unknown or duplicated favorite organs", async () => {
  const { parseLearner } = await import("../app/lib/learner.ts");
  assert.deepEqual(parseLearner("broken"), { name: "", favorites: [] });
  assert.deepEqual(parseLearner('{"name":"  小明  ","favorites":["brain","brain","unknown","heart",1]}'),
    { name: "小明", favorites: ["heart", "brain"] });
});

test("structure mistakes are queued once for the next local day and cleared by a successful review", async () => {
  const { parseReviews, startOfReviewDay, updateReviews } = await import("../app/lib/structure-review.ts");
  const night = new Date(2026, 11, 1, 23, 58);
  const morning = new Date(2026, 11, 2, 8, 30);
  const missed = updateReviews([], "heart", "mitral", false, false, night);
  assert.deepEqual(missed, [{ organId: "heart", structureId: "mitral", due: new Date(2026, 11, 2).getTime() }]);
  assert.ok(missed[0].due > startOfReviewDay(night));
  assert.equal(updateReviews(missed, "heart", "mitral", false, false, morning), missed);
  assert.equal(updateReviews(missed, "heart", "mitral", true, true, night), missed);
  assert.equal(updateReviews(missed, "heart", "mitral", true, false, morning), missed);
  assert.equal(updateReviews(missed, "heart", "mitral", false, true, morning)[0].due, startOfReviewDay(morning, 1));
  assert.deepEqual(updateReviews(missed, "heart", "mitral", true, true, morning), []);
  assert.deepEqual(parseReviews(JSON.stringify([...missed, ...missed, { ...missed[0], organId: "lungs" }])), missed);
});

test("map and pathway mistakes stay queued until their scheduled review is answered correctly", async () => {
  const { parsePracticeReviews, updatePracticeReviews } = await import("../app/lib/practice-review.ts");
  const { startOfReviewDay } = await import("../app/lib/structure-review.ts");
  const now = new Date(2026, 11, 1, 18);
  const nextDay = new Date(2026, 11, 2, 8);
  const map = { kind: "map", id: "kidneys" };
  const pathway = { kind: "pathway", id: "digestion" };
  const queued = updatePracticeReviews(updatePracticeReviews([], map, false, false, now), pathway, false, false, now);
  assert.deepEqual(queued, [map, pathway].map((item) => ({ ...item, due: startOfReviewDay(nextDay) })));
  assert.equal(updatePracticeReviews(queued, map, false, false, nextDay), queued);
  assert.equal(updatePracticeReviews(queued, map, true, false, nextDay), queued);
  assert.equal(updatePracticeReviews(queued, map, true, true, now), queued);
  assert.deepEqual(updatePracticeReviews(queued, pathway, true, true, nextDay), [queued[0]]);
  assert.deepEqual(updatePracticeReviews(queued, map, false, true, nextDay), [queued[1], { ...map, due: startOfReviewDay(nextDay, 1) }]);
  assert.deepEqual(parsePracticeReviews(JSON.stringify([...queued, ...queued, { ...map, id: "bad", due: 3 }, { ...pathway, due: Number.MAX_VALUE }])), queued);
});

test("today’s review mixes available question types and shows at most five due items", async () => {
  const { pickDailyReviews } = await import("../app/lib/practice-review.ts");
  const structures = Array.from({ length: 6 }, (_, i) => ({ kind: "structure", organId: "heart", structureId: String(i), due: 9 }));
  const map = { kind: "map", id: "kidneys", due: 10 };
  const pathway = { kind: "pathway", id: "digestion", due: 10 };
  const future = { kind: "map", id: "lungs", due: 11 };
  assert.deepEqual(pickDailyReviews([...structures, map, pathway, future], 10), [structures[0], map, pathway, structures[1], structures[2]]);
  assert.deepEqual(pickDailyReviews([future], 10), []);
});

test("review and system routes reopen only known structures and activities", async () => {
  const { pathwayIds } = await import("../app/i18n/pathways.ts");
  assert.equal(readStudyLocation("?organ=heart&review=left-atrium").reviewId, "left-atrium");
  assert.equal(readStudyLocation("?organ=lungs&review=left-atrium").reviewId, null);
  assert.equal(readStudyLocation("?view=lessons&review=left-atrium").reviewId, null);
  for (const id of pathwayIds) {
    assert.equal(readStudyLocation(`?view=systems&system=${id}`).systemView, id);
  }
  assert.equal(readStudyLocation("?view=systems&system=map").systemView, "map");
  assert.equal(readStudyLocation("?view=systems&system=unsupported").systemView, null);
  assert.equal(readStudyLocation("?view=systems&system=map&review=kidneys").mapReviewId, "kidneys");
  assert.equal(readStudyLocation("?view=systems&system=map&review=unknown").mapReviewId, null);
  assert.equal(readStudyLocation("?view=systems&system=digestion&review=order").pathwayReview, true);
  assert.equal(readStudyLocation("?view=systems&system=lung-atlas&review=order").pathwayReview, false);
});

test("all system pathway lessons have valid organ links, orderings, and matching narration languages", async () => {
  const { organIds } = await import("../app/lib/anatomy-data.ts");
  const {
    getPathway,
    isPathwayId,
    pathwayFeedbackNarration,
    pathwayIds,
    pathwayQuizNarration,
    pathwayStopNarration,
  } = await import("../app/i18n/pathways.ts");

  assert.equal(isPathwayId("digestion"), true);
  assert.equal(isPathwayId("unknown"), false);

  for (const id of pathwayIds) {
    for (const locale of ["zh", "en", "ja"]) {
      const pathway = getPathway(id, locale);
      const expectedLang = locale === "zh" ? "zh-CN" : "en-US";
      assert.equal(pathway.speechLang, expectedLang, `${id}:${locale}`);
      assert.equal(pathway.stops.length, 4, `${id}:${locale}`);
      assert.ok(pathway.title.trim() && pathway.intro.trim() && pathway.routeLabel.trim(), `${id}:${locale}`);
      assert.ok(pathway.quiz.trim() && pathway.prompt.trim() && pathway.tryAgain.trim() && pathway.source.trim(), `${id}:${locale}`);
      assert.deepEqual([...pathway.choices].sort((a, b) => a - b), [0, 1, 2, 3], `${id}:${locale}`);
      assert.deepEqual([...pathway.order].sort((a, b) => a - b), [0, 1, 2, 3], `${id}:${locale}`);

      const legendPhases = new Set(pathway.legend.map((item) => item.phase));
      for (const [index, stop] of pathway.stops.entries()) {
        assert.ok(stop.name.trim() && stop.detail.trim(), `${id}:${locale}:${index}`);
        assert.ok(legendPhases.has(stop.phase), `${id}:${locale}:${index}`);
        if (stop.organ !== null) assert.ok(organIds.includes(stop.organ), `${id}:${stop.organ}`);
        const stopAudio = pathwayStopNarration(id, locale, index);
        assert.equal(stopAudio.lang, expectedLang);
        assert.ok(stopAudio.text.includes(stop.name) && stopAudio.text.includes(stop.detail));
      }

      const quizAudio = pathwayQuizNarration(id, locale);
      const correctAudio = pathwayFeedbackNarration(id, locale, true);
      const wrongAudio = pathwayFeedbackNarration(id, locale, false);
      const reviewWrongAudio = pathwayFeedbackNarration(id, locale, false, true);
      assert.equal(quizAudio.lang, expectedLang);
      assert.equal(correctAudio.lang, expectedLang);
      assert.equal(wrongAudio.lang, expectedLang);
      assert.equal(reviewWrongAudio.lang, expectedLang);
      assert.ok(quizAudio.text.includes(pathway.prompt));
      assert.ok(wrongAudio.text.includes(pathway.tryAgain));
      assert.ok(!reviewWrongAudio.text.includes("再试一次") && !reviewWrongAudio.text.includes("try again"));
      assert.ok(reviewWrongAudio.text.includes(pathway.correctOrder));
      for (const stop of pathway.stops) {
        assert.ok(wrongAudio.text.includes(stop.name));
        assert.ok(reviewWrongAudio.text.includes(stop.name));
      }
    }
  }
});

test("pathway progress restores valid steps and partial answers, and rejects corrupt records", async () => {
  const { getPathway, pathwayIds } = await import("../app/i18n/pathways.ts");
  const { parsePathwayProgress, pathwayQuizResult } = await import("../app/lib/pathway-progress.ts");
  for (const id of pathwayIds) {
    const { order, stops } = getPathway(id, "en");
    const partial = { step: 2, answers: order.slice(0, 2), completed: false };
    const correct = { ...partial, answers: order };
    const retry = { ...partial, answers: [], completed: true };
    const wrong = { ...partial, answers: [...order].reverse() };
    const restore = (progress) => parsePathwayProgress(id, JSON.stringify(progress));
    assert.deepEqual(restore(partial), partial);
    assert.deepEqual(restore(correct), { ...correct, completed: true });
    assert.deepEqual(restore(retry), retry);
    assert.deepEqual(restore(wrong), wrong);
    assert.equal(pathwayQuizResult(order, partial.answers), null);
    assert.equal(pathwayQuizResult(order, correct.answers), true);
    assert.equal(pathwayQuizResult(order, wrong.answers), false);
    assert.equal(restore({ ...partial, step: stops.length }), null);
    assert.equal(restore({ ...partial, answers: [0, 0] }), null);
    assert.equal(restore({ ...partial, answers: ["1"] }), null);
    assert.equal(restore({ ...partial, completed: "true" }), null);
    assert.equal(parsePathwayProgress(id, "broken"), null);
  }
});

test("body map question numbers do not reveal the right marker, and retry only includes missed organs", async () => {
  const { advanceBodyMapQuiz, bodyMapPoints, pickBodyMapMarker, startBodyMapQuiz } =
    await import("../app/lib/body-map-quiz.ts");
  const start = startBodyMapQuiz();
  assert.equal(new Set(start.questions).size, Object.keys(bodyMapPoints).length);
  assert.equal(new Set(Object.values(bodyMapPoints).map(({ number }) => number)).size, start.questions.length);
  assert.ok(start.questions.every((id, index) => bodyMapPoints[id].number !== index + 1));

  let quiz = start;
  const misses = ["heart", "kidneys"];
  for (const target of start.questions) {
    if (misses.includes(target)) {
      quiz = pickBodyMapMarker(quiz, "brain");
      assert.equal(advanceBodyMapQuiz(quiz), quiz);
      quiz = pickBodyMapMarker(quiz, "lungs");
    }
    quiz = pickBodyMapMarker(quiz, target);
    assert.equal(pickBodyMapMarker(quiz, "liver"), quiz);
    quiz = advanceBodyMapQuiz(quiz);
  }
  assert.equal(quiz.index, quiz.questions.length);
  assert.deepEqual(quiz.missed, misses);
  assert.equal(pickBodyMapMarker(quiz, "heart"), quiz);
  assert.equal(advanceBodyMapQuiz(quiz), quiz);
  const retry = startBodyMapQuiz(quiz.missed);
  assert.deepEqual(retry, { questions: misses, index: 0, picked: null, missed: [] });
  assert.equal(bodyMapPoints[retry.questions[1]].side, "back");
});

test("body map progress and the most recent result survive independently", async () => {
  const { advanceBodyMapQuiz, pickBodyMapMarker } = await import("../app/lib/body-map-quiz.ts");
  const { openBodyMapQuiz, parseBodyMapPractice, updateBodyMapQuiz } = await import("../app/lib/body-map-progress.ts");
  const restore = (value) => parseBodyMapPractice(JSON.stringify(value));
  const answer = (state, id) => updateBodyMapQuiz(state, (quiz) => pickBodyMapMarker(quiz, id));

  let practice = openBodyMapQuiz(parseBodyMapPractice(null), ["heart", "kidneys"]);
  practice = answer(answer(practice, "brain"), "heart");
  assert.deepEqual(restore(practice), practice);
  assert.deepEqual(practice.active.quiz.missed, ["heart"]);
  assert.equal(practice.active.quiz.picked, "heart");

  practice = updateBodyMapQuiz(practice, advanceBodyMapQuiz);
  practice = { ...practice, active: { ...practice.active, side: "back" } };
  assert.deepEqual(restore(practice), practice);
  practice = updateBodyMapQuiz(answer(practice, "kidneys"), advanceBodyMapQuiz);
  assert.deepEqual(restore(practice), practice);
  assert.equal(practice.view, "result");
  assert.equal(practice.active, null);
  assert.equal(practice.result.quiz.questions.length - practice.result.quiz.missed.length, 1);

  const retry = openBodyMapQuiz(practice, practice.result.quiz.missed);
  assert.deepEqual(retry.active.quiz.questions, ["heart"]);
  assert.deepEqual(retry.result, practice.result);
  const paused = restore({ ...retry, view: "browse" });
  assert.deepEqual(openBodyMapQuiz(paused), retry);
  assert.deepEqual(openBodyMapQuiz({ ...paused, view: "result" }), retry);
  assert.deepEqual(restore({ ...retry, active: { ...retry.active, side: "unknown" } }),
    { view: "browse", active: null, result: practice.result });
  assert.deepEqual(restore({ ...retry, result: retry.active }), { ...retry, result: null });

  const invalidQuiz = { ...retry.active.quiz, missed: ["heart"] };
  assert.equal(restore({ ...retry, active: { ...retry.active, quiz: invalidQuiz } }).active, null);
});
