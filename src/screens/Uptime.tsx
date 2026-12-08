import { useMemo, useState } from "react";
import { D, fmt, monthRu, months, MODELS, NODES, records } from "../lib";
import { Card, Stat } from "../components/ui";

const PALETTE = ["#0b0b0c", "#7a4a2a", "#c98a17", "#2f7d4f", "#2b5b8f", "#8d3b6b", "#5a5a54", "#a0522d", "#3f6f6a", "#8a8f2a"];

export default function Uptime() {
  const [node, setNode] = useState("Двигатель");
  const [model, setModel] = useState("Все");

  const list = useMemo(
    () => records.filter((r) => r.node === node && (model === "Все" || r.model === model)),
    [node, model],
  );
  const max = Math.max(...list.map((r) => Math.max(...r.series)), 1);
  const w = 900, h = 300, padL = 52, padB = 26, padT = 10;
  const x = (i: number) => padL + (i / Math.max(1, months.length - 1)) * (w - padL - 10);
  const y = (v: number) => padT + (1 - v / max) * (h - padT - padB);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="mono">наработка узлов</p>
          <h1 className="h2 mt-1">Наработка во времени</h1>
          <p className="small muted mt-1">Источник: импорт наработок по узлам · {months.length} месяцев · средняя по парку {fmt(list.reduce((s, r) => s + r.last, 0) / (list.length || 1))} мч</p>
        </div>
        <div className="flex gap-2">
          <select className="inp" style={{ width: 180 }} value={node} onChange={(e) => setNode(e.target.value)}>{NODES.map((n) => <option key={n}>{n}</option>)}</select>
          <select className="inp" style={{ width: 140 }} value={model} onChange={(e) => setModel(e.target.value)}><option>Все</option>{MODELS.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <Stat label="Единиц техники" value={fmt(list.length)} sub={model === "Все" ? "R1700 и ST14" : model} />
        <Stat label="Средняя наработка" value={fmt(list.reduce((s, r) => s + r.last, 0) / (list.length || 1)) + " мч"} sub={"норматив " + fmt(list[0]?.normative ?? 0) + " ч"} />
        <Stat label="Выше норматива" value={fmt(list.filter((r) => r.wear >= 100).length)} sub={"из " + list.length + " · " + node.toLowerCase()} tone="risk" />
        <Stat label="Максимум" value={fmt(Math.max(...list.map((r) => r.last), 0)) + " мч"} sub={list.slice().sort((a, b) => b.last - a.last)[0]?.equip ?? ""} />
      </div>

      <Card title={"динамика наработки · " + node.toLowerCase()} right={<span className="pill">{list.length} линий</span>}>
        <svg viewBox={"0 0 " + w + " " + h} style={{ width: "100%", height: 320 }}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line x1={padL} x2={w - 10} y1={y(max * f)} y2={y(max * f)} stroke="#d8d4cb" strokeDasharray="3 3" />
              <text x={padL - 8} y={y(max * f) + 3} textAnchor="end" fontSize="9" fill="#6f6c66">{fmt(max * f / 1000, 0)}k</text>
            </g>
          ))}
          {months.map((m, i) => (i % 3 === 0 ? <text key={m} x={x(i)} y={h - 8} textAnchor="middle" fontSize="9" fill="#6f6c66">{monthRu(m)}</text> : null))}
          {list.map((r, idx) => {
            const d = r.series.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
            return (
              <g key={r.equip + r.node}>
                <path d={d} fill="none" stroke={PALETTE[idx % PALETTE.length]} strokeWidth="1.6" opacity=".85" />
                {r.series.map((v, i) => (i % 3 === 0 ? <circle key={i} cx={x(i)} cy={y(v)} r="2" fill={PALETTE[idx % PALETTE.length]} /> : null))}
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap gap-2" style={{ marginTop: 8 }}>
          {list.map((r, idx) => (
            <span key={r.equip + r.node} className="mono" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <i style={{ width: 10, height: 3, background: PALETTE[idx % PALETTE.length], display: "inline-block" }} /> {r.equip} ({r.model})
            </span>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 two">
        <Card title="распределение простоев по наработке" right={<span className="pill">{fmt(D.totals.events)} событий</span>}>
          <HistogramBars />
        </Card>
        <Card title="как читать">
          <p className="small">
            Каждая линия — машина. Рост наработки близок к линейному; расхождение темпов показывает, где узел вырабатывает ресурс быстрее.
          </p>
          <p className="small muted" style={{ marginTop: 8 }}>
            Выбросы на графике — смена узла или перерыв в импорте наработок. В прототипе такие точки не сглаживаются.
          </p>
        </Card>
      </div>
    </div>
  );
}

function HistogramBars() {
  const hb = useMemo(() => {
    const all = records;
    const maxUp = Math.max(...all.map((r) => r.last), 1);
    const step = Math.ceil(maxUp / 10 / 1000) * 1000;
    const bins = Array.from({ length: 10 }, (_, i) => ({ lo: i * step, hi: (i + 1) * step, n: 0 }));
    return { step, bins };
  }, []);
  return (
    <div>
      <p className="small muted">События простоев, сгруппированные по наработке узла на дату события (шаг {fmt(hb.step / 1000)} тыс. мч).</p>
      <HistogramInner />
    </div>
  );
}

function HistogramInner() {
  const data = useMemo(() => {
    const maxUp = Math.max(...records.map((r) => r.last), 1);
    const step = Math.ceil(maxUp / 10 / 1000) * 1000;
    const bins = Array.from({ length: 10 }, (_, i) => ({ lo: i * step, hi: (i + 1) * step, n: 0 }));
    for (const d of D.downtimes) {
      const rec = records.find((r) => r.equip === d.equip && r.node === d.node);
      if (!rec) continue;
      const ym = d.date.slice(0, 7);
      const i0 = Math.max(0, months.indexOf(ym));
      const up = rec.series[i0] ?? rec.last;
      const i = Math.min(9, Math.max(0, Math.floor(up / step)));
      bins[i].n++;
    }
    return bins;
  }, []);
  const max = Math.max(...data.map((b) => b.n), 1);
  return (
    <div className="flex items-end gap-1" style={{ height: 150, marginTop: 10 }}>
      {data.map((b, i) => (
        <div key={i} style={{ flex: 1, textAlign: "center" }} title={fmt(b.lo / 1000) + "–" + fmt(b.hi / 1000) + " тыс. мч: " + b.n}>
          <div style={{ height: Math.max(2, (b.n / max) * 120), background: "var(--color-ink)", borderRadius: 2 }} />
          <div className="mono" style={{ fontSize: 8, marginTop: 4 }}>{fmt(b.lo / 1000)}</div>
        </div>
      ))}
    </div>
  );
}
