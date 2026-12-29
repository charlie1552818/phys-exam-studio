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

function getTraceColor(trace: PlotlyTrace, fallback: string): string {
  if (trace.line?.color) return trace.line.color;
  if (typeof trace.marker?.color === 'string') return trace.marker.color;
  if (Array.isArray(trace.marker?.color) && trace.marker.color.length > 0) {
    return trace.marker.color[0];
  }
  return fallback;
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
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: palette.paper,
      font: {
        family: 'PingFang SC, Libre Franklin, system-ui, sans-serif',
        size: 11,
        color: palette.ink,
      },
      margin: { l: 60, r: 18, t: 14, b: 48 },
      xaxis: {
        title: {
          text: xAxisTitle,
          standoff: 8,
          font: { size: 11, color: palette.muted },
        },
        gridcolor: palette.grid,
        zerolinecolor: palette.grid,
        linecolor: palette.grid,
        tickfont: { size: 10, color: palette.muted },
        automargin: true,
      },
      yaxis: {
        title: {
          text: yAxisTitle,
          standoff: 10,
          font: { size: 11, color: palette.muted },
        },
        gridcolor: palette.grid,
        zerolinecolor: palette.grid,
        linecolor: palette.grid,
        tickfont: { size: 10, color: palette.muted },
        automargin: true,
      },
      barmode: barmode ?? 'group',
      showlegend: false,
      hovermode: 'x unified',
      annotations: annotations ?? [],
      autosize: true,
    };

    void Plotly.react(el, traces, layout, {
      responsive: true,
      displayModeBar: false,
      displaylogo: false,
    });
  }, [xAxisTitle, yAxisTitle, traces, barmode, annotations, palette]);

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
      <div className="physlab-plotly-head">
        <span className="physlab-plotly-title">{title}</span>
        {traces.length > 0 && (
          <div className="physlab-plotly-legend" aria-label="曲线图例">
            {traces.map((tr, idx) => {
              const color = getTraceColor(tr, palette.b);
              const isMarkerOnly = tr.mode === 'markers';
              const isBar = tr.type === 'bar';
              const isDashed = tr.line?.dash === 'dash' || tr.line?.dash === 'dot';
              return (
                <span key={`${tr.name ?? idx}-${idx}`} className="physlab-legend-chip">
                  {isMarkerOnly ? (
                    <span
                      className="physlab-legend-dot"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                  ) : isBar ? (
                    <span
                      className="physlab-legend-bar"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className={
                        isDashed
                          ? 'physlab-legend-line physlab-legend-line--dash'
                          : 'physlab-legend-line'
                      }
                      style={{ borderTopColor: color }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="physlab-legend-name">{tr.name ?? `曲线 ${idx + 1}`}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>
      <div ref={hostRef} className="physlab-plotly-host" />
    </div>
  );
}
