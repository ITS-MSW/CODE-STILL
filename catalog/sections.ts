import type { SectionMeta } from "./types";

export const sectionMeta: Record<SectionMeta["id"], SectionMeta> = {
  foundations: {
    id: "foundations",
    title: "Foundations",
    tagline: "The tokens everything is made of.",
    description:
      "Color, type, radius, shadow, motion and density. Every value lives in app/global.css and nowhere else.",
  },
  components: {
    id: "components",
    title: "Components",
    tagline: "Base pieces, built on UI SDK.",
    description:
      "Accessible primitives built on UI SDK behaviors, plus the small parts back offices keep needing: status pills, gradient avatars, priority bars.",
  },
  charts: {
    id: "charts",
    title: "Charts",
    tagline: "Animated charts that read the theme.",
    description: "bklit charts, colored entirely by the chart tokens in global.css, so they follow light, dark and accent.",
  },
  blocks: {
    id: "blocks",
    title: "Blocks",
    tagline: "Whole sections, ready to compose.",
    description:
      "KPI strips, record headers, kanban boards, wizards and inboxes, assembled from the components and charts.",
  },
  screens: {
    id: "screens",
    title: "Screens",
    tagline: "Whole screens for a workspace company, built from the pieces above.",
    description:
      "A front desk's day, a task planner, a member's profile and AI agent runs. Each takes its content through props; the demo content lives in demo/screens.",
  },
};
