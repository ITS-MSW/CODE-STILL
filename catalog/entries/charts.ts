import AreaChartPreview from "../previews/charts/area-chart";
import BarChartPreview from "../previews/charts/bar-chart";
import FunnelChartPreview from "../previews/charts/funnel-chart";
import GaugeChartPreview from "../previews/charts/gauge-chart";
import HeatmapChartPreview from "../previews/charts/heatmap-chart";
import LineChartPreview from "../previews/charts/line-chart";
import PieChartPreview from "../previews/charts/pie-chart";
import RingChartPreview from "../previews/charts/ring-chart";
import SparklinePreview from "../previews/charts/sparkline";
import WaterfallChartPreview from "../previews/charts/waterfall-chart";
import type { Entry } from "../types";

const chart = (...names: string[]) => names.map((n) => `components/charts/bklit/${n}.tsx`);
const d3 = ["motion", "d3-scale", "d3-shape", "d3-array"];

export const charts: Entry[] = [
  { Preview: AreaChartPreview, aka: ["mrr", "revenue"], category: "Over time", dependencies: d3, description: "A filled line for one measure over time, like monthly recurring revenue.", files: chart("area-chart", "area", "grid", "x-axis"), name: "Area Chart", noWorstCase: true, section: "charts", size: "md", slug: "area-chart" },
  { Preview: SparklinePreview, aka: ["kpi", "trend"], category: "Over time", dependencies: d3, description: "Tiny line, area and bar trends that sit next to a number.", files: chart("sparkline"), name: "Sparkline", noWorstCase: true, section: "charts", size: "sm", slug: "sparkline" },
  { Preview: LineChartPreview, aka: ["occupancy"], category: "Over time", dependencies: d3, description: "Lines to compare a few series over time, like occupancy per location.", files: chart("line-chart", "line", "grid", "x-axis"), name: "Line Chart", noWorstCase: true, section: "charts", size: "md", slug: "line-chart" },
  { Preview: HeatmapChartPreview, aka: ["calendar heatmap", "usage"], category: "Over time", dependencies: d3, description: "Busy and quiet times at a glance, like room bookings by weekday.", files: ["components/charts/bklit/heatmap/heatmap-chart.tsx", "components/charts/bklit/heatmap/heatmap-legend.tsx"], name: "Heatmap", noWorstCase: true, section: "charts", size: "sm", slug: "heatmap-chart" },
  { Preview: BarChartPreview, aka: ["bookings"], category: "Amounts and shares", dependencies: d3, description: "Bars to compare amounts by month or category, side by side.", files: chart("bar-chart", "bar", "bar-x-axis", "grid"), name: "Bar Chart", noWorstCase: true, section: "charts", size: "md", slug: "bar-chart" },
  { Preview: PieChartPreview, aka: ["donut", "mix"], category: "Amounts and shares", dependencies: d3, description: "Slices of a total, like members by plan. Hover a slice to read it.", files: chart("pie-chart", "pie-slice", "pie-center"), name: "Pie Chart", noWorstCase: true, section: "charts", size: "sm", slug: "pie-chart" },
  { Preview: WaterfallChartPreview, aka: ["bridge", "mrr movement"], category: "Amounts and shares", dependencies: d3, description: "How a total moved from start to end: new, expansion, contraction and churn.", files: [...chart("bar-chart", "bar", "y-axis"), "components/charts/bklit/waterfall.ts"], name: "Waterfall Chart", noWorstCase: true, section: "charts", size: "md", slug: "waterfall-chart" },
  { Preview: RingChartPreview, aka: ["progress", "capacity"], category: "Amounts and shares", dependencies: d3, description: "Concentric rings, each filled toward its own goal, like desks booked against capacity.", files: chart("ring-chart", "ring", "ring-center"), name: "Ring Chart", noWorstCase: true, section: "charts", size: "sm", slug: "ring-chart" },
  { Preview: FunnelChartPreview, aka: ["pipeline", "conversion"], category: "Amounts and shares", dependencies: d3, description: "Stages that narrow, like enquiries to signed memberships, with the drop between them.", files: chart("funnel-chart"), name: "Funnel Chart", noWorstCase: true, section: "charts", size: "md", slug: "funnel-chart" },
  { Preview: GaugeChartPreview, aka: ["meter", "score"], category: "Amounts and shares", dependencies: d3, description: "One value against its range, drawn as notches.", files: chart("gauge"), name: "Gauge", noWorstCase: true, section: "charts", size: "sm", slug: "gauge-chart" },
];
