import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import type { ScriptGroup } from "./config";

const cormorant = Cormorant_Garamond({ variable: "--font-serif", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"] });
const dmSans = DM_Sans({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });

export function fontClassName(script: ScriptGroup) {
  // Simplified Chinese uses platform fonts to avoid loading a large web font.
  return script === "sc" ? "font-stack-sc" : `${cormorant.variable} ${dmSans.variable}`;
}
