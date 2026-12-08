import { useMemo, useState } from "react";
import { fmt, garageWorks } from "../lib";
import { Card, Pill, Stat } from "../components/ui";

const STATUS_TONE = { "выполнено": "ok", "просрочено": "risk", "в работе": "warn", "запланировано": "ok" } as const;

export default function Garage() {
  const all = useMemo(() => garageWorks(), []);
  const [status, setStatus] = useState("Все статусы");
  const [kind, setKind] = useState("Все виды");
  const rows = all.filter((w) => (status === "Все статусы" || w.status === status) && (kind === "Все виды" || w.kind === kind));
  const cnt = (s: string) => all.filter((w) => w.status === s).length;

  const weeks = useMemo(() => {
    const m = new Map<string, { plan: number; done: number; late: number; start: string }>();
    for (const w of all) {
      const d = new Date(w.planned + "T00:00:00Z");
      const day = (d.getUTCDay() + 6) % 7;
      const mon = new Date(d.getTime() - day * 86400000);
      const key = mon.toISOString().slice(0, 10);
      const e = m.get(key) || { plan: 0, done: 0, late: 0, start: key };
      e.plan++;
      if (w.status === "выполнено") e.done++;
      if (w.status === "просрочено") e.late++;
      m.set(key, e);
    }
    return [...m.values()].sort((a, b) => a.start.localeCompare(b.start));
  }, [all]);
  const maxWeek = Math.max(...weeks.map((w) => w.plan), 1);

  const kinds = [
    { kind: "ТО-1", period: "каждые 250 мч", hours: 8 },
    { kind: "ТО-2", period: "каждые 500 мч", hours: 16 },
    { kind: "ТО-3", period: "каждые 1 000 мч", hours: 24 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="mono">гараж · планирование ТОиР</p>
          <h1 className="h2 mt-1">План и факт технического обслуживания</h1>
          <p className="small muted mt-1">Демонстрационные данные: выгрузки из Гаража нет. Логика экрана — по описанию модуля из документации.</p>
        </div>
        <span className="pill dark">синтетика</span>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
        <Stat label="Работ в плане" value={fmt(all.length)} sub={fmt(weeks.length) + " недель"} />
        <Stat label="Выполнено" value={fmt(cnt("выполнено"))} sub={fmt((cnt("выполнено") / all.length) * 100, 0) + " % плана"} />
        <Stat label="Просрочено" value={fmt(cnt("просрочено"))} sub="дата прошла, факта нет" tone="risk" />
        <Stat label="В работе" value={fmt(cnt("в работе"))} sub="начаты, не закрыты" tone="warn" />
        <Stat label="Запланировано" value={fmt(cnt("запланировано"))} sub="на будущие недели" />
      </div>

      <Card title="план и факт по неделям">
        <div className="flex items-end gap-2" style={{ height: 160 }}>
          {weeks.map((w) => (
            <div key={w.start} style={{ flex: 1, textAlign: "center" }} title={w.start + ": план " + w.plan + ", выполнено " + w.done + ", просрочено " + w.late}>
              <div style={{ display: "flex", justifyContent: "center", gap: 2, alignItems: "flex-end", height: 120 }}>
                <div style={{ width: 7, height: Math.max(2, (w.plan / maxWeek) * 118), background: "#d8d4cb" }} />
                <div style={{ width: 7, height: Math.max(2, (w.done / maxWeek) * 118), background: "#2f7d4f" }} />
                <div style={{ width: 7, height: Math.max(2, (w.late / maxWeek) * 118), background: "#c8381f" }} />
              </div>
              <div className="mono" style={{ fontSize: 8, marginTop: 4 }}>{w.start.slice(5)}</div>
            </div>
          ))}
        </div>
        <div className="flex gap-4 small muted" style={{ marginTop: 8 }}>
          <span className="flex items-center gap-1"><i style={{ width: 8, height: 8, background: "#d8d4cb", display: "inline-block" }} /> план</span>
          <span className="flex items-center gap-1"><i style={{ width: 8, height: 8, background: "#2f7d4f", display: "inline-block" }} /> выполнено</span>
          <span className="flex items-center gap-1"><i style={{ width: 8, height: 8, background: "#c8381f", display: "inline-block" }} /> просрочено</span>
        </div>
      </Card>

      <Card pad>
        <div className="flex flex-wrap gap-2">
          <select className="inp" style={{ width: 200 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            {["Все статусы", "выполнено", "в работе", "просрочено", "запланировано"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <select className="inp" style={{ width: 160 }} value={kind} onChange={(e) => setKind(e.target.value)}>
            {["Все виды", "ТО-1", "ТО-2", "ТО-3"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <span className="pill" style={{ marginLeft: "auto" }}>{fmt(rows.length)} работ</span>
        </div>
      </Card>

      <Card title="реестр работ" pad={false}>
        <div style={{ maxHeight: 520, overflow: "auto" }}>
          <table className="t" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={{ textAlign: "left", padding: "10px 14px" }}>Машина</th><th style={{ textAlign: "left" }}>Вид</th><th style={{ textAlign: "left" }}>План</th><th style={{ textAlign: "left" }}>Факт</th><th style={{ textAlign: "left" }}>Статус</th><th style={{ textAlign: "left" }}>Исполнитель</th><th style={{ textAlign: "right", paddingRight: 14 }}>Норматив, ч</th></tr></thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.id + w.planned} style={{ borderTop: "1px solid var(--color-line)" }}>
                  <td style={{ padding: "9px 14px" }}><b>{w.equip}</b> <span className="muted">{w.model}</span></td>
                  <td>{w.kind}</td>
                  <td className="mono">{w.planned}</td>
                  <td className="mono">{w.fact ?? "—"}</td>
                  <td><Pill tone={STATUS_TONE[w.status]}>{w.status}</Pill></td>
                  <td className="muted">{w.crew}</td>
                  <td style={{ textAlign: "right", paddingRight: 14 }}>{w.hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="виды работ">
        <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          {kinds.map((k) => {
            const ws = all.filter((w) => w.kind === k.kind);
            return (
              <div key={k.kind}>
                <p className="mono">{k.kind}</p>
                <div className="h3" style={{ marginTop: 4 }}>{k.period}</div>
                <p className="small muted" style={{ marginTop: 4 }}>{fmt(ws.length)} работ в плане · {k.hours} ч норматив · выполнено {fmt(ws.filter((w) => w.status === "выполнено").length)}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
