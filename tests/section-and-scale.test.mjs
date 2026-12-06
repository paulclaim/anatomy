import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OrganComparison } from "../app/components/OrganComparison.tsx";
import { getDictionary } from "../app/i18n/dictionaries.ts";
import { buildOrgans, indexOrgans } from "../app/i18n/merge.ts";
import { getViewerCopy } from "../app/i18n/viewer.ts";
import { organIds, structureById } from "../app/lib/anatomy-data.ts";
import { computeScaleComparison, FIST_REFERENCE_CM, ORGAN_SCALES } from "../app/lib/organ-scale.ts";
import {
  constantToDepth,
  defaultAxisForSection,
  depthToConstant,
  normalForAxis,
  normalizedSectionConstant,
  projectedRadius,
} from "../app/lib/section-math.ts";

test("section-math resolves default axes, preserves custom tilted normals, and bounds slice travel", () => {
  assert.equal(defaultAxisForSection(undefined), "coronal");
  assert.equal(defaultAxisForSection(structureById["spinal-cord"].section), "sagittal");
  assert.equal(defaultAxisForSection({ normal: [0, -1, 0], constant: 0 }), "axial");

  const spinalSection = structureById["spinal-cord"].section;
  const sagittalNormal = normalForAxis("sagittal", spinalSection);
  assert.ok(Math.abs(Math.hypot(...sagittalNormal) - 1) < 1e-6);
  assert.ok(sagittalNormal[0] < 0 && sagittalNormal[2] < 0);
  assert.deepEqual(normalForAxis("coronal", spinalSection), [0, 0, -1]);
  assert.deepEqual(normalForAxis("axial", spinalSection), [0, -1, 0]);

  const normalizedConst = normalizedSectionConstant(spinalSection);
  assert.ok(Math.abs(normalizedConst - spinalSection.constant / Math.hypot(...spinalSection.normal)) < 1e-6);

  const slimBox = [0.35, 1.9, 0.3];
  const radius = projectedRadius(slimBox, sagittalNormal);
  const c0 = depthToConstant(0, slimBox, sagittalNormal);
  const c50 = depthToConstant(50, slimBox, sagittalNormal);
  const c100 = depthToConstant(100, slimBox, sagittalNormal);

  assert.ok(c0 > radius);
  assert.ok(c0 > c50 && c50 > c100);
  assert.ok(c100 > -radius && c100 < 0);

  for (const depth of [0, 25, 50, 75, 100]) {
    const constant = depthToConstant(depth, slimBox, sagittalNormal);
    assert.equal(constantToDepth(constant, slimBox, sagittalNormal), depth);
  }

  const defaultDepth = constantToDepth(0, [1.5, 1.5, 1.5], [0, 0, -1], [15, 85]);
  assert.ok(defaultDepth >= 50 && defaultDepth <= 58);
});

test("organ-scale covers every organ with true linear ratios, fist toggle, and magnifier flags", () => {
  assert.deepEqual(Object.keys(ORGAN_SCALES).sort(), [...organIds].sort());
  for (const id of organIds) {
    assert.ok(ORGAN_SCALES[id].cm > 0, `${id} scale must be positive`);
  }

  const heartBrain = computeScaleComparison("heart", "brain", true);
  assert.equal(heartBrain.maxCm, ORGAN_SCALES.brain.cm);
  assert.equal(heartBrain.primary.needsMagnifier, false);
  assert.equal(heartBrain.reference.needsMagnifier, false);

  const smallWithFist = computeScaleComparison("eyeball", "thyroid", true);
  assert.equal(smallWithFist.maxCm, FIST_REFERENCE_CM);
  const smallWithoutFist = computeScaleComparison("eyeball", "thyroid", false);
  assert.equal(smallWithoutFist.maxCm, ORGAN_SCALES.thyroid.cm);

  const extreme = computeScaleComparison("eyeball", "skeleton", true);
  assert.equal(extreme.maxCm, ORGAN_SCALES.skeleton.cm);
  assert.ok(Math.abs(extreme.primary.ratio - ORGAN_SCALES.eyeball.cm / ORGAN_SCALES.skeleton.cm) < 1e-6);
  assert.equal(extreme.primary.needsMagnifier, true);
  assert.equal(extreme.fist.needsMagnifier, true);
  assert.equal(extreme.reference.needsMagnifier, false);
  assert.equal(extreme.barCm, 50);

  const special = computeScaleComparison("intestine", "skin", false);
  assert.deepEqual(special.specialNotes, ["coiled-intestine", "spread-skin"]);
});

test("viewer section copy supports zh/en fallback and OrganComparison renders true-scale stage", async () => {
  const zhViewer = getViewerCopy("zh");
  const enViewer = getViewerCopy("en");
  assert.equal(zhViewer.axisCoronal, "冠状");
  assert.equal(enViewer.axisCoronal, "Coronal");
  assert.deepEqual(getViewerCopy("ja"), enViewer);

  const zhDict = await getDictionary("zh");
  const zhById = indexOrgans(buildOrgans(zhDict.organs));
  const extremeHtml = renderToStaticMarkup(
    React.createElement(OrganComparison, {
      organ: zhById.eyeball,
      reference: zhById.skeleton,
      options: Object.values(zhById),
      locale: "zh",
      hasComparisonIllustration: false,
      comparisonTitle: "眼 对比 骨骼",
      t: zhDict.ui,
    }),
  );
  assert.match(extremeHtml, /true-scale-stage/);
  assert.match(extremeHtml, /成人拳头/);
  assert.match(extremeHtml, /放大预览/);
  assert.doesNotMatch(extremeHtml, /comparison-view-tabs/);

  const pairedHtml = renderToStaticMarkup(
    React.createElement(OrganComparison, {
      organ: zhById.intestine,
      reference: zhById.skin,
      locale: "zh",
      hasComparisonIllustration: true,
      comparisonTitle: "肠 对比 皮肤",
      t: zhDict.ui,
    }),
  );
  assert.match(pairedHtml, /comparison-view-tabs/);
  assert.match(pairedHtml, /真实比例/);
  assert.match(pairedHtml, /艺术合图/);
  assert.match(pairedHtml, /盘曲状态/);
  assert.match(pairedHtml, /局部显微组织块/);
});
