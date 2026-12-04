// Tree-shaken ECharts: only the charts and components the demo uses. Loaded as its own chunk.
import * as echarts from "echarts/core";
import { LineChart, BarChart, PieChart, HeatmapChart } from "echarts/charts";
import { GridComponent, TooltipComponent, VisualMapComponent, AriaComponent, MarkLineComponent, LegendComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";

echarts.use([LineChart, BarChart, PieChart, HeatmapChart,
  GridComponent, TooltipComponent, VisualMapComponent, AriaComponent, MarkLineComponent, LegendComponent, SVGRenderer]);
export default echarts;
