import { useMemo } from "react";
import { fmt, pct, records, zone, months } from "../lib";
import { Card, HBars, Pill } from "../components/ui";

export default function Forecast({ go }: { go: (id: string) => void }) {
  const data = useMemo(() => {
    const list = records.map((r) => {
      const rate = Math.max(0, r.perMonth);
      const left = Math.max(0, r.normative - r.last);
      const m = rate > 0 ? left / rate : Infinity;
      return { ...r, monthsLeft: Number.isFinite(m) ? m : null };
    });
    const buckets = Array.from({ length: 13 }, (_, i) => ({ m: i, n: 0, h: 0 }));
    for (const r of list) {
      if (r.wear >= 100) buckets[0].n++;
      else if (r.monthsLeft !== null && r.monthsLeft <= 12) {
        const b = Math.max(1, Math.ceil(r.monthsLeft));
        buckets[b].n++;
        buckets[b].h += r.normative - r.last;
      }
    }
    const upcoming = list
      .filter((r) => r.monthsLeft !== null && r.monthsLeft > 0 && r.monthsLeft <= 12)
      .sort((a, b) => (a.monthsLeft ?? 0) - (b.monthsLeft ?? 0))
      .slice(0, 14);
    return { buckets, upcoming, over: list.filter((r) => r.wear >= 100) };
  }, []);

  const lastMonth = months[months.length - 1];
  const maxN = Math.max(...data.buckets.map((b) => b.n), 1);

  return (
    <div className="space-y-4">
      <div>
        <p className="mono">прогноз отказов · статистика наработки</p>
        <h1 className="h2 mt-1">Когда узлы дойдут до норматива</h1>
        <p className="small muted mt-1">
          Оценка по среднему темпу наработки за последние 3 месяца. Данные по {lastMonth}. Прогноз — не гарантия отказа, а повод запланировать диагностику.
        </p>
      </div>

      <div className="grid gap-4 two">
        <Card title="распределение по месяцам до норматива" right={<span className="pill">узлов в прогнозе: {fmt(data.buckets.reduce((s, b) => s + b.n, 0))}</span>}>
          <div className="flex items-end gap-1" style={{ height: 150 }}>
            {data.buckets.map((b) => (
              <div key={b.m} style={{ flex: 1, textAlign: "center" }} title={(b.m === 0 ? "уже за нормативом" : "через " + b.m + " мес.") + ": " + b.n}>
                <div style={{ height: Math.max(2, (b.n / maxN) * 118), background: b.m === 0 ? "#c8381f" : "var(--color-ink)", borderRadius: 2 }} />
                <div className="mono" style={{ fontSize: 9, marginTop: 4 }}>{b.m === 0 ? "сейчас" : b.m}</div>
              </div>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>Красный столбец — узлы, уже превысившие норматив. Остальные — расчётный месяц перехода.</p>
        </Card>

        <Card title="сводка риска">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between"><span className="small">Уже за нормативом</span><b className="h3">{fmt(data.over.length)}</b></div>
            <div className="flex items-baseline justify-between"><span className="small">Перейдут в ближайшие 6 мес.</span><b className="h3">{fmt(data.buckets.slice(1, 7).reduce((s, b) => s + b.n, 0))}</b></div>
            <div className="flex items-baseline justify-between"><span className="small">Перейдут за 6–12 мес.</span><b className="h3">{fmt(data.buckets.slice(7).reduce((s, b) => s + b.n, 0))}</b></div>
            <div className="flex items-baseline justify-between"><span className="small">Остаточный ресурс, ч</span><b className="h3">{fmt(data.buckets.reduce((s, b) => s + b.h, 0))}</b></div>
          </div>
          <p className="small muted" style={{ marginTop: 12 }}>
            Приоритет — узлы с высоким темпом наработки и большой стоимостью простоя. Темп берётся из импорта наработок, а не из паспортных данных.
          </p>
        </Card>
      </div>

      <Card title="ближайшие к нормативу" pad={false}>
        <div style={{ overflow: "auto" }}>
          <table className="t" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={{ textAlign: "left", padding: "10px 14px" }}>Машина</th><th style={{ textAlign: "left" }}>Узел</th><th style={{ textAlign: "right" }}>Наработка</th><th style={{ textAlign: "right" }}>Износ</th><th style={{ textAlign: "right" }}>Темп, ч/мес.</th><th style={{ textAlign: "right" }}>Осталось, мес.</th><th style={{ paddingRight: 14 }}>Статус</th></tr></thead>
            <tbody>
              {data.upcoming.map((r) => (
                <tr key={r.equip + r.node} style={{ borderTop: "1px solid var(--color-line)", cursor: "pointer" }} onClick={() => go("machine:" + r.equip)}>
                  <td style={{ padding: "9px 14px" }}><b>{r.equip}</b></td>
                  <td>{r.node}</td>
                  <td style={{ textAlign: "right" }}>{fmt(r.last)}</td>
                  <td style={{ textAlign: "right" }}>{pct(r.wear, 0)}</td>
                  <td style={{ textAlign: "right" }}>{fmt(r.perMonth, 0)}</td>
                  <td style={{ textAlign: "right" }}><b>{fmt(r.monthsLeft ?? 0, 1)}</b></td>
                  <td style={{ paddingRight: 14 }}><Pill tone={zone(r.wear)}>{zone(r.wear) === "risk" ? "риск" : "наблюдение"}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
