import { useMemo, useState } from "react";
import { MODELS, NODES, fmt, records, zone, pct } from "../lib";
import { Card, Pill } from "../components/ui";

type Sort = "wear" | "last" | "toLimit";

export default function Priority({ go }: { go: (id: string) => void }) {
  const [model, setModel] = useState("Все");
  const [node, setNode] = useState("Все");
  const [z, setZ] = useState("Все");
  const [sort, setSort] = useState<Sort>("wear");

  const rows = useMemo(() => {
    let list = records.slice();
    if (model !== "Все") list = list.filter((r) => r.model === model);
    if (node !== "Все") list = list.filter((r) => r.node === node);
    if (z !== "Все") list = list.filter((r) => zone(r.wear) === z);
    list.sort((a, b) => sort === "wear" ? b.wear - a.wear : sort === "last" ? b.last - a.last : (a.toLimit ?? 999) - (b.toLimit ?? 999));
    return list;
  }, [model, node, z, sort]);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="mono">приоритизация оборудования</p>
          <h1 className="h2 mt-1">Что обслуживать в первую очередь</h1>
          <p className="small muted mt-1">Сортировка по износу: наработка узла к нормативу. Клик по строке открывает карточку машины.</p>
        </div>
        <span className="pill">строк: {fmt(rows.length)} из {fmt(records.length)}</span>
      </div>

      <Card pad>
        <div className="flex flex-wrap gap-2">
          <select className="inp" style={{ width: 160 }} value={model} onChange={(e) => setModel(e.target.value)}>
            <option>Все</option>{MODELS.map((m) => <option key={m}>{m}</option>)}
          </select>
          <select className="inp" style={{ width: 190 }} value={node} onChange={(e) => setNode(e.target.value)}>
            <option>Все</option>{NODES.map((n) => <option key={n}>{n}</option>)}
          </select>
          <select className="inp" style={{ width: 200 }} value={z} onChange={(e) => setZ(e.target.value)}>
            <option>Все</option><option value="ok">0–50 % · норма</option><option value="warn">50–90 % · наблюдение</option><option value="risk">&gt; 90 % · риск</option>
          </select>
          <select className="inp" style={{ width: 220 }} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="wear">по износу</option>
            <option value="last">по наработке</option>
            <option value="toLimit">по остатку до норматива</option>
          </select>
        </div>
      </Card>

      <Card pad={false}>
        <div style={{ maxHeight: 640, overflow: "auto" }}>
          <table className="t" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ position: "sticky", top: 0, background: "var(--color-paper)", zIndex: 1 }}>
                <th style={{ textAlign: "left", padding: "10px 14px" }}>Машина</th>
                <th style={{ textAlign: "left" }}>Модель</th>
                <th style={{ textAlign: "left" }}>Узел</th>
                <th style={{ textAlign: "right" }}>Наработка, ч</th>
                <th style={{ textAlign: "right" }}>Норматив, ч</th>
                <th style={{ textAlign: "right" }}>Износ</th>
                <th style={{ textAlign: "right" }}>До норматива, мес.</th>
                <th style={{ textAlign: "left", paddingRight: 14 }}>Зона</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.equip + r.node} style={{ cursor: "pointer", borderTop: "1px solid var(--color-line)" }} onClick={() => go("machine:" + r.equip)}>
                  <td style={{ padding: "9px 14px" }}><b>{r.equip}</b></td>
                  <td className="muted">{r.model}</td>
                  <td>{r.node}</td>
                  <td style={{ textAlign: "right" }}>{fmt(r.last)}</td>
                  <td style={{ textAlign: "right" }} className="muted">{fmt(r.normative)}</td>
                  <td style={{ textAlign: "right" }}><b>{pct(r.wear, 0)}</b></td>
                  <td style={{ textAlign: "right" }}>{r.wear >= 100 ? "за нормативом" : r.toLimit === null ? "—" : fmt(r.toLimit, 1)}</td>
                  <td style={{ paddingRight: 14 }}>
                    <Pill tone={zone(r.wear)}>{zone(r.wear) === "ok" ? "норма" : zone(r.wear) === "warn" ? "наблюдение" : "риск"}</Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
