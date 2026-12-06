import { DEFAULT_SECTION, type SectionPlane } from "./anatomy-data";

export type SectionAxis = "coronal" | "sagittal" | "axial";
export type Vec3Tuple = readonly [number, number, number];
export type SectionSnapshot = { enabled: boolean; axis: SectionAxis; depth: number };

const AXIS_NORMALS: Record<SectionAxis, [number, number, number]> = {
  coronal: [0, 0, -1],
  sagittal: [-1, 0, 0],
  axial: [0, -1, 0],
};

function normalizeVec3(normal: Vec3Tuple): [number, number, number] {
  const [nx, ny, nz] = normal;
  const len = Math.hypot(nx, ny, nz);
  if (len <= 1e-6) return [0, 0, -1];
  return [nx / len, ny / len, nz / len];
}

/** 根据剖面法线最大分量判定所属标准解剖轴。 */
export function defaultAxisForSection(section?: SectionPlane): SectionAxis {
  const [nx, ny, nz] = section?.normal ?? DEFAULT_SECTION.normal;
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);
  const az = Math.abs(nz);
  if (ax > ay && ax > az) return "sagittal";
  if (ay > ax && ay > az) return "axial";
  return "coronal";
}

/** 返回指定切面方向对应的单位法线；若为该器官的默认切面方向则保留预设倾角。 */
export function normalForAxis(axis: SectionAxis, organSection?: SectionPlane): [number, number, number] {
  if (organSection && defaultAxisForSection(organSection) === axis) {
    return normalizeVec3(organSection.normal);
  }
  return [...AXIS_NORMALS[axis]];
}

/** 将未归一化平面的 constant 同步按法线长度归一化，与 THREE.Plane.normalize() 一致。 */
export function normalizedSectionConstant(section: SectionPlane): number {
  const [nx, ny, nz] = section.normal;
  const len = Math.hypot(nx, ny, nz);
  return len > 1e-6 ? section.constant / len : section.constant;
}

/** 计算包围盒半尺寸在单位切面法线方向上的投影半跨度。 */
export function projectedRadius(halfExtents: Vec3Tuple, unitNormal: Vec3Tuple): number {
  const [hx, hy, hz] = halfExtents;
  const [nx, ny, nz] = unitNormal;
  return Math.max(0.15, Math.abs(nx) * hx + Math.abs(ny) * hy + Math.abs(nz) * hz);
}

/** 返回剖面 0%（表层）、100%（最深保留薄层）及彻底关闭时的平面常数。 */
export function sectionBounds(halfExtents: Vec3Tuple, unitNormal: Vec3Tuple) {
  const r = projectedRadius(halfExtents, unitNormal);
  return {
    start: r + 0.03,
    end: -r * 0.85,
    clear: Math.max(2.1, r + 0.2),
  };
}

/** 将 0–100 的剖切深度百分比映射为 pivot 空间下的平面 constant。 */
export function depthToConstant(depth: number, halfExtents: Vec3Tuple, unitNormal: Vec3Tuple): number {
  const clamped = Math.min(100, Math.max(0, depth));
  const { start, end } = sectionBounds(halfExtents, unitNormal);
  return start + (end - start) * (clamped / 100);
}

/** 将平面 constant 反向映射为 0–100 整数深度百分比。 */
export function constantToDepth(
  constant: number,
  halfExtents: Vec3Tuple,
  unitNormal: Vec3Tuple,
  clampRange: readonly [number, number] = [0, 100],
): number {
  const { start, end } = sectionBounds(halfExtents, unitNormal);
  const span = end - start;
  if (Math.abs(span) <= 1e-6) return 50;
  const raw = Math.round(((constant - start) / span) * 100);
  return Math.min(clampRange[1], Math.max(clampRange[0], raw));
}
