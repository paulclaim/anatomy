export const elbowDiagram = {
  width: 440,
  height: 392,
  joint: { x: 166, y: 218 },
  forearmLength: 122,
  maxFlexion: 125,
} as const;

export const elbowStructures = ["joint", "bones", "biceps", "triceps", "tendons"] as const;
export type ElbowStructure = typeof elbowStructures[number];

export function elbowDragAngle(x: number, y: number) {
  return Math.atan2(x - elbowDiagram.joint.x, y - elbowDiagram.joint.y) * 180 / Math.PI;
}

export function elbowPointerAngle(x: number, y: number, minRadius = 12): number | null {
  const dx = x - elbowDiagram.joint.x;
  const dy = y - elbowDiagram.joint.y;
  if (Math.hypot(dx, dy) < minRadius) return null;
  return elbowDragAngle(x, y);
}

export function elbowGripPoint(flexion: number) {
  const bend = flexion * Math.PI / 180;
  return {
    x: elbowDiagram.joint.x + 13 * Math.cos(bend) + 132 * Math.sin(bend),
    y: elbowDiagram.joint.y - 13 * Math.sin(bend) + 132 * Math.cos(bend),
  };
}

export function moveElbowFlexion(flexion: number, previousPointer: number, currentPointer: number) {
  const delta = (currentPointer - previousPointer + 540) % 360 - 180;
  return Math.min(elbowDiagram.maxFlexion, Math.max(0, flexion + delta));
}
