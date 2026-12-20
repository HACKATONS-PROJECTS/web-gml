"use client";
import { tr } from "@/lib/i18n-core";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART, tooltipStyle } from "./theme";

type Row = { role: string; utilisateurs: number };

/** Nombre d'utilisateurs par rôle (barres horizontales, le rôle le plus peuplé en or plein). */
export default function RolesBarChart({ data }: { data: Row[] }) {
  const max = Math.max(...data.map((d) => d.utilisateurs));
  return (
    <div role="img" aria-label={tr("charts.usersByRole") + data.map((d) => `${d.role} ${d.utilisateurs}`).join(", ")} style={{ height: Math.max(180, data.length * 44 + 30) }} className="mt-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16, top: 4, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke={CHART.grid} />
          <XAxis type="number" allowDecimals={false} domain={[0, Math.max(max, 1)]} tick={{ fill: CHART.text, fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="role" width={130} tick={{ fill: CHART.ink, fontSize: 13 }} axisLine={false} tickLine={false} />
          <Tooltip {...tooltipStyle} />
          <Bar dataKey="utilisateurs" name="Utilisateurs" radius={[0, 6, 6, 0]} barSize={18} animationDuration={900}>
            {data.map((d) => <Cell key={d.role} fill={d.utilisateurs === max ? CHART.accent : CHART.accentLight} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
