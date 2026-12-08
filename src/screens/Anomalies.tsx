import { useMemo, useState } from "react";
import { anomalies, fmt, zones } from "../lib";
import { Card, Pill } from "../components/ui";

export default function Anomalies() {
  const all = useMemo(() => anomalies(), []);
  const [kind, setKind] = useState("Все");
  const kinds = ["Все", "аномально долгий простой", "наработка выше 120 % норматива"];
  const rows = kind === "Все" ? all : all.filter((r) => r.kind === kind);
  const z = zones();

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="mono">аномалии</p>
          <h1 className="h2 mt-1">Что выбивается из общей картины</h1>
          <p className="small muted mt-1">Два правила: простой не короче 8 ч и в 4 раза выше медианы узла; наработка выше 120 % норматива.</p>
        </div>
        <span className="pill">{fmt(rows.length)} записей</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {kinds.map((k) => (
          <button key={k} className={"btn btn-xs " + (kind === k ? "btn-primary" : "btn-ghost")} onClick={() => setKind(k)}>{k}</button>
        ))}
        <span className="pill" style={{ marginLeft: "auto" }}>зон: норма {z.ok} · наблюдение {z.warn} · риск {z.risk}</span>
      </div>

      <Card title="реестр аномалий" pad={false}>
        <div style={{ maxHeight: 620, overflow: "auto" }}>
          <table className="t" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={{ textAlign: "left", padding: "10px 14px" }}>Машина</th><th style={{ textAlign: "left" }}>Узел</th><th style={{ textAlign: "left" }}>Дата</th><th style={{ textAlign: "left" }}>Тип</th><th style={{ textAlign: "right" }}>Часы / наработка</th><th style={{ textAlign: "left", paddingRight: 14 }}>Комментарий</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} style={{ borderTop: "1px solid var(--color-line)" }}>
                  <td style={{ padding: "9px 14px" }}><b>{r.equip}</b></td>
                  <td>{r.node}</td>
                  <td className="mono">{r.date}</td>
                  <td><Pill tone={r.kind.includes("наработка") ? "risk" : "warn"}>{r.kind.includes("наработка") ? "превышение" : "долгий простой"}</Pill></td>
                  <td style={{ textAlign: "right" }}>{fmt(r.hours, 1)}</td>
                  <td style={{ paddingRight: 14 }} className="muted">{r.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
