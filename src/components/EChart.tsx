import { useEffect, useMemo, useRef } from "react";
import type { EChartsOption } from "echarts";
import { echarts } from "../lib/echarts";
import { usePreferences } from '../lib/preferences';
import { localizeChart } from '../lib/chart-locale';

/** Thin ECharts wrapper: init once, setOption on change, resize with container.
 *  `zoomKey`: when the option is rebuilt but the key is unchanged (a data refresh,
 *  not a user change of series/scale/window), the user's slider zoom is restored. */
export function EChart({ option, height, zoomKey }: { option: EChartsOption; height: number; zoomKey?: string }) {
  const {language} = usePreferences();
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.EChartsType | null>(null);
  const styledOption = useMemo(() => localizeChart({ ...option, textStyle: { fontFamily: 'IBM Plex Sans, sans-serif', fontSize: 14, ...option.textStyle } },language), [option, language]);
  const optionRef = useRef(styledOption);

  useEffect(() => {
    const el = ref.current!;
    // Hidden research views retain their state. Wait for a real layout before
    // initializing, including charts inside unopened native disclosures.
    const onResize = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      if (!chartRef.current) {
        chartRef.current = echarts.init(el);
        chartRef.current.setOption(optionRef.current, { notMerge: true });
      } else chartRef.current.resize();
    };
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    window.addEventListener("resize", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, []);

  const zoomKeyRef = useRef(zoomKey);
  useEffect(() => {
    optionRef.current = styledOption;
    const chart = chartRef.current;
    if (!chart) return;
    const keepZoom = zoomKey !== undefined && zoomKey === zoomKeyRef.current;
    zoomKeyRef.current = zoomKey;
    const zoom = keepZoom ? (chart.getOption()?.dataZoom as { start?: number; end?: number }[] | undefined) : undefined;
    chart.setOption(styledOption, { notMerge: true });
    if (zoom?.length && zoom.some((z) => (z.start ?? 0) > 0 || (z.end ?? 100) < 100)) {
      zoom.forEach((z, dataZoomIndex) => chart.dispatchAction({ type: "dataZoom", dataZoomIndex, start: z.start, end: z.end }));
    }
    // Recover from zero-size init (e.g. mounted in a hidden/background tab).
    if (ref.current && ref.current.clientWidth > 0 && chart.getWidth() !== ref.current.clientWidth) {
      chart.resize();
    }
  }, [styledOption, zoomKey]);

  return <div className="chart" ref={ref} style={{ height }} />;
}
