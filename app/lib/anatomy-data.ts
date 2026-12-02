// STRUCTURE ONLY — no translatable prose lives here.
// Every organ and hotspot is identified by a stable id plus its Terminologia
// Anatomica (TA2) Latin term, which is the canonical key locale files translate
// against. Positions, colours, and model paths are locale-independent.

export type OrganId =
  | "heart"
  | "brain"
  | "lungs"
  | "liver"
  | "kidneys"
  | "eyeball"
  | "intestine"
  | "pancreas"
  | "skin"
  | "stomach"
  | "ear"
  | "bladder"
  | "spleen";

export type HotspotStructure = {
  id: string;
  /** Terminologia Anatomica term — the canonical identity across all locales. */
  ta: string;
  /** Omit for structures taught on a section diagram only. */
  position?: [number, number, number];
  /** Location on the diagram as percentages, measured from top left. */
  diagram?: [number, number];
  color: string;
};

export type OrganStructure = {
  id: OrganId;
  model: string;
  icon: string;
  accent: string;
  /** Whether `/anatomy/<id>/*.webp` illustrations exist. */
  illustrated: boolean;
  /** Latin binomial — intentionally identical in every locale. */
  scientificName: string;
  /** Optional open-license 3D model attribution shown in the viewer caption. */
  modelCredit?: { label: string; url: string };
  hotspots: HotspotStructure[];
};

export const organStructures: OrganStructure[] = [
  {
    id: "heart",
    model: "/models/heart.glb",
    icon: "♥",
    accent: "#ee7c6a",
    illustrated: true,
    scientificName: "Cor",
    hotspots: [
      { id: "aorta", ta: "Aorta", position: [0.25, 1.49, 0.13], diagram: [55, 22], color: "#ee7c6a" },
      { id: "left-atrium", ta: "Atrium sinistrum", diagram: [73, 45], color: "#f2a33b" },
      { id: "right-atrium", ta: "Atrium dextrum", diagram: [33, 45], color: "#6393d8" },
      { id: "left-ventricle", ta: "Ventriculus sinister", diagram: [68, 72], color: "#f2a33b" },
      { id: "right-ventricle", ta: "Ventriculus dexter", diagram: [42, 68], color: "#ee7c6a" },
      { id: "mitral", ta: "Valva atrioventricularis sinistra", diagram: [70, 56], color: "#d89bc4" },
    ],
  },
  {
    id: "brain",
    model: "/models/brain.glb",
    icon: "◉",
    accent: "#c58696",
    illustrated: true,
    scientificName: "Encephalon",
    hotspots: [
      { id: "frontal", ta: "Lobus frontalis", position: [-0.7, 0.65, 0.8], color: "#ee7c6a" },
      { id: "parietal", ta: "Lobus parietalis", position: [0.15, 1.1, 0.65], color: "#f2a33b" },
      { id: "temporal", ta: "Lobus temporalis", position: [0.75, -0.1, 0.82], color: "#6393d8" },
      { id: "cerebellum", ta: "Cerebellum", position: [0.72, -0.9, 0.55], color: "#d89bc4" },
    ],
  },
  {
    id: "lungs",
    model: "/models/lungs.glb",
    icon: "◍",
    accent: "#dd8f8b",
    illustrated: true,
    scientificName: "Pulmones",
    hotspots: [
      { id: "trachea", ta: "Trachea", position: [0, 1.6, 0.2], color: "#6393d8" },
      { id: "right-lung", ta: "Pulmo dexter", position: [-1.2, 0.1, 0.7], color: "#ee7c6a" },
      { id: "left-lung", ta: "Pulmo sinister", position: [1.2, 0.1, 0.7], color: "#f2a33b" },
      { id: "bronchus", ta: "Bronchus principalis", position: [-0.03, 0.3, 0.35], color: "#d89bc4" },
      { id: "base", ta: "Basis pulmonis", position: [-1.14, -1.2, 1], color: "#7fa88a" },
    ],
  },
  {
    id: "liver",
    model: "/models/liver.glb",
    icon: "≈",
    accent: "#b86858",
    illustrated: true,
    scientificName: "Hepar",
    hotspots: [
      { id: "right-lobe", ta: "Lobus hepatis dexter", position: [-0.75, 0.35, 0.75], color: "#ee7c6a" },
      { id: "left-lobe", ta: "Lobus hepatis sinister", position: [0.85, 0.25, 0.75], color: "#f2a33b" },
      { id: "portal", ta: "Vena portae hepatis", position: [0.1, -0.3, 0.82], color: "#6393d8" },
    ],
  },
  {
    id: "kidneys",
    model: "/models/kidneys.glb",
    icon: "∞",
    accent: "#c96963",
    illustrated: true,
    scientificName: "Renes",
    hotspots: [
      { id: "cortex", ta: "Cortex renalis", position: [-0.9, 0.55, 0.7], color: "#ee7c6a" },
      { id: "medulla", ta: "Medulla renalis", position: [0.85, 0.2, 0.7], color: "#f2a33b" },
      { id: "ureter", ta: "Ureter", position: [0.4, -1.1, 0.5], color: "#6393d8" },
    ],
  },
  {
    id: "eyeball",
    model: "/models/eyeball.glb",
    icon: "⊙",
    accent: "#7294b9",
    illustrated: true,
    scientificName: "Oculus",
    hotspots: [
      { id: "cornea", ta: "Cornea", position: [-0.94, 0.05, 1.47], color: "#6393d8" },
      { id: "iris", ta: "Iris", position: [-1.22, -0.53, 1.15], color: "#f2a33b" },
      { id: "optic", ta: "Nervus opticus", position: [1.61, -0.18, 0.54], color: "#d89bc4" },
    ],
  },
  {
    id: "intestine",
    model: "/models/intestine.glb",
    icon: "§",
    accent: "#d78b77",
    illustrated: true,
    scientificName: "Intestinum",
    hotspots: [
      { id: "duodenum", ta: "Duodenum", position: [0.6, 0.8, 0.75], color: "#f2a33b" },
      { id: "jejunum", ta: "Jejunum", position: [-0.45, 0.1, 0.82], color: "#ee7c6a" },
      { id: "colon", ta: "Colon", position: [0.75, -0.55, 0.72], color: "#6393d8" },
    ],
  },
  {
    id: "pancreas",
    model: "/models/pancreas.glb",
    icon: "◈",
    accent: "#c69a5e",
    illustrated: true,
    scientificName: "Pancreas",
    hotspots: [
      { id: "head", ta: "Caput pancreatis", position: [-1.32, -0.36, 0.55], color: "#ee7c6a" },
      { id: "body", ta: "Corpus pancreatis", position: [0.05, 0.25, 0.45], color: "#f2a33b" },
      { id: "tail", ta: "Cauda pancreatis", position: [1.55, 0.3, 0.35], color: "#6393d8" },
      { id: "duct", ta: "Ductus pancreaticus", position: [-0.61, 0.39, 0.5], color: "#d89bc4" },
    ],
  },
  {
    id: "skin",
    model: "/models/skin.glb",
    icon: "▦",
    accent: "#c99277",
    illustrated: true,
    scientificName: "Integumentum",
    hotspots: [
      { id: "epidermis", ta: "Epidermis", position: [-0.05, 0.88, 1.4], color: "#ee7c6a" },
      { id: "dermis", ta: "Dermis", position: [0.29, 0.05, 1.4], color: "#f2a33b" },
      { id: "hypodermis", ta: "Tela subcutanea", position: [-0.39, -1.15, 1.4], color: "#6393d8" },
      { id: "follicle", ta: "Folliculus pili", position: [0.89, -0.44, 1.4], color: "#d89bc4" },
    ],
  },
  {
    id: "stomach",
    model: "/models/stomach.glb",
    icon: "◔",
    accent: "#d98272",
    illustrated: true,
    scientificName: "Gaster",
    modelCredit: { label: "3D · BodyParts3D / OrganUI (CC BY-SA 2.1 JP)", url: "https://github.com/organui/stomach-3d" },
    hotspots: [
      { id: "cardia", ta: "Cardia", position: [-0.28, 0.72, 0.2], color: "#ee7c6a" },
      { id: "fundus", ta: "Fundus gastricus", position: [0.85, 0.45, 0.51], color: "#f2a33b" },
      { id: "body", ta: "Corpus gastricum", position: [0.42, -0.22, 0.82], color: "#6393d8" },
      { id: "pylorus", ta: "Pylorus", position: [-0.62, -0.75, 0.61], color: "#d89bc4" },
    ],
  },
  {
    id: "ear",
    model: "/models/ear.glb",
    icon: "◎",
    accent: "#c9956c",
    illustrated: true,
    scientificName: "Auris",
    modelCredit: { label: "3D · Z-Anatomy / OrganUI (CC BY-SA 4.0)", url: "https://github.com/organui/ear-3d" },
    hotspots: [
      { id: "auricle", ta: "Auricula", position: [-1.28, 0.42, 0.08], color: "#ee7c6a" },
      { id: "tympanic-membrane", ta: "Membrana tympanica", position: [0.05, -0.1, 0.14], color: "#f2a33b" },
      { id: "ossicles", ta: "Ossicula auditus", position: [0.1, 0.14, -0.06], color: "#6393d8" },
      { id: "cochlea", ta: "Cochlea", position: [0.47, 0.06, 0.27], color: "#d89bc4" },
    ],
  },
  {
    id: "bladder",
    model: "/models/bladder.glb",
    icon: "◌",
    accent: "#d4907a",
    illustrated: true,
    scientificName: "Vesica urinaria",
    modelCredit: { label: "3D · BodyParts3D / OrganUI (CC BY-SA 2.1 JP)", url: "https://github.com/organui/bladder-3d" },
    hotspots: [
      { id: "apex", ta: "Apex vesicae", position: [0, 0.24, 0.65], color: "#ee7c6a" },
      { id: "body", ta: "Corpus vesicae", position: [0.55, -0.25, 0.68], color: "#f2a33b" },
      { id: "ureteric-orifice", ta: "Ostium ureteris", position: [0.69, 0.18, -0.7], color: "#6393d8" },
      { id: "urethral-orifice", ta: "Ostium urethrae internum", position: [0, -0.58, 0.05], color: "#d89bc4" },
    ],
  },
  {
    id: "spleen",
    model: "/models/spleen.glb",
    icon: "◐",
    accent: "#9e5e70",
    illustrated: true,
    scientificName: "Splen",
    modelCredit: { label: "3D · BodyParts3D / OrganUI (CC BY-SA 2.1 JP)", url: "https://github.com/organui/spleen-3d" },
    hotspots: [
      { id: "hilum", ta: "Hilum splenicum", position: [0.35, -0.05, -0.17], color: "#ee7c6a" },
      { id: "diaphragmatic-surface", ta: "Facies diaphragmatica", position: [1.05, 0.2, -1.43], color: "#f2a33b" },
      { id: "splenic-artery", ta: "Arteria splenica", position: [-0.3, -0.55, 0.35], color: "#6393d8" },
      { id: "pulp", ta: "Pulpa splenica", position: [1.25, 0.38, 0.22], color: "#d89bc4" },
    ],
  },
];

export const organIds = organStructures.map((organ) => organ.id);
export const structureById = Object.fromEntries(
  organStructures.map((organ) => [organ.id, organ]),
) as Record<OrganId, OrganStructure>;

/** The default comparison shown in each specimen card. */
export const comparisonReference = {
  heart: "brain",
  brain: "eyeball",
  lungs: "heart",
  liver: "intestine",
  kidneys: "liver",
  eyeball: "brain",
  intestine: "liver",
  pancreas: "liver",
  skin: "intestine",
  stomach: "intestine",
  ear: "eyeball",
  bladder: "kidneys",
  spleen: "liver",
} as const satisfies Record<OrganId, OrganId>;
