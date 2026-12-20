"use client";
import { tr } from "@/lib/i18n-core";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART, tooltipStyle } from "./theme";

// Données de démonstration : à remplacer par les statistiques de l'API quand les modules de contenu seront branchés.
const DATA = [
  { jour: "Lun", publications: 4, lectures: 38 }, { jour: "Mar", publications: 6, lectures: 52 }, { jour: "Mer", publications: 3, lectures: 44 },
  { jour: "Jeu", publications: 8, lectures: 71 }, { jour: "Ven", publications: 5, lectures: 63 }, { jour: "Sam", publications: 1, lectures: 18 }, { jour: "Dim", publications: 0, lectures: 9 },
];

/** Activité de communication de la semaine : publications et lectures. */
export default function ActivityChart() {
  return (
    <div role="img" aria-label={tr("charts.activityAria")} className="mt-3 h-60">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={DATA} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="gLect" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CHART.accent} stopOpacity={0.55} /><stop offset="100%" stopColor={CHART.accent} stopOpacity={0.02} /></linearGradient>
            <linearGradient id="gPub" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CHART.ink} stopOpacity={0.35} /><stop offset="100%" stopColor={CHART.ink} stopOpacity={0.02} /></linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="jour" tick={{ fill: CHART.text, fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: CHART.text, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />
          <Tooltip {...tooltipStyle} cursor={{ stroke: CHART.accent, strokeDasharray: 4 }} />
          <Area type="monotone" dataKey="lectures" name="Lectures" stroke={CHART.accent} strokeWidth={2.5} fill="url(#gLect)" animationDuration={1100} />
          <Area type="monotone" dataKey="publications" name="Publications" stroke={CHART.ink} strokeWidth={2} fill="url(#gPub)" animationDuration={1100} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
