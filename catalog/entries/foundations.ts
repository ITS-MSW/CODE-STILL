import ColorsPreview from "../previews/foundations/color";
import DensityPreview from "../previews/foundations/density";
import IconsPreview from "../previews/foundations/icons";
import MotionPreview from "../previews/foundations/motion";
import ShapePreview from "../previews/foundations/shape";
import TypographyPreview from "../previews/foundations/typography";
import type { Entry } from "../types";

const tokens = ["app/global.css"];

export const foundations: Entry[] = [
  { Preview: ColorsPreview, category: "Tokens", description: "Surfaces, text, lines, feedback, status hues and chart series. Every swatch shows its token and the value the current theme resolves.", files: tokens, height: 760, layout: "padded", name: "Color", noWorstCase: true, section: "foundations", slug: "color", size: "full" },
  { Preview: TypographyPreview, category: "Tokens", description: "Inter for interface text at 13px, Geist Mono for codes and numbers, tight tracking on large type.", files: tokens, height: 640, layout: "padded", name: "Typography", noWorstCase: true, section: "foundations", slug: "typography", size: "md" },
  { Preview: ShapePreview, aka: ["radius", "shadow"], category: "Tokens", description: "Radius from a 10px base, soft layered shadows and the dotted and aurora surfaces.", files: tokens, height: 640, layout: "padded", name: "Radius & Shadow", noWorstCase: true, section: "foundations", slug: "shape", size: "sm" },
  { Preview: MotionPreview, aka: ["easing", "animation"], category: "Tokens", description: "Three strong curves and five durations. Press Play to feel each one.", files: [...tokens, "lib/motion.ts"], height: 620, layout: "padded", name: "Motion", noWorstCase: true, section: "foundations", slug: "motion", size: "full" },
  { Preview: DensityPreview, category: "Tokens", description: "Comfortable and compact row heights, switched with data-density.", files: tokens, height: 360, layout: "padded", name: "Density", noWorstCase: true, section: "foundations", slug: "density", size: "md" },
  { Preview: IconsPreview, category: "Tokens", description: "Keyline Icons in duotone, fill and stroke, and the sizes they take in each context.", files: tokens, height: 460, layout: "padded", name: "Iconography", noWorstCase: true, section: "foundations", slug: "icons", size: "sm" },
];
