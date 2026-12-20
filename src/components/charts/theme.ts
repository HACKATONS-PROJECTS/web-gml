// Palette Dokoti partagée par tous les graphiques Recharts.
export const CHART = { accent: "#2B66A6", accentLight: "#4EA0DC", accentDark: "#1D4C82", ink: "#011627", sand: "#D5E3F1", grid: "rgba(43,102,166,0.18)", text: "#47596A" } as const;
export const tooltipStyle = {
  contentStyle: { background: "rgba(255,255,255,0.96)", border: "1px solid rgba(43,102,166,0.4)", borderRadius: 10, boxShadow: "0 12px 30px -12px rgba(1,22,39,0.4)", fontSize: 13 },
  labelStyle: { fontWeight: 600, color: CHART.ink },
  cursor: { fill: "rgba(43,102,166,0.08)" },
} as const;
