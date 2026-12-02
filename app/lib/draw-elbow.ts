import { elbowDiagram, elbowGripPoint, type ElbowStructure } from "./elbow-motion";

const { joint, width, height, maxFlexion } = elbowDiagram;

function shape(context: CanvasRenderingContext2D, outline: string, fill: string | CanvasGradient, border: string, weight = 1.4) {
  const path = new Path2D(outline);
  context.fillStyle = fill;
  context.fill(path);
  context.strokeStyle = border;
  context.lineWidth = weight;
  context.stroke(path);
}

function line(context: CanvasRenderingContext2D, path: string, color: string, weight: number) {
  context.strokeStyle = color;
  context.lineWidth = weight;
  context.stroke(new Path2D(path));
}

function material(context: CanvasRenderingContext2D, start: number, end: number, light: string, shadow: string) {
  const gradient = context.createLinearGradient(start, 0, end, 0);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, shadow);
  return gradient;
}

export function drawElbow(context: CanvasRenderingContext2D, flexion: number, selected: ElbowStructure) {
  context.clearRect(0, 0, width, height);
  context.lineCap = "round";
  context.lineJoin = "round";
  const bend = flexion * Math.PI / 180;
  const contraction = flexion / maxFlexion;

  // Rotate the wrist and the two tendon attachments around the same elbow pivot.
  const armPoint = (x: number, y: number) => ({
    x: joint.x + x * Math.cos(bend) + y * Math.sin(bend),
    y: joint.y - x * Math.sin(bend) + y * Math.cos(bend),
  });
  const radius = armPoint(10, 24);
  const ulna = armPoint(-10, 7);

  context.save();
  context.strokeStyle = "#cdbbb0";
  context.lineWidth = 1.5;
  context.setLineDash([3, 6]);
  context.beginPath();
  context.arc(joint.x, joint.y, 154, Math.PI / 2 - maxFlexion * Math.PI / 180, Math.PI / 2);
  context.stroke();
  context.restore();

  shape(context, "M122 50 C138 23 175 25 190 43 C207 62 212 105 210 149 C205 183 201 207 185 229 C174 244 151 246 137 230 C120 209 113 181 111 151 C104 99 105 72 122 50 Z",
    material(context, 114, 211, "#ead5c7", "#f6dfcd"), "#c6a89b");

  context.save();
  context.translate(joint.x, joint.y);
  context.rotate(-bend);
  shape(context, "M-18 0 C-24 13 -26 28 -24 49 C-21 81 -13 98 -12 116 C-10 129 -11 139 -3 146 C3 151 14 147 20 141 C23 137 24 129 17 124 C13 119 10 115 12 105 C13 84 22 53 23 31 C25 13 20 2 13 -3 Z",
    material(context, -24, 22, "#ebc6b5", "#f8e3cd"), "#bb9185");
  const boneOutline = selected === "bones" ? "#66513c" : "#ae8c73";
  shape(context, "M-13 -6 C-22 -3 -21 6 -15 10 C-12 15 -14 22 -14 35 L-10 98 C-11 102 -11 107 -7 111 C-2 113 2 108 0 102 L-4 34 C-6 18 -3 10 -1 6 C2 -1 -6 -8 -13 -6 Z",
    material(context, -17, 1, "#fff6dc", "#dbc19d"), boneOutline);
  shape(context, "M6 13 C3 23 5 29 7 35 L7 93 C6 98 3 103 5 109 C8 114 16 113 18 108 C16 100 15 93 16 83 L17 35 C18 26 18 18 14 14 C11 11 8 11 6 13 Z",
    material(context, 6, 18, "#fff7df", "#dcc3a3"), boneOutline);
  line(context, "M-2 131 Q8 125 15 131 M1 138 Q10 132 18 137", "#a8776c", 1.2);
  context.restore();

  shape(context, "M156 51 C149 51 145 59 147 68 Q157 83 154 98 L153 180 Q154 196 148 204 C143 216 150 225 162 227 C176 227 186 219 182 209 Q173 195 174 180 L175 101 Q174 84 181 71 C185 62 177 51 170 50 Z",
    material(context, 145, 177, "#fff8e6", "#dfc4a1"), selected === "bones" ? "#66513c" : "#b3947b");

  const bicepsEnd = 180 - 30 * contraction;
  const bicepsEdge = 199 + 13 * contraction;
  const tricepsEnd = 176 + 19 * contraction;
  const tendonColor = selected === "tendons" ? "#98663b" : "#e2c29c";
  line(context, `M139 ${tricepsEnd - 9} Q138 198 ${ulna.x} ${ulna.y} M187 ${bicepsEnd - 5} Q196 ${bicepsEnd + 28} ${radius.x} ${radius.y}`,
    tendonColor, selected === "tendons" ? 5 : 3.5);

  shape(context, `M144 49 C120 55 116 91 120 121 C120 147 129 ${tricepsEnd - 16} 139 ${tricepsEnd} C149 ${tricepsEnd - 9} 153 143 150 117 C148 86 160 62 144 49 Z`,
    material(context, 119, 151, "#bd899b", "#805364"), selected === "triceps" ? "#613547" : "#885b6b", selected === "triceps" ? 2.8 : 1.4);
  line(context, `M139 60 C127 78 125 107 129 132 Q133 151 139 ${tricepsEnd - 13} M144 66 C137 91 136 105 139 126 Q142 143 141 ${tricepsEnd - 17}`,
    "#ead1d8", 1.35);
  shape(context, `M180 59 C197 65 ${bicepsEdge} 95 ${bicepsEdge} 119 C${bicepsEdge - 1} ${bicepsEnd - 9} 195 ${bicepsEnd - 3} 187 ${bicepsEnd} C176 ${bicepsEnd - 12} 168 145 173 115 C177 90 167 72 180 59 Z`,
    material(context, 174, bicepsEdge, "#d98974", "#a84743"), selected === "biceps" ? "#87332c" : "#9d5e55", selected === "biceps" ? 2.8 : 1.4);
  line(context, `M181 70 C187 85 ${bicepsEdge - 4} 108 187 ${bicepsEnd - 9} M179 82 C184 107 177 129 184 ${bicepsEnd - 12}`,
    "#f6c8b2", 1.45);

  context.beginPath();
  context.arc(joint.x, joint.y, selected === "joint" ? 12 : 8, 0, Math.PI * 2);
  context.fillStyle = "#f6e7ca";
  context.fill();
  context.lineWidth = selected === "joint" ? 3.5 : 1.8;
  context.strokeStyle = "#7b625a";
  context.stroke();

  const grip = elbowGripPoint(flexion);
  context.save();
  context.translate(grip.x + 6, grip.y + 3);
  line(context, "M39 -46 C64 -52 63 -19 41 -19", "#527b73", 5);
  shape(context, "M0 -54 L44 -54 L39 -6 Q37 1 22 1 Q8 1 6 -6 Z", material(context, 0, 44, "#9bc5b6", "#507e75"), "#406e66", 1.7);
  shape(context, "M0 -54 C0 -61 44 -61 44 -54 C44 -47 0 -47 0 -54 Z", "#e0eee0", "#406e66", 1.7);
  line(context, "M10 -43 L13 -10", "#e0eee096", 2.8);
  shape(context, "M-10 -15 Q-5 -22 3 -20 Q12 -18 11 -13 Q9 -11 4 -12 L-5 -9 Q-8 -9 -10 -15 Z", "#edbba5", "#a97a6b", 1.2);
  context.restore();
}
