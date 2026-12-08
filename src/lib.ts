import data from "./data/barometr.json";

export type Rec = (typeof data.records)[number];
export type DT = (typeof data.downtimes)[number];
export const D = data;
export const months: string[] = data.months;
export const records: Rec[] = data.records as Rec[];
export const downtimes: DT[] = data.downtimes as DT[];

export const fmt = (n: number, d = 0) =>
  n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (n: number, d = 1) => fmt(n, d) + " %";
export const monthRu = (ym: string) => {
  const [y, m] = ym.split("-");
  const names = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  return names[Number(m) - 1] + " " + y.slice(2);
};
export const NODES = ["Двигатель", "Трансмиссия", "Мост передний", "Мост задний"];
export const MODELS = [...new Set(records.map((r) => r.model))].sort();
export const EQUIPS = [...new Set(records.map((r) => r.equip))].sort((a, b) => Number(a) - Number(b));

export const zone = (wear: number): "ok" | "warn" | "risk" =>
  wear < 50 ? "ok" : wear < 90 ? "warn" : "risk";
export const ZONE_LABEL = { ok: "0–50 % · норма", warn: "50–90 % · наблюдение", risk: "> 90 % · риск" };
export const ZONE_COLOR = { ok: "#2f7d4f", warn: "#c98a17", risk: "#c8381f" };

export const byNode = () =>
  NODES.map((node) => {
    const rs = records.filter((r) => r.node === node);
    const ds = downtimes.filter((d) => d.node === node);
    const hours = ds.reduce((s, d) => s + d.hours, 0);
    return {
      node,
      units: rs.length,
      avgWear: rs.reduce((s, r) => s + r.wear, 0) / (rs.length || 1),
      over90: rs.filter((r) => r.wear > 90).length,
      hours: +hours.toFixed(1),
      events: ds.length,
      avgDur: ds.length ? +(hours / ds.length).toFixed(2) : 0,
    };
  }).sort((a, b) => b.hours - a.hours);

export const zones = () => {
  const z = { ok: 0, warn: 0, risk: 0 };
  for (const r of records) z[zone(r.wear)]++;
  return z;
};

export const downtimeMonths = () => {
  const idx = new Map(months.map((m, i) => [m, i]));
  const out = months.map(() => ({ total: 0, byNode: {} as Record<string, number> }));
  for (const d of downtimes) {
    const i = idx.get(d.date.slice(0, 7));
    if (i === undefined) continue;
    out[i].total += d.hours;
    out[i].byNode[d.node] = (out[i].byNode[d.node] || 0) + d.hours;
  }
  return out;
};

export const topEquip = (limit = 5) => {
  const m = new Map<string, { hours: number; events: number; byNode: Record<string, number> }>();
  for (const d of downtimes) {
    const e = m.get(d.equip) || { hours: 0, events: 0, byNode: {} };
    e.hours += d.hours;
    e.events++;
    e.byNode[d.node] = (e.byNode[d.node] || 0) + d.hours;
    m.set(d.equip, e);
  }
  return [...m.entries()]
    .map(([equip, v]) => {
      const worst = Object.entries(v.byNode).sort((a, b) => b[1] - a[1])[0];
      return { equip, hours: +v.hours.toFixed(1), events: v.events, worst: worst?.[0] || "", worstHours: +(worst?.[1] || 0).toFixed(1) };
    })
    .sort((a, b) => b.hours - a.hours)
    .slice(0, limit);
};

export const unitView = (equip: string) => ({
  equip,
  model: records.find((r) => r.equip === equip)?.model || "",
  recs: records.filter((r) => r.equip === equip),
  dts: downtimes.filter((d) => d.equip === equip).sort((a, b) => b.date.localeCompare(a.date)),
  hours: +downtimes.filter((d) => d.equip === equip).reduce((s, d) => s + d.hours, 0).toFixed(1),
});

export const repeatFailures = (days = 14, minHours = 4, minGap = 2) => {
  const rows: Array<{ equip: string; node: string; a: string; b: string; gap: number }> = [];
  const groups = new Map<string, DT[]>();
  for (const d of downtimes) {
    const k = d.equip + "|" + d.node;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(d);
  }
  for (const [k, list] of groups) {
    const arr = [...list].sort((x, y) => x.date.localeCompare(y.date));
    for (let i = 1; i < arr.length; i++) {
      const gap = Math.round((new Date(arr[i].date).getTime() - new Date(arr[i - 1].date).getTime()) / 86400000);
      if (gap >= minGap && gap <= days && arr[i - 1].hours >= minHours) {
        const [equip, node] = k.split("|");
        rows.push({ equip, node, a: arr[i - 1].date, b: arr[i].date, gap });
      }
    }
  }
  return rows;
};

export const forecast = (horizon = 12) =>
  records
    .map((r) => {
      const rate = r.perMonth > 0 ? r.perMonth : 0;
      const left = Math.max(0, r.normative - r.last);
      const monthsLeft = rate > 0 ? left / rate : Infinity;
      return { ...r, monthsLeft: monthsLeft === Infinity ? null : +monthsLeft.toFixed(1) };
    })
    .filter((r) => r.monthsLeft !== null && r.monthsLeft <= horizon)
    .sort((a, b) => (a.monthsLeft ?? 0) - (b.monthsLeft ?? 0));

export const recommendations = () => {
  const out: Array<{ title: string; detail: string; priority: "высокий" | "средний" | "низкий"; why: string }> = [];
  const over = records.filter((r) => r.wear >= 100).sort((a, b) => b.wear - a.wear);
  for (const r of over.slice(0, 4)) {
    out.push({
      title: "Провести диагностику узла",
      detail: r.equip + " · " + r.node + " — наработка " + fmt(r.last) + " ч при нормативе " + fmt(r.normative) + " ч (" + pct(r.wear, 0) + ")",
      priority: "высокий",
      why: "Наработка больше нормативной: риск внепланового отказа",
    });
  }
  const soon = forecast(6).filter((r) => r.wear < 100).slice(0, 3);
  for (const r of soon) {
    out.push({
      title: "Запланировать ремонт до достижения норматива",
      detail: r.equip + " · " + r.node + " — осталось " + fmt(r.monthsLeft || 0, 1) + " мес. при темпе " + fmt(r.perMonth, 0) + " ч/мес. (износ " + pct(r.wear, 0) + ")",
      priority: "средний",
      why: "Расчётная дата перехода норматива — в пределах полугода",
    });
  }
  const nodes = byNode();
  const worstNode = nodes[0];
  if (worstNode) {
    out.push({
      title: "Разобрать структуру простоев по узлу",
      detail: worstNode.node + " — " + fmt(worstNode.hours) + " ч, " + fmt(worstNode.events) + " событий, средняя длительность " + fmt(worstNode.avgDur, 2) + " ч",
      priority: "средний",
      why: "Наибольший вклад в простои парка",
    });
  }
  const reps = repeatFailures(14);
  if (reps.length) {
    out.push({
      title: "Проверить повторные отказы",
      detail: reps.length + " повторных событий с интервалом до 14 дней; худшее — " + reps[0].equip + " · " + reps[0].node,
      priority: "высокий",
      why: "Повтор после ремонта обычно означает неверную причину или некачественный ремонт",
    });
  }
  const top = topEquip(1)[0];
  if (top) {
    out.push({
      title: "Вывести машину в приоритет ТОиР",
      detail: top.equip + " — " + fmt(top.hours) + " ч простоя, " + fmt(top.events) + " событий; основной узел: " + top.worst,
      priority: "высокий",
      why: "Максимальные потери парка",
    });
  }
  return out;
};
