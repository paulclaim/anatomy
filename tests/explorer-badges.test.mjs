import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { organIds } from "../app/lib/anatomy-data.ts";
import { pathwayIds } from "../app/i18n/pathways.ts";
import {
  computeExplorerPassport,
  EXPLORER_SQUADS,
  LAB_IDS,
  pickCuriosityMission,
  RANK_THRESHOLDS,
} from "../app/lib/explorer-badges.ts";
import {
  buildMissionText,
  getExplorerPassportCopy,
  missionNarration,
} from "../app/i18n/explorer-passport.ts";
import { format } from "../app/i18n/types.ts";

const doneLesson = (score = 2) => ({ step: 3, question: 2, picked: null, score });
const partialLesson = { step: 3, question: 1, picked: "heart", score: 1 };

test("EXPLORER_SQUADS partitions all 18 organIds cleanly with no gaps or overlaps", () => {
  assert.equal(EXPLORER_SQUADS.length, 5);
  const expectedMembership = {
    "power-pump": ["heart", "lungs"],
    "super-command": ["brain", "spinal-cord", "eyeball", "ear", "skin"],
    "food-factory": ["stomach", "liver", "gallbladder", "pancreas", "intestine"],
    "mighty-movers": ["skeleton", "muscles"],
    "clean-guardians": ["kidneys", "bladder", "spleen", "thyroid"],
  };

  const allMembers = [];
  for (const squad of EXPLORER_SQUADS) {
    assert.deepEqual([...squad.organs], expectedMembership[squad.id]);
    allMembers.push(...squad.organs);
  }

  assert.equal(allMembers.length, organIds.length);
  assert.equal(new Set(allMembers).size, organIds.length);
  assert.deepEqual([...allMembers].sort(), [...organIds].sort());
});

test("computeExplorerPassport derives lit stickers, squad unlocks, stars, and rank transitions", () => {
  const empty = computeExplorerPassport({}, {});
  assert.deepEqual(empty.completedOrgans, []);
  assert.equal(empty.completedCount, 0);
  assert.equal(empty.totalOrgans, 18);
  assert.equal(empty.completedPathwaysCount, 0);
  assert.equal(empty.totalPathways, pathwayIds.length);
  assert.equal(empty.unlockedSquadsCount, 0);
  assert.equal(empty.totalStars, 0);
  assert.equal(empty.rankIndex, 0);
  assert.equal(empty.nextRankStars, RANK_THRESHOLDS[1]);

  // Partial lesson (question < 2) must not light up a sticker.
  const onlyHeartLit = computeExplorerPassport(
    { heart: doneLesson(), lungs: partialLesson },
    { circulation: { step: 3, answers: [1, 2, 3, 0], completed: false } },
  );
  assert.deepEqual(onlyHeartLit.completedOrgans, ["heart"]);
  assert.equal(onlyHeartLit.completedPathwaysCount, 0);
  assert.equal(onlyHeartLit.unlockedSquadsCount, 0);
  assert.equal(onlyHeartLit.totalStars, 1);
  assert.equal(onlyHeartLit.rankIndex, 0);

  // Completing power-pump (heart + lungs) unlocks squad 1 -> 2 organs + 1 squad = 3 stars -> rank 1.
  const detective = computeExplorerPassport(
    { heart: doneLesson(1), lungs: doneLesson(2) },
    {},
  );
  const powerPump = detective.squads.find((s) => s.id === "power-pump");
  assert.deepEqual(powerPump, {
    id: "power-pump",
    organs: ["heart", "lungs"],
    accent: powerPump.accent,
    doneCount: 2,
    totalCount: 2,
    unlocked: true,
  });
  assert.equal(detective.unlockedSquadsCount, 1);
  assert.equal(detective.totalStars, 3);
  assert.equal(detective.rankIndex, 1);
  assert.equal(detective.nextRankStars, RANK_THRESHOLDS[2]);

  // Completing 3 squads (9 organs + 3 squads = 12 stars) reaches rank 2.
  const captainOrgans = Object.fromEntries(
    [
      "heart", "lungs",
      "brain", "spinal-cord", "eyeball", "ear", "skin",
      "skeleton", "muscles",
    ].map((id) => [id, doneLesson()]),
  );
  const captain = computeExplorerPassport(captainOrgans, {});
  assert.equal(captain.unlockedSquadsCount, 3);
  assert.equal(captain.totalStars, 12);
  assert.equal(captain.rankIndex, 2);
  assert.equal(captain.nextRankStars, RANK_THRESHOLDS[3]);

  // Completing all 18 organs and all pathways hits max stars and rank 3.
  const allOrgans = Object.fromEntries(organIds.map((id) => [id, doneLesson()]));
  const allPathways = Object.fromEntries(
    pathwayIds.map((id) => [id, { step: 3, answers: [0, 1, 2, 3], completed: true }]),
  );
  const master = computeExplorerPassport(allOrgans, allPathways);
  assert.equal(master.completedCount, 18);
  assert.equal(master.completedPathwaysCount, pathwayIds.length);
  assert.equal(master.unlockedSquadsCount, 5);
  assert.equal(master.totalStars, 18 + pathwayIds.length + 5);
  assert.equal(master.maxStars, 32);
  assert.equal(master.rankIndex, 3);
  assert.equal(master.nextRankStars, null);
});

test("pickCuriosityMission prioritizes uncompleted organs with interactive labs and falls back cleanly", () => {
  assert.deepEqual(pickCuriosityMission([]), {
    organId: "heart",
    labId: "heartbeat",
    allCompleted: false,
  });

  assert.deepEqual(pickCuriosityMission(["heart"]), {
    organId: "eyeball",
    labId: "pupil",
    allCompleted: false,
  });

  assert.deepEqual(pickCuriosityMission(["heart", "eyeball", "ear"]), {
    organId: "lungs",
    labId: "lung-atlas",
    allCompleted: false,
  });

  assert.deepEqual(pickCuriosityMission(["heart", "eyeball", "ear", "lungs"]), {
    organId: "skeleton",
    labId: "elbow",
    allCompleted: false,
  });

  assert.deepEqual(pickCuriosityMission(["heart", "eyeball", "ear", "lungs", "skeleton"]), {
    organId: "muscles",
    labId: "elbow",
    allCompleted: false,
  });

  // Once all 6 lab-linked organs are completed, recommends remaining uncompleted organs.
  const afterLabs = pickCuriosityMission(["heart", "eyeball", "ear", "lungs", "skeleton", "muscles"]);
  assert.equal(afterLabs.organId, "brain");
  assert.equal(afterLabs.labId, null);
  assert.equal(afterLabs.allCompleted, false);

  // When all 18 organs are completed, recommends revisiting favorite organ.
  assert.deepEqual(pickCuriosityMission(organIds), {
    organId: "heart",
    labId: "heartbeat",
    allCompleted: true,
  });
});

test("explorer-passport i18n provides complete zh/en copy, fallback behavior, and valid mission narration", () => {
  for (const locale of ["zh", "en", "ja", "ar"]) {
    const copy = getExplorerPassportCopy(locale);
    const isZh = locale === "zh";
    assert.equal(copy.lang, isZh ? "zh" : "en");
    assert.equal(copy.speechLang, isZh ? "zh-CN" : "en-US");

    assert.equal(copy.ranks.length, 4);
    for (const rank of copy.ranks) {
      assert.ok(rank.title.trim().length > 0);
      assert.ok(rank.subtitle.trim().length > 0);
    }

    for (const squad of EXPLORER_SQUADS) {
      const entry = copy.squads[squad.id];
      assert.ok(entry.name.trim().length > 0);
      assert.ok(entry.slogan.trim().length > 0);
    }

    assert.equal(copy.labs.length, LAB_IDS.length);
    assert.deepEqual(copy.labs.map((lab) => lab.id), [...LAB_IDS]);
    for (const lab of copy.labs) {
      assert.ok(organIds.includes(lab.organId));
      assert.ok(lab.title.trim().length > 0);
      assert.ok(lab.tagline.trim().length > 0);
      assert.ok(lab.badge.trim().length > 0);
      assert.ok(lab.cta.trim().length > 0);
    }

    for (const organId of organIds) {
      assert.ok(copy.missionOrganNames[organId].trim().length > 0);
    }

    const celebrationTitle = format(copy.celebrationTitle, { organ: copy.missionOrganNames.heart });
    const celebrationBody = format(copy.celebrationBody, { organ: copy.missionOrganNames.heart });
    assert.ok(copy.celebrationBadge.trim().length > 0);
    assert.ok(celebrationTitle.length > 0 && !celebrationTitle.includes("{organ}"));
    assert.ok(celebrationBody.length > 0 && !celebrationBody.includes("{organ}"));

    for (const mission of [
      pickCuriosityMission([]),
      pickCuriosityMission(["heart", "eyeball", "ear", "lungs", "skeleton", "muscles"]),
      pickCuriosityMission(organIds),
    ]) {
      const text = buildMissionText(locale, mission);
      assert.ok(text.trim().length > 0);
      assert.ok(!text.includes("{organ}") && !text.includes("{lab}"));
      const narration = missionNarration(locale, text);
      assert.equal(narration.lang, copy.speechLang);
      assert.equal(narration.title, copy.missionTitle);
      assert.equal(narration.text, text);
    }
  }

  assert.deepEqual(
    getExplorerPassportCopy("zh").ranks.map((r) => r.title),
    ["好奇小萌新", "身体小侦探", "超级器官队长", "人体探险大师"],
  );
});

test("explorer-badges introduces no localStorage keys", async () => {
  const source = await readFile(new URL("../app/lib/explorer-badges.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /localStorage|sessionStorage/);
});
