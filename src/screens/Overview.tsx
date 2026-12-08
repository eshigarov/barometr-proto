import { useState } from "react";
import { avgUptime, avgKtg, byNode, correlation, D, downtimes, ehi, EQUIPS, fmt, records, repeatFailures, topEquip, pct, zones, zone } from "../lib";
import { Card, Stat, HBars, ZoneBar, Pill } from "../components/ui";

const DOT = { ok: "#2f7d4f", warn: "#c98a17", risk: "#c8381f" };

export default function Overview({ go }: { go: (id: string) => void }) {
  const z = zones();
  const [tlNode, setTlNode] = useState("Двигатель");
  const tlUnits = EQUIPS.map((e) => {
    const rec = records.find((r) => r.equip === e && r.node === tlNode);
    const series = rec?.series ?? [];
    const delta = series.length > 1 ? series[series.length - 1] - series[series.length - 2] : 0;
    const hours = downtimes.filter((d) => d.equip === e && d.node === tlNode).reduce((x, d) => x + d.hours, 0);
    const z = !rec || delta <= 0 ? "nodata" : zone(rec.wear);
    return { equip: e, model: rec?.model ?? "", wear: rec?.wear ?? 0, ehi: rec ? ehi(rec.wear) : 0, last: rec?.last ?? 0, normative: rec?.normative ?? 0, hours, zone: z as "ok" | "warn" | "risk" | "nodata" };
  });
  const tl = {
    ok: tlUnits.filter((x) => x.zone === "ok"),
    warn: tlUnits.filter((x) => x.zone === "warn"),
    risk: tlUnits.filter((x) => x.zone === "risk"),
    nodata: tlUnits.filter((x) => x.zone === "nodata"),
  };
  const reps = repeatFailures(14, 4, 2).length;
  const nodes = byNode();
  const top = topEquip(5);
  const avgWear = records.reduce((s, r) => s + r.wear, 0) / records.length;
  const c = correlation();
  const over = records.filter((r) => r.wear > 90);
  const riskWorst = [...over].sort((a, b) => b.wear - a.wear).slice(0, 3);
  const avg = avgUptime();
  const avgEhi = records.reduce((s, r) => s + ehi(r.wear), 0) / records.length;
  const ktg = avgKtg();

  return (
    <div className="space-y-4">
      <div>
        <p className="mono">барометр · индекс здоровья оборудования</p>
        <h1 className="h2 mt-1">Парк ПДМ: состояние и приоритеты</h1>
        <p className="small muted mt-1">
          {D.meta.perimeter} · {D.totals.units} машин · {D.totals.nodes} узлов · период {D.meta.period}
        </p>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
        <Stat label="Простой всего, событий" value={fmt(D.totals.events)} sub={"длительность " + fmt(D.totals.downtime) + " ч"} />
        <Stat label="Единиц техники" value={fmt(D.totals.units)} sub="ПДМ · R1700 и ST14" />
        <Stat label="Средняя наработка" value={fmt(avg) + " мч"} sub={"из " + fmt(records[0]?.normative ?? 0) + " ч норматива"} />
        <Stat label="Средний износ парка" value={pct(avgWear, 0)} sub="наработка к нормативу" tone={avgWear > 90 ? "risk" : avgWear > 60 ? "warn" : undefined} />
        <Stat label="Индекс здоровья" value={fmt(avgEhi, 0)} sub="остаток ресурса, % норматива" tone={avgEhi < 20 ? "risk" : avgEhi < 50 ? "warn" : undefined} />
        <Stat label="КТГ · расчёт" value={pct(ktg, 1)} sub="по простоям, не факт из системы" />
        <Stat label="Узлов выше 90 %" value={fmt(over.length)} sub={"из " + D.totals.nodes} tone="risk" />
      </div>

      <Card title="светофор парка" right={
        <select className="inp" style={{ width: 180 }} value={tlNode} onChange={(e) => setTlNode(e.target.value)}>
          {["Двигатель", "Трансмиссия", "Мост передний", "Мост задний"].map((n) => <option key={n}>{n}</option>)}
        </select>
      }>
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
          {([
            { k: "ok", title: "зелёная", hint: "0–50 % — плановое обслуживание" },
            { k: "warn", title: "жёлтая", hint: "50–90 % — наблюдение" },
            { k: "risk", title: "красная", hint: "> 90 % — диагностика" },
            { k: "nodata", title: "серая", hint: "нет данных за последний месяц" },
          ] as const).map((g) => {
            const list = tl[g.k];
            return (
              <div key={g.k}>
                <div className="flex items-center gap-2">
                  <span style={{ width: 10, height: 10, borderRadius: 5, background: g.k === "nodata" ? "#9b9791" : DOT[g.k], display: "inline-block" }} />
                  <b className="small">{g.title}</b>
                  <span className="pill" style={{ marginLeft: "auto" }}>{list.length}</span>
                </div>
                <p className="mono" style={{ marginTop: 3, minHeight: 26 }}>{g.hint}</p>
                <div className="space-y-2" style={{ marginTop: 6 }}>
                  {list.map((u) => (
                    <button key={u.equip} onClick={() => go("machine:" + u.equip)}
                      className="card"
                      style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 10px", borderLeft: "3px solid " + (g.k === "nodata" ? "#9b9791" : DOT[g.k]) }}>
                      <div className="flex items-baseline justify-between gap-2">
                        <b style={{ fontSize: 16 }}>{u.equip}</b>
                        <span className="mono">{u.model}</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2" style={{ marginTop: 4 }}>
                        <span className="mono">ИЗО</span>
                        <b style={{ fontSize: 13 }}>{fmt(u.ehi)}</b>
                      </div>
                      <div className="mono" style={{ marginTop: 2 }}>{fmt(u.last)} / {fmt(u.normative)} мч · {pct(u.wear, 0)}</div>
                      <div className="mono">простои · {fmt(u.hours)} ч</div>
                    </button>
                  ))}
                  {!list.length && <p className="small muted">нет машин</p>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          Плитка — машина. Клик открывает карточку борта. Серая зона — по узлу нет прироста наработки за последний месяц.
        </p>
      </Card>

      <div className="grid gap-4 two">
        <Card title="простои по узлам" right={<span className="pill">{fmt(D.totals.downtime)} ч</span>}>
          <HBars items={nodes.map((n) => ({ label: n.node, value: n.hours, extra: fmt(n.events) + " событий · средняя " + fmt(n.avgDur, 2) + " ч · машин " + n.units }))} unit="ч" />
          <button className="btn btn-xs btn-ghost" style={{ marginTop: 14 }} onClick={() => go("downtime")}>разобрать простои →</button>
        </Card>

        <div className="space-y-4">
          <Card title="ассистент · быстрые действия">
            <p className="small" style={{ marginTop: 4 }}>
              Средняя наработка {fmt(avg)} мч, это {pct(avgWear, 0)} норматива. {fmt(over.length)} узлов из {D.totals.nodes} выше 90 %.
              Повторных отказов после ремонта — {fmt(reps)}. Связь наработки и длительности простоя: r = {fmt(c.r, 2)}.
            </p>
            <div className="flex flex-wrap gap-2" style={{ marginTop: 10 }}>
              <button className="btn btn-xs btn-ghost" onClick={() => go("downtime")}>📊 Простои</button>
              <button className="btn btn-xs btn-ghost" onClick={() => go("priority")}>⚠️ Превышение</button>
              <button className="btn btn-xs btn-ghost" onClick={() => go("anomalies")}>🔍 Аномалии</button>
              <button className="btn btn-xs btn-ghost" onClick={() => go("machine:" + (top[0]?.equip ?? ""))}>🏆 Топ-5</button>
              <button className="btn btn-xs btn-ghost" onClick={() => go("recommendations")}>💡 Рекомендации</button>
            </div>
            <p className="mono" style={{ marginTop: 8 }}>ответы собраны правилами по данным, без LLM</p>
          </Card>
          <Card title="зоны износа">
            <ZoneBar z={z} />
          </Card>
        </div>
      </div>

      <div className="grid gap-4 two">
        <Card title="топ-5 машин по простоям">
          <div className="space-y-2">
            {top.map((tt, i) => (
              <button key={tt.equip} className="w-full flex items-baseline justify-between gap-3 small" style={{ background: "none", border: 0, padding: 0, textAlign: "left" }} onClick={() => go("machine:" + tt.equip)}>
                <span><span className="mono" style={{ marginRight: 6 }}>{i + 1}</span>{tt.equip} · <span className="muted">{tt.worst}</span></span>
                <b>{fmt(tt.hours)} ч</b>
              </button>
            ))}
          </div>
        </Card>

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
        </Card>
      </div>
    </div>
  );
}
