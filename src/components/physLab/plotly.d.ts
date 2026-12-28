declare module 'plotly.js-basic-dist-min' {
  export interface PlotlyTrace {
    type?: 'scatter' | 'bar' | 'pie';
    mode?: string;
    name?: string;
    x?: Array<number | string>;
    y?: Array<number | null>;
    fill?: string;
    fillcolor?: string;
    line?: {
      color?: string;
      width?: number;
      dash?: 'solid' | 'dot' | 'dash' | 'longdash';
      shape?: 'linear' | 'spline' | 'hv' | 'vh';
    };
    marker?: {
      color?: string | string[];
      size?: number;
      symbol?: string;
      line?: { color?: string; width?: number };
    };
    hovertemplate?: string;
    showlegend?: boolean;
  }

  export interface PlotlyAnnotation {
    x: number | string;
    y: number;
    text: string;
    showarrow?: boolean;
    arrowhead?: number;
    ax?: number;
    ay?: number;
    font?: { size?: number; color?: string; family?: string };
    bgcolor?: string;
    bordercolor?: string;
    borderpad?: number;
  }

  export interface PlotlyLayout {
    title?: { text?: string; font?: { size?: number; color?: string; family?: string }; x?: number };
    paper_bgcolor?: string;
    plot_bgcolor?: string;
    font?: { family?: string; size?: number; color?: string };
    margin?: { l?: number; r?: number; t?: number; b?: number };
    xaxis?: Record<string, unknown>;
    yaxis?: Record<string, unknown>;
    barmode?: 'group' | 'stack' | 'relative';
    showlegend?: boolean;
    legend?: Record<string, unknown>;
    hovermode?: 'closest' | 'x unified' | 'x' | false;
    annotations?: PlotlyAnnotation[];
    shapes?: Array<Record<string, unknown>>;
    autosize?: boolean;
  }

  export interface PlotlyConfig {
    responsive?: boolean;
    displayModeBar?: boolean | 'hover';
    displaylogo?: boolean;
    modeBarButtonsToRemove?: string[];
    staticPlot?: boolean;
  }

  const Plotly: {
    newPlot: (
      root: HTMLElement,
      data: PlotlyTrace[],
      layout?: PlotlyLayout,
      config?: PlotlyConfig,
    ) => Promise<HTMLElement>;
    react: (
      root: HTMLElement,
      data: PlotlyTrace[],
      layout?: PlotlyLayout,
      config?: PlotlyConfig,
    ) => Promise<HTMLElement>;
    purge: (root: HTMLElement) => void;
    Plots: {
      resize: (root: HTMLElement) => void;
    };
  };

  export default Plotly;
}
