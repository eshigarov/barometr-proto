import { useMemo, useState } from "react";
import { D, fmt, pct, recommendations, records } from "../lib";
import { Card, Pill } from "../components/ui";

const TONE = { "высокий": "risk", "средний": "warn", "низкий": "ok" } as const;

export default function Recommendations({ go }: { go: (id: string) => void }) {
  const overCount = useMemo(() => records.filter((r) => r.wear >= 100).length, []);
  const all = useMemo(() => recommendations(), []);
  const [p, setP] = useState("Все");
  const rows = p === "Все" ? all : all.filter((r) => r.priority === p);

  return (
    <div className="space-y-4">
      <div>
        <p className="mono">рекомендации по ТОиР</p>
        <h1 className="h2 mt-1">Что сделать по данным</h1>
        <p className="small muted mt-1">Правила расчёта: износ выше норматива, прогноз перехода, вклад в простои, повторные отказы. Это не ИИ-ответ, а прозрачная логика — чтобы можно было проверить каждую строку.</p>
      </div>

      <div className="flex gap-2">
        {["Все", "высокий", "средний", "низкий"].map((x) => (
          <button key={x} className={"btn btn-xs " + (p === x ? "btn-primary" : "btn-ghost")} onClick={() => setP(x)}>{x === "Все" ? "Все" : x}</button>
        ))}
        <span className="pill" style={{ marginLeft: "auto" }}>{fmt(rows.length)} рекомендаций</span>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 1fr" }}>
        {rows.map((r, i) => (
          <Card key={i} right={<Pill tone={TONE[r.priority]}>{r.priority}</Pill>} title={r.title}>
            <p className="small" style={{ marginTop: 6 }}>{r.detail}</p>
            <p className="mono" style={{ marginTop: 8 }}>почему: {r.why}</p>
          </Card>
        ))}
      </div>

      <Card title="эффект на парк">
        <div className="grid gap-4 two">
          <div><p className="mono">простои</p><div className="h3">{fmt(D.totals.downtime)} ч</div><p className="small muted">за период</p></div>
          <div><p className="mono">узлы за нормативом</p><div className="h3">{fmt(overCount)} из {fmt(D.totals.nodes)}</div><p className="small muted">требуют диагностики</p></div>
          <div><p className="mono">база эффекта</p><div className="h3">−20–30 %</div><p className="small muted">снижение внеплановых простоев, концепция ИЗО</p></div>
        </div>
        <button className="btn btn-xs btn-ghost" style={{ marginTop: 14 }} onClick={() => go("method")}>методика и ограничения →</button>
      </Card>
    </div>
  );
}
