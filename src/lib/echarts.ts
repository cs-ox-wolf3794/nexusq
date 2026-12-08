/** Tree-shaken ECharts: register only what the app renders. The full `echarts`
 *  entry point ships every chart type and component (~370 KB gzip).
 *  Adding a new chart type or option component? Register it here, or ECharts
 *  silently ignores it (it logs a console warning in dev). */
import * as echarts from "echarts/core";
import { BarChart, HeatmapChart, LineChart } from "echarts/charts";
import {
  AriaComponent, DataZoomSliderComponent, GridComponent, LegendComponent,
  MarkAreaComponent, MarkLineComponent, MarkPointComponent, TooltipComponent, VisualMapComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { LegacyGridContainLabel } from "echarts/features";

echarts.use([
  LegacyGridContainLabel, // grid.containLabel (CorrelationMatrix); ECharts 6 moved it out of core
  LineChart, BarChart, HeatmapChart,
  GridComponent, TooltipComponent, LegendComponent, DataZoomSliderComponent, VisualMapComponent,
  MarkLineComponent, MarkAreaComponent, MarkPointComponent, AriaComponent,
  CanvasRenderer,
]);

export { echarts };
