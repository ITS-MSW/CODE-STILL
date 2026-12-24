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
import BuildTimesScatterPreview from "../previews/charts/build-times-scatter";
import StorageDonutPreview from "../previews/charts/storage-donut";
import ModelEvalRadarPreview from "../previews/charts/model-eval-radar";
import SignupFlowSankeyPreview from "../previews/charts/signup-flow-sankey";
import CostSunburstPreview from "../previews/charts/cost-sunburst";
import TickerCandlesticksPreview from "../previews/charts/ticker-candlesticks";
import OrdersTrendPreview from "../previews/charts/orders-trend";
import UptimeBarsPreview from "../previews/charts/uptime-bars";
import LiveTrafficPreview from "../previews/charts/live-traffic";
import LatencyHistogramPreview from "../previews/charts/latency-histogram";
import TokenBudgetPreview from "../previews/charts/token-budget";
import StackedExplorerPreview from "../previews/charts/stacked-explorer";
import RadialGaugePreview from "../previews/charts/radial-gauge";
import CohortGridPreview from "../previews/charts/cohort-grid";
import QuotaRingPreview from "../previews/charts/quota-ring";
import StreakHeatmapPreview from "../previews/charts/streak-heatmap";
import SparklineTablePreview from "../previews/charts/sparkline-table";
import CreditGaugePreview from "../previews/charts/credit-gauge";
import DriftChartPreview from "../previews/charts/drift-chart";
import FlameProfilePreview from "../previews/charts/flame-profile";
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
  // Analytics
  { Preview: StorageDonutPreview, aka: ["pie", "donut"], category: "Analytics", dependencies: ["motion", "d3-scale", "d3-shape"], description: "A donut whose slices grow on hover while the centre and the legend follow along.", files: ["components/charts/storage-donut.tsx"], name: "Storage Donut", noWorstCase: true, section: "charts", size: "md", slug: "storage-donut" },
  { Preview: ModelEvalRadarPreview, aka: ["radar", "spider"], category: "Analytics", dependencies: ["motion", "d3-scale", "d3-shape"], description: "Two series compared across six axes; the legend lifts one above the other.", files: ["components/charts/model-eval-radar.tsx"], name: "Radar", noWorstCase: true, section: "charts", size: "sm", slug: "model-eval-radar" },
  { Preview: BuildTimesScatterPreview, aka: ["scatter", "strip plot", "ci"], category: "Analytics", dependencies: ["motion", "d3-scale", "d3-shape"], description: "Every run a dot, green under a dashed target and red over it, with p50 and p95 up top.", files: ["components/charts/build-times-scatter.tsx"], name: "Scatter", noWorstCase: true, section: "charts", size: "md", slug: "build-times-scatter" },
  { Preview: OrdersTrendPreview, aka: ["composed", "bars and line"], category: "Analytics", dependencies: ["motion", "d3-scale", "d3-shape"], description: "Bars for the raw counts and a rolling average on the same axis.", files: ["components/charts/orders-trend.tsx"], name: "Composed Chart", noWorstCase: true, section: "charts", size: "sm", slug: "orders-trend" },
  { Preview: SignupFlowSankeyPreview, aka: ["sankey", "flow"], category: "Analytics", dependencies: ["motion", "d3-sankey"], description: "Where people go from each channel, with links that light up every path through a node.", files: ["components/charts/signup-flow-sankey.tsx"], name: "Sankey", noWorstCase: true, section: "charts", size: "md", slug: "signup-flow-sankey" },
  { Preview: CostSunburstPreview, aka: ["sunburst", "hierarchy", "costs"], category: "Analytics", dependencies: ["motion", "d3-scale", "d3-shape"], description: "Costs by team and service; click a ring to zoom in and read any slice in the header.", files: ["components/charts/cost-sunburst.tsx"], name: "Sunburst", noWorstCase: true, section: "charts", size: "sm", slug: "cost-sunburst" },
  { Preview: TickerCandlesticksPreview, aka: ["candlestick", "ohlc", "stock"], category: "Analytics", dependencies: ["motion", "d3-scale", "d3-shape"], description: "Open, high, low and close per session, with a crosshair and a range switch.", files: ["components/charts/ticker-candlesticks.tsx"], name: "Candlesticks", noWorstCase: true, section: "charts", size: "md", slug: "ticker-candlesticks" },
  // Operations
  { Preview: UptimeBarsPreview, aka: ["status", "uptime", "sla"], category: "Operations", dependencies: ["motion"], description: "Ninety days of daily bars per service; hover or arrow along a row to read a day.", files: ["components/charts/uptime-bars.tsx"], name: "Uptime Bars", noWorstCase: true, section: "charts", size: "md", slug: "uptime-bars" },
  { Preview: LiveTrafficPreview, aka: ["realtime", "streaming"], category: "Operations", dependencies: ["motion", "d3-scale", "d3-shape"], description: "A line that glides in as each sample lands, with a value badge on its tip and a pause.", files: ["components/charts/live-traffic.tsx"], name: "Live Line", noWorstCase: true, section: "charts", size: "sm", slug: "live-traffic" },
  { Preview: LatencyHistogramPreview, aka: ["histogram", "percentile", "p95"], category: "Operations", dependencies: ["motion"], description: "Latency with p50, p95 and p99 marked; drag a brush to count requests in any window.", files: ["components/charts/latency-histogram.tsx"], name: "Latency Histogram", noWorstCase: true, section: "charts", size: "md", slug: "latency-histogram" },
  { Preview: TokenBudgetPreview, aka: ["context window", "treemap", "tokens"], category: "Operations", dependencies: ["motion"], description: "What fills a model’s context, as cells or a treemap, with Compact to fold old turns.", files: ["components/charts/token-budget.tsx"], name: "Token Budget", noWorstCase: true, section: "charts", size: "sm", slug: "token-budget" },
  // Analytics
  { Preview: StackedExplorerPreview, aka: ["stacked bar", "breakdown"], category: "Analytics", dependencies: ["motion"], description: "Twelve months of stacked bars you can re-cut by measure and slice, with a table that follows.", files: ["components/charts/stacked-explorer.tsx"], name: "Stacked Explorer", noWorstCase: true, section: "charts", size: "md", slug: "stacked-explorer" },
  { Preview: RadialGaugePreview, aka: ["dial", "threshold"], category: "Analytics", dependencies: ["motion"], description: "A dial with threshold bands and a target notch; the needle springs to each reading.", files: ["components/charts/radial-gauge.tsx"], name: "Radial Gauge", noWorstCase: true, section: "charts", size: "sm", slug: "radial-gauge" },
  { Preview: CohortGridPreview, aka: ["retention", "cohort", "triangle"], category: "Analytics", dependencies: ["motion"], description: "Retention by signup week; arrow through cells, compare to the average, switch to head count.", files: ["components/charts/cohort-grid.tsx"], name: "Cohort Grid", noWorstCase: true, section: "charts", size: "md", slug: "cohort-grid" },
  { Preview: QuotaRingPreview, aka: ["usage", "limit"], category: "Analytics", dependencies: ["motion"], description: "Small usage rings that turn amber, then red, with a breakdown and a countdown to reset.", files: ["components/charts/quota-ring.tsx"], name: "Quota Rings", noWorstCase: true, section: "charts", size: "sm", slug: "quota-ring" },
  // Activity
  { Preview: StreakHeatmapPreview, aka: ["calendar heatmap", "contributions"], category: "Activity", dependencies: ["motion"], description: "A year of daily activity; hover a day to see its streak, or a streak to light its run.", files: ["components/charts/streak-heatmap.tsx"], name: "Streak Heatmap", noWorstCase: true, section: "charts", size: "full", slug: "streak-heatmap" },
  { Preview: SparklineTablePreview, aka: ["table", "trend"], category: "Activity", dependencies: ["motion"], description: "Rows with their own sparkline, a delta that knows which way is better, and sortable columns.", files: ["components/charts/sparkline-table.tsx"], name: "Sparkline Table", noWorstCase: true, section: "charts", size: "md", slug: "sparkline-table" },
  { Preview: CreditGaugePreview, aka: ["billing", "usage", "credits"], category: "Activity", dependencies: ["motion"], description: "Where this month’s credits went, with a warning line, a hard limit and daily spend.", files: ["components/charts/credit-gauge.tsx"], name: "Credit Gauge", noWorstCase: true, section: "charts", size: "sm", slug: "credit-gauge" },
  { Preview: DriftChartPreview, aka: ["plan vs actual", "gantt"], category: "Activity", dependencies: ["motion"], description: "A plan as dashed outlines with the real work filling in; overruns push the finish line.", files: ["components/charts/drift-chart.tsx"], name: "Drift Chart", noWorstCase: true, section: "charts", size: "md", slug: "drift-chart" },
  { Preview: FlameProfilePreview, aka: ["flame graph", "profiler"], category: "Activity", dependencies: ["motion"], description: "A run as stacked frames as wide as they took; switch the lens to tokens or cost.", files: ["components/charts/flame-profile.tsx"], name: "Flame Profile", noWorstCase: true, section: "charts", size: "sm", slug: "flame-profile" },
];
