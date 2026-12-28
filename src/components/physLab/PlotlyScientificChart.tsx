import { useEffect, useRef } from 'react';
import Plotly, {
  type PlotlyAnnotation,
  type PlotlyLayout,
  type PlotlyTrace,
} from 'plotly.js-basic-dist-min';
import type { LabPalette } from './labCatalog';

interface PlotlyScientificChartProps {
  title: string;
  xAxisTitle: string;
  yAxisTitle: string;
  traces: PlotlyTrace[];
  barmode?: PlotlyLayout['barmode'];
  annotations?: PlotlyAnnotation[];
  palette: LabPalette;
}

export default function PlotlyScientificChart({
  title,
  xAxisTitle,
  yAxisTitle,
  traces,
  barmode,
  annotations,
  palette,
}: PlotlyScientificChartProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const layout: PlotlyLayout = {
      title: {
        text: title,
        x: 0.02,
        font: {
          size: 13,
          color: palette.ink,
          family: 'PingFang SC, Noto Serif SC, system-ui, sans-serif',
        },
      },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: palette.paper,
      font: {
        family: 'PingFang SC, Libre Franklin, system-ui, sans-serif',
        size: 11,
        color: palette.ink,
      },
      margin: { l: 48, r: 16, t: 38, b: 44 },
      xaxis: {
        title: { text: xAxisTitle, font: { size: 11, color: palette.muted } },
        gridcolor: palette.grid,
        zerolinecolor: palette.grid,
        linecolor: palette.grid,
        tickfont: { size: 10, color: palette.muted },
        automargin: true,
      },
      yaxis: {
        title: { text: yAxisTitle, font: { size: 11, color: palette.muted } },
        gridcolor: palette.grid,
        zerolinecolor: palette.grid,
        linecolor: palette.grid,
        tickfont: { size: 10, color: palette.muted },
        automargin: true,
      },
      barmode: barmode ?? 'group',
      showlegend: true,
      legend: {
        orientation: 'h',
        x: 0,
        y: 1.02,
        yanchor: 'bottom',
        font: { size: 10, color: palette.ink },
        bgcolor: 'rgba(0,0,0,0)',
      },
      hovermode: 'x unified',
      annotations: annotations ?? [],
      autosize: true,
    };

    void Plotly.react(el, traces, layout, {
      responsive: true,
      displayModeBar: 'hover',
      displaylogo: false,
      modeBarButtonsToRemove: [
        'select2d',
        'lasso2d',
        'autoScale2d',
        'toggleSpikelines',
        'hoverCompareCartesian',
      ],
    });
  }, [title, xAxisTitle, yAxisTitle, traces, barmode, annotations, palette]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      try {
        Plotly.Plots.resize(el);
      } catch {
        // ignore resize before initial plot mount
      }
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      try {
        Plotly.purge(el);
      } catch {
        // ignore purge error
      }
    };
  }, []);

  return (
    <div
      className="physlab-plotly-wrap"
      aria-label={`交互科学曲线图：${title}`}
    >
      <div ref={hostRef} className="physlab-plotly-host" />
    </div>
  );
}
