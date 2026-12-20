"use client";
import { tr } from "@/lib/i18n-core";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { CHART, tooltipStyle } from "./theme";

/** Répartition comptes actifs / désactivés, total au centre. */
export default function StatusDonut({ actifs, inactifs }: { actifs: number; inactifs: number }) {
  const total = actifs + inactifs;
  const data = [{ name: tr("charts.active"), value: actifs, color: CHART.accent }, { name: tr("charts.disabled"), value: inactifs, color: CHART.ink }];
  return (
    <div role="img" aria-label={tr("charts.accountsAria", { active: actifs, disabled: inactifs })} className="relative mt-3 h-52">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={total ? data : [{ name: tr("charts.none"), value: 1, color: CHART.sand }]} dataKey="value" innerRadius="62%" outerRadius="88%" paddingAngle={actifs > 0 && inactifs > 0 ? 3 : 0} stroke="none" animationDuration={900}>
            {(total ? data : [{ color: CHART.sand }]).map((d, i) => <Cell key={i} fill={d.color} />)}
          </Pie>
          {total > 0 && <Tooltip {...tooltipStyle} />}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div><div className="font-display text-3xl font-bold text-accent-dark">{total}</div><div className="text-xs uppercase tracking-wider text-soft">comptes</div></div>
      </div>
      <ul className="absolute inset-x-0 -bottom-6 flex justify-center gap-4 text-xs text-soft">
        {data.map((d) => <li key={d.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: d.color }} />{d.name} ({d.value})</li>)}
      </ul>
    </div>
  );
}
