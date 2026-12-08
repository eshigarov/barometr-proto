import { byNode, D, downtimeMonths, fmt, monthRu, NODES, repeatFailures, topEquip } from "../lib";
import { Card, HBars, Pill } from "../components/ui";

const COLORS: Record<string, string> = { "Двигатель": "#0b0b0c", "Трансмиссия": "#7a4a2a", "Мост передний": "#c98a17", "Мост задний": "#8d8d86" };

export default function Downtime() {
  const nodes = byNode();
  const rows = downtimeMonths();
  const max = Math.max(...rows.map((r) => r.total), 1);
  const reps = repeatFailures(14, 4, 2);
  const top = topEquip(6);

  return (
    <div className="space-y-4">
      <div>
        <p className="mono">простои оборудования</p>
        <h1 className="h2 mt-1">Структура и динамика простоев</h1>
        <p className="small muted mt-1">{fmt(D.totals.downtime)} ч за период · {fmt(D.totals.events)} событий · источник: АСУ ГР</p>
      </div>

      <div className="grid gap-4 two">
        <Card title="динамика по месяцам" right={<span className="pill">{rows.length} мес.</span>}>
          <div className="flex items-end gap-1" style={{ height: 190 }}>
            {rows.map((r, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end" }} title={monthRu(D.months[i]) + " — " + fmt(r.total, 0) + " ч"}>
                {NODES.map((n) => (
                  <div key={n} style={{ height: ((r.byNode[n] || 0) / max) * 165, background: COLORS[n] }} />
                ))}
              </div>
            ))}
          </div>
          <div className="flex justify-between mono" style={{ marginTop: 6 }}>
            <span>{monthRu(D.months[0])}</span>
            <span>{monthRu(D.months[Math.floor(D.months.length / 2)])}</span>
            <span>{monthRu(D.months[D.months.length - 1])}</span>
          </div>
          <div className="flex flex-wrap gap-3 small muted" style={{ marginTop: 10 }}>
            {NODES.map((n) => (
              <span key={n} className="flex items-center gap-1"><i style={{ width: 8, height: 8, background: COLORS[n], display: "inline-block", borderRadius: 2 }} />{n}</span>
            ))}
          </div>
        </Card>

        <Card title="по узлам">
          <HBars items={nodes.map((n) => ({ label: n.node, value: n.hours, extra: fmt(n.events) + " событий · " + fmt(n.avgDur, 2) + " ч средняя", color: COLORS[n.node] }))} unit="ч" />
        </Card>
      </div>

      <div className="grid gap-4 two">
        <Card title="топ машин по потерям">
          <div className="space-y-2">
            {top.map((t, i) => (
              <div key={t.equip} className="flex items-baseline justify-between gap-3 small">
                <span><span className="mono" style={{ marginRight: 6 }}>{i + 1}</span><b>{t.equip}</b> · <span className="muted">{t.worst}</span></span>
                <span><b>{fmt(t.hours)}</b> ч · <span className="muted">{fmt(t.events)} соб.</span></span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="повторные отказы" right={<Pill tone={reps.length ? "risk" : "ok"}>{fmt(reps.length)}</Pill>}>
          <p className="small muted">Повтор после ремонта: предыдущий простой был не короче 4 ч, новый отказ — через 2–14 дней. Признак неверной причины или некачественного ремонта.</p>
          <div className="space-y-2" style={{ marginTop: 10, maxHeight: 190, overflow: "auto" }}>
            {reps.slice(0, 8).map((r, i) => (
              <div key={i} className="small flex justify-between gap-3">
                <span><b>{r.equip}</b> · {r.node}</span>
                <span className="mono">{r.a} → {r.b} · {r.gap} дн.</span>
              </div>
            ))}
            {!reps.length && <p className="small">Повторов не найдено.</p>}
          </div>
        </Card>
      </div>

      <Card title="свод по узлам" pad={false}>
        <table className="t" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={{ textAlign: "left", padding: "10px 14px" }}>Узел</th><th style={{ textAlign: "right" }}>Машин</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>События</th><th style={{ textAlign: "right" }}>Средняя, ч</th><th style={{ textAlign: "right", paddingRight: 14 }}>Выше 90 % износа</th></tr></thead>
          <tbody>
            {nodes.map((n) => (
              <tr key={n.node} style={{ borderTop: "1px solid var(--color-line)" }}>
                <td style={{ padding: "9px 14px" }}><b>{n.node}</b></td>
                <td style={{ textAlign: "right" }}>{n.units}</td>
                <td style={{ textAlign: "right" }}>{fmt(n.hours)}</td>
                <td style={{ textAlign: "right" }}>{fmt(n.events)}</td>
                <td style={{ textAlign: "right" }}>{fmt(n.avgDur, 2)}</td>
                <td style={{ textAlign: "right", paddingRight: 14 }}>{n.over90} из {n.units}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
