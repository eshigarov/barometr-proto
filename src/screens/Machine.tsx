import { useMemo, useState } from "react";
import { EQUIPS, fmt, monthRu, pct, unitEhi, unitKtg, unitView, unitStatus, zone, D } from "../lib";
import { Card, Pill, Sparkline, HBars } from "../components/ui";

export default function Machine({ equip, go }: { equip: string; go: (id: string) => void }) {
  const [cur, setCur] = useState(equip);
  const u = useMemo(() => unitView(cur), [cur]);
  const statuses = useMemo(() => unitStatus(), []);
  const worst = useMemo(() => [...u.recs].sort((a, b) => b.wear - a.wear || (a.toLimit ?? 999) - (b.toLimit ?? 999))[0], [u]);
  const nodeHours = useMemo(() => u.recs.map((r) => ({
    node: r.node,
    value: u.dts.filter((d) => d.node === r.node).reduce((s, d) => s + d.hours, 0),
  })), [u]);
  const lastEvents = u.dts.slice(0, 12);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="mono">карточка машины</p>
          <h1 className="h2 mt-1">{cur} · {u.model}</h1>
          <p className="small muted mt-1">{D.meta.perimeter} · {u.recs.length} узла · простои {fmt(u.hours)} ч за период</p>
          <div className="flex flex-wrap gap-2" style={{ marginTop: 8 }}>
            <span className="pill">ИЗО: {fmt(unitEhi(cur))}</span>
            <span className="pill">КТГ: {pct(unitKtg(cur), 1)}</span>
            <span className="pill">простои: {fmt(u.hours)} ч</span>
          </div>
        </div>
        <select className="inp" style={{ width: 180 }} value={cur} onChange={(e) => setCur(e.target.value)}>
          {EQUIPS.map((e) => <option key={e}>{e}</option>)}
        </select>
      </div>

      <Card title="выбор борта" right={<span className="pill">клик по номеру</span>}>
        <div className="flex flex-wrap gap-2">
          {statuses.map((s) => (
            <button key={s.equip} onClick={() => setCur(s.equip)}
              className="btn btn-xs"
              style={{ borderColor: s.equip === cur ? "var(--color-ink)" : "var(--color-line)", background: s.equip === cur ? "var(--color-ink)" : "transparent", color: s.equip === cur ? "var(--color-paper)" : "inherit" }}>
              <i style={{ width: 8, height: 8, borderRadius: 4, display: "inline-block", background: s.zone === "ok" ? "#2f7d4f" : s.zone === "warn" ? "#c98a17" : "#c8381f" }} />
              {s.equip} · {pct(s.wear, 0)}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))" }}>
        {u.recs.map((r) => (
          <Card key={r.node} title={r.node} right={<Pill tone={zone(r.wear)}>{pct(r.wear, 0)}</Pill>}>
            <div className="flex items-baseline justify-between">
              <span className="h3">{fmt(r.last)} ч</span>
              <span className="small muted">из {fmt(r.normative)}</span>
            </div>
            <div style={{ marginTop: 8 }}><Sparkline values={r.series} color={zone(r.wear) === "risk" ? "#c8381f" : "#0b0b0c"} /></div>
            <p className="mono" style={{ marginTop: 6 }}>{monthRu(D.months[0])} → {monthRu(D.months[D.months.length - 1])} · темп {fmt(r.perMonth, 0)} ч/мес.</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 two">
        <Card title="простои по узлам машины">
          <HBars items={nodeHours.map((n) => ({ label: n.node, value: n.value, extra: fmt(u.dts.filter((d) => d.node === n.node).length) + " событий" }))} unit="ч" />
          <div className="card pad" style={{ marginTop: 14, background: "rgba(11,11,12,.03)" }}>
            <p className="mono">вывод</p>
            <p className="small" style={{ marginTop: 6 }}>
              Критичный узел — <b>{worst?.node}</b>: {pct(worst?.wear || 0, 0)} норматива,
              остаток {worst?.toLimit === null ? "—" : fmt(worst?.toLimit || 0, 1) + " мес."} при текущем темпе.
            </p>
          </div>
        </Card>

        <Card title="история простоев" pad={false}>
          <div style={{ maxHeight: 340, overflow: "auto" }}>
            <table className="t" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><th style={{ textAlign: "left", padding: "9px 14px" }}>Дата</th><th style={{ textAlign: "left" }}>Узел</th><th style={{ textAlign: "right", paddingRight: 14 }}>Часы</th></tr></thead>
              <tbody>
                {lastEvents.map((d, i) => (
                  <tr key={i} style={{ borderTop: "1px solid var(--color-line)" }}>
                    <td style={{ padding: "8px 14px" }} className="mono">{d.date}</td>
                    <td>{d.node}</td>
                    <td style={{ textAlign: "right", paddingRight: 14 }}>{fmt(d.hours, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <button className="btn btn-xs btn-ghost" onClick={() => go("priority")}>← ко всей приоритизации</button>
    </div>
  );
}
