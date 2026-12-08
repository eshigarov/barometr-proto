import fs from "fs";
const html = fs.readFileSync(new URL("../../../barometr-ai/prototype.html", import.meta.url), "utf8");
const grab = (name) => {
  const key = "const " + name + " = ";
  const i = html.indexOf(key);
  if (i < 0) throw new Error("not found " + name);
  const s = html.slice(i + key.length);
  let depth = 0;
  for (let j = 0; j < s.length; j++) {
    const ch = s[j];
    if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") {
      depth--;
      if (depth === 0) return JSON.parse(s.slice(0, j + 1));
    }
  }
  throw new Error("unbalanced " + name);
};
const op = grab("OPERATING_DATA");
const dt = grab("DOWNTIMES_DATA");
const months = op.months.map((m) => m.slice(0, 7));
const recs = op.data.map((r) => {
  const series = op.months.map((m) => +(r.months[m] ?? 0));
  const last = series[series.length - 1];
  const wear = r.normative ? (last / r.normative) * 100 : 0;
  const d1 = series[series.length - 1] - series[series.length - 2];
  const d2 = series[series.length - 2] - series[series.length - 3];
  const d3 = series[series.length - 3] - series[series.length - 4];
  const avg = Math.max(0, (d1 + d2 + d3) / 3);
  const left = Math.max(0, r.normative - last);
  return {
    equip: String(r.equip_num), model: r.model, type: r.type, node: r.node,
    normative: r.normative, series, last: +last.toFixed(1), wear: +wear.toFixed(1),
    perMonth: +avg.toFixed(1), toLimit: avg > 0 ? +(left / avg).toFixed(1) : null,
  };
});
const downtimes = dt.map((d) => ({ equip: String(d.equip_num), node: d.downtime_name, date: d.date, hours: +d.hours.toFixed(2) }));
const eqSet = [...new Set(recs.map((r) => r.equip))].sort();
const units = eqSet.map((e) => {
  const rs = recs.filter((r) => r.equip === e);
  return { equip: e, model: rs[0].model, type: rs[0].type, nodes: rs.map((r) => r.node) };
});
const totalDowntime = +downtimes.reduce((s, d) => s + d.hours, 0).toFixed(1);
const out = {
  meta: {
    product: "Тайга.Барометр",
    method: "ИЗО 2.0 · индекс здоровья оборудования",
    perimeter: "ПДМ · рудник Таймырский (пилот ЗФ)",
    period: months[0] + " — " + months[months.length - 1],
    sources: ["АСУ ГР — простои", "Импорт наработок по узлам", "SAP EAM — замечания (пилот)"],
    built: new Date().toISOString().slice(0, 10),
  },
  months,
  records: recs,
  units,
  downtimes,
  totals: { units: units.length, nodes: recs.length, downtime: totalDowntime, events: downtimes.length },
};
fs.writeFileSync(new URL("../src/data/barometr.json", import.meta.url), JSON.stringify(out));
console.log("records", recs.length, "units", units.length, "downtimes", downtimes.length, "hours", totalDowntime);
