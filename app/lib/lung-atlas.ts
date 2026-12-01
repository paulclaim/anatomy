export const lungAtlasLayers = ["lungs", "bronchi", "alveoli"] as const;
export type LungAtlasLayer = typeof lungAtlasLayers[number];

// Positions are percentages of the square plate, including any letterboxing.
export const lungAtlasDiagrams = {
  lungs: {
    image: "organ.webp",
    markers: [
      { id: "trachea", point: [50, 22] },
      { id: "right-lung", point: [24, 63] },
      { id: "left-lung", point: [73, 63] },
      { id: "main-bronchi", point: [58, 43] },
    ],
  },
  bronchi: {
    image: "atlas-bronchi.webp",
    credit: "https://bioart.niaid.nih.gov/bioart/231",
    markers: [
      { id: "carina", point: [49, 49] },
      { id: "lobar-bronchus", point: [31, 51] },
      { id: "bronchiole", point: [78.3, 70.4] },
    ],
  },
  alveoli: {
    image: "atlas-alveoli.webp",
    credit: "https://commons.wikimedia.org/wiki/File:Alveoli_(NIH_BioArt_15).png",
    markers: [
      { id: "alveolar-space", point: [31, 54] },
      { id: "alveolar-wall", point: [13, 42] },
      { id: "capillary", point: [67, 81] },
      { id: "red-blood-cell", point: [84.2, 58] },
    ],
  },
} as const satisfies Record<LungAtlasLayer, {
  image: string;
  credit?: string;
  markers: readonly { id: string; point: readonly [number, number] }[];
}>;

export type LungAtlasStructure = typeof lungAtlasDiagrams[LungAtlasLayer]["markers"][number]["id"];
