import { byNode, D, fmt, records, zones, topEquip, pct } from "../lib";
import { Card, Stat, HBars, ZoneBar, Pill } from "../components/ui";

export default function Overview({ go }: { go: (id: string) => void }) {
  const z = zones();
  const nodes = byNode();
  const top = topEquip(5);
  const avgWear = records.reduce((s, r) => s + r.wear, 0) / records.length;
  const over = records.filter((r) => r.wear > 90);
  const riskWorst = [...over].sort((a, b) => b.wear - a.wear).slice(0, 3);

  return (
    <div className="space-y-4">
      <div>
        <p className="mono">барометр · индекс здоровья оборудования</p>
        <h1 className="h2 mt-1">Парк ПДМ: состояние и приоритеты</h1>
        <p className="small muted mt-1">
          {D.meta.perimeter} · {D.totals.units} машин · {D.totals.nodes} узлов · период {D.meta.period}
        </p>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <Stat label="Машин в периметре" value={fmt(D.totals.units)} sub="ПДМ · R1700 и ST14" />
        <Stat label="Средний износ парка" value={pct(avgWear, 0)} sub="наработка к нормативу" tone={avgWear > 90 ? "risk" : avgWear > 60 ? "warn" : undefined} />
        <Stat label="Узлов выше 90 %" value={fmt(over.length)} sub={"из " + D.totals.nodes + " · " + pct((over.length / D.totals.nodes) * 100, 0)} tone="risk" />
        <Stat label="Простои за период" value={fmt(D.totals.downtime) + " ч"} sub={fmt(D.totals.events) + " событий"} />
        <Stat label="Средняя длительность" value={fmt(D.totals.downtime / D.totals.events, 2) + " ч"} sub="на одно событие" />
      </div>

      <div className="grid gap-4 two">
        <Card title="простои по узлам" right={<span className="pill">{fmt(D.totals.downtime)} ч</span>}>
          <HBars items={nodes.map((n) => ({ label: n.node, value: n.hours, extra: fmt(n.events) + " событий · средняя " + fmt(n.avgDur, 2) + " ч · машин " + n.units }))} unit="ч" />
          <button className="btn btn-xs btn-ghost" style={{ marginTop: 14 }} onClick={() => go("downtime")}>разобрать простои →</button>
        </Card>

        <div className="space-y-4">
          <Card title="зоны износа">
            <ZoneBar z={z} />
            <p className="small muted" style={{ marginTop: 10 }}>Порог риска — 90 % нормативной наработки узла.</p>
          </Card>
          <Card title="топ-5 машин по простоям">
            <div className="space-y-2">
              {top.map((t, i) => (
                <button key={t.equip} className="w-full flex items-baseline justify-between gap-3 small" style={{ background: "none", border: 0, padding: 0, textAlign: "left" }} onClick={() => go("machine:" + t.equip)}>
                  <span><span className="mono" style={{ marginRight: 6 }}>{i + 1}</span>{t.equip} · <span className="muted">{t.worst}</span></span>
                  <b>{fmt(t.hours)} ч</b>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card title="что требует внимания" right={<button className="btn btn-xs btn-ghost" onClick={() => go("priority")}>вся приоритизация →</button>}>
        <div className="space-y-2">
          {riskWorst.map((r) => (
            <div key={r.equip + r.node} className="flex items-center justify-between gap-3 small">
              <span><b>{r.equip}</b> · {r.node}</span>
              <span className="flex items-center gap-2">
                <span className="mono">{fmt(r.last)} / {fmt(r.normative)} ч</span>
                <Pill tone="risk">{pct(r.wear, 0)}</Pill>
              </span>
            </div>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          Правило: узел с наработкой выше норматива попадает в список диагностики до планирования следующего ТОиР.
        </p>
      </Card>
    </div>
  );
}
