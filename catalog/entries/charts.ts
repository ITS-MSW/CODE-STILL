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
import RangeHistogramPreview from "../previews/charts/range-histogram";
import LassoScatterPreview from "../previews/charts/lasso-scatter";
import UptimeStripPreview from "../previews/charts/uptime-strip";
import CheckInGraphPreview from "../previews/charts/check-in-graph";
import TurningDonutPreview from "../previews/charts/turning-donut";
import BridgeChartPreview from "../previews/charts/bridge-chart";
import CapacityGaugePreview from "../previews/charts/capacity-gauge";
import RetentionGridPreview from "../previews/charts/retention-grid";
import LiveTrafficPreview from "../previews/charts/live-traffic";
import JourneyFlowPreview from "../previews/charts/journey-flow";
import MonthBarsPreview from "../previews/charts/month-bars";
import type { Entry } from "../types";

const chart = (...names: string[]) => names.map((n) => `components/charts/bklit/${n}.tsx`);
const d3 = ["motion", "d3-scale", "d3-shape", "d3-array"];

export const charts: Entry[] = [
  { Preview: AreaChartPreview, aka: ["mrr", "revenue"], category: "Over time", dependencies: d3, description: "A filled line for one measure over time, like monthly recurring revenue.", files: ["components/charts/caesura-series.tsx", "components/charts/caesura-layer.tsx", ...chart("area-chart", "grid", "x-axis")], name: "Area Chart", noWorstCase: true, section: "charts", size: "md", slug: "area-chart" },
  { Preview: SparklinePreview, aka: ["kpi", "trend"], category: "Over time", dependencies: d3, description: "Tiny line, area and bar trends that sit next to a number.", files: chart("sparkline"), name: "Sparkline", noWorstCase: true, section: "charts", size: "sm", slug: "sparkline" },
  { Preview: LineChartPreview, aka: ["occupancy"], category: "Over time", dependencies: d3, description: "Lines to compare a few series over time, like occupancy per location.", files: ["components/charts/caesura-series.tsx", "components/charts/caesura-layer.tsx", ...chart("line-chart", "grid", "x-axis")], name: "Line Chart", noWorstCase: true, section: "charts", size: "md", slug: "line-chart" },
  { Preview: HeatmapChartPreview, aka: ["calendar heatmap", "usage"], category: "Over time", dependencies: d3, description: "Busy and quiet times at a glance, like room bookings by weekday.", files: ["components/charts/bklit/heatmap/heatmap-chart.tsx", "components/charts/bklit/heatmap/heatmap-legend.tsx"], name: "Heatmap", noWorstCase: true, section: "charts", size: "sm", slug: "heatmap-chart" },
  { Preview: BarChartPreview, aka: ["bookings"], category: "Amounts and shares", dependencies: d3, description: "Bars to compare amounts by month or category, side by side.", files: chart("bar-chart", "bar", "bar-x-axis", "grid"), name: "Bar Chart", noWorstCase: true, section: "charts", size: "md", slug: "bar-chart" },
  { Preview: PieChartPreview, aka: ["donut", "mix"], category: "Amounts and shares", dependencies: d3, description: "Slices of a total, like members by plan. Hover a slice to read it.", files: chart("pie-chart", "pie-slice", "pie-center"), name: "Pie Chart", noWorstCase: true, section: "charts", size: "sm", slug: "pie-chart" },
  { Preview: WaterfallChartPreview, aka: ["bridge", "mrr movement"], category: "Amounts and shares", dependencies: d3, description: "How a total moved from start to end: new, expansion, contraction and churn.", files: [...chart("bar-chart", "bar", "y-axis"), "components/charts/bklit/waterfall.ts"], name: "Waterfall Chart", noWorstCase: true, section: "charts", size: "md", slug: "waterfall-chart" },
  { Preview: RingChartPreview, aka: ["progress", "capacity"], category: "Amounts and shares", dependencies: d3, description: "Concentric rings, each filled toward its own goal, like desks booked against capacity.", files: chart("ring-chart", "ring", "ring-center"), name: "Ring Chart", noWorstCase: true, section: "charts", size: "sm", slug: "ring-chart" },
  { Preview: FunnelChartPreview, aka: ["pipeline", "conversion"], category: "Amounts and shares", dependencies: d3, description: "Stages that narrow, like enquiries to signed memberships, with the drop between them.", files: chart("funnel-chart"), name: "Funnel Chart", noWorstCase: true, section: "charts", size: "md", slug: "funnel-chart" },
  { Preview: GaugeChartPreview, aka: ["meter", "score"], category: "Amounts and shares", dependencies: d3, description: "One value against its range, drawn as notches.", files: chart("gauge"), name: "Gauge", noWorstCase: true, section: "charts", size: "sm", slug: "gauge-chart" },
  { Preview: RangeHistogramPreview, aka: ["histogram", "brush", "distribution", "filter"], category: "Over time", dependencies: [], description: "Bars of a spread, like meeting lengths. Brush a range to filter the chart next to it; the median follows you.", files: ["components/charts/range-histogram.tsx"], name: "Range Histogram", noWorstCase: true, section: "charts", size: "md", slug: "range-histogram" },
  { Preview: LassoScatterPreview, aka: ["scatter", "lasso", "selection"], category: "Relationships", dependencies: ["d3-scale"], description: "Circle the points you mean with a freehand loop, and the summary does the sums. Shift adds another loop.", files: ["components/charts/lasso-scatter.tsx"], name: "Lasso Scatter", noWorstCase: true, section: "charts", size: "lg", slug: "lasso-scatter" },
  { Preview: UptimeStripPreview, aka: ["uptime", "status", "incidents"], category: "Status", dependencies: ["motion"], description: "A bar a day. ] jumps to the next incident, and Enter pins its note so you can compare them.", files: ["components/charts/uptime-strip.tsx"], name: "Uptime Strip", noWorstCase: true, section: "charts", size: "md", slug: "uptime-strip" },
  { Preview: CheckInGraphPreview, aka: ["contribution graph", "activity", "calendar"], category: "Over time", dependencies: [], description: "A year of visits. Drag across weeks to total them, with the weekly pace against the year.", files: ["components/charts/check-in-graph.tsx"], name: "Check-in Graph", noWorstCase: true, section: "charts", size: "lg", slug: "check-in-graph" },
  { Preview: TurningDonutPreview, aka: ["donut", "pie", "mix", "share"], category: "Amounts and shares", dependencies: ["d3-shape"], description: "Slices of a total. Pick one, or slide down the legend, and the ring turns to bring it to the top.", files: ["components/charts/turning-donut.tsx"], name: "Turning Donut", noWorstCase: true, section: "charts", size: "md", slug: "turning-donut" },
  { Preview: BridgeChartPreview, aka: ["waterfall", "bridge", "walk", "mrr movement"], category: "Amounts and shares", dependencies: ["motion"], description: "How one figure became another, step by step. Pick a step to single it out.", files: ["components/charts/bridge-chart.tsx"], name: "Bridge Chart", noWorstCase: true, section: "charts", size: "md", slug: "bridge-chart" },
  { Preview: CapacityGaugePreview, aka: ["gauge", "occupancy", "threshold"], category: "Amounts and shares", dependencies: [], description: "How full a place is, with a busy line you drag round the dial yourself. Past it, the arc turns amber.", files: ["components/charts/capacity-gauge.tsx"], name: "Capacity Gauge", noWorstCase: true, section: "charts", size: "sm", slug: "capacity-gauge" },
  { Preview: RetentionGridPreview, aka: ["cohort", "retention", "churn"], category: "Over time", dependencies: [], description: "Cohorts by month joined. Hover a cell to light every cohort in that same calendar month.", files: ["components/charts/retention-grid.tsx"], name: "Retention Grid", noWorstCase: true, section: "charts", size: "lg", slug: "retention-grid" },
  { Preview: LiveTrafficPreview, aka: ["live", "realtime", "stream"], category: "Status", dependencies: ["motion"], description: "A bar a minute, sliding in. Point at it to hold it still; let go and it catches up in one slide.", files: ["components/charts/live-traffic.tsx"], name: "Live Traffic", noWorstCase: true, section: "charts", size: "md", slug: "live-traffic" },
  { Preview: JourneyFlowPreview, aka: ["sankey", "funnel", "conversion", "flow"], category: "Amounts and shares", dependencies: [], description: "From tour to member, with each loss peeling off with its reason. Point at a step to trace who got there.", files: ["components/charts/journey-flow.tsx"], name: "Journey Flow", noWorstCase: true, section: "charts", size: "lg", slug: "journey-flow" },
  { Preview: MonthBarsPreview, aka: ["payments", "monthly", "bar", "revenue", "billing history"], category: "Over time", dependencies: ["motion"], description: "Money per month as ink bars. The latest paid month leads in violet; point or arrow along and the rest step aside.", files: ["components/charts/month-bars.tsx"], name: "Month Bars", noWorstCase: true, section: "charts", size: "sm", slug: "month-bars" },
];
