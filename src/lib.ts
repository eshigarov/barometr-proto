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

export const unitStatus = () => {
  return EQUIPS.map((e) => {
    const rs = records.filter((r) => r.equip === e);
    const worst = [...rs].sort((a, b) => b.wear - a.wear)[0];
    const hours = downtimes.filter((d) => d.equip === e).reduce((s, d) => s + d.hours, 0);
    return {
      equip: e,
      model: rs[0]?.model || "",
      wear: worst?.wear ?? 0,
      worstNode: worst?.node ?? "",
      avgWear: rs.reduce((s, r) => s + r.wear, 0) / (rs.length || 1),
      toLimit: worst?.toLimit ?? null,
      hours: +hours.toFixed(1),
      zone: zone(worst?.wear ?? 0),
    };
  });
};

export const traffic = () => {
  const u = unitStatus();
  return {
    ok: u.filter((x) => x.zone === "ok"),
    warn: u.filter((x) => x.zone === "warn"),
    risk: u.filter((x) => x.zone === "risk"),
  };
};

export const avgUptime = () => {
  const perUnit = EQUIPS.map((e) => {
    const rs = records.filter((r) => r.equip === e);
    return rs.reduce((s, r) => s + r.last, 0) / (rs.length || 1);
  });
  return perUnit.reduce((s, v) => s + v, 0) / (perUnit.length || 1);
};

export const seriesAt = (rec: Rec, dateISO: string) => {
  const ym = dateISO.slice(0, 7);
  let i = months.indexOf(ym);
  if (i < 0) i = months.length - 1;
  return rec.series[i] ?? rec.last;
};

export const downtimeHistogram = (bins = 10) => {
  const maxUp = Math.max(...records.map((r) => r.last), 1);
  const step = Math.ceil(maxUp / bins / 1000) * 1000 || 1000;
  const out = Array.from({ length: bins }, (_, i) => ({ lo: i * step, hi: (i + 1) * step, n: 0, h: 0 }));
  for (const d of downtimes) {
    const rec = records.find((r) => r.equip === d.equip && r.node === d.node);
    if (!rec) continue;
    const up = seriesAt(rec, d.date);
    const i = Math.min(bins - 1, Math.max(0, Math.floor(up / step)));
    out[i].n++;
    out[i].h += d.hours;
  }
  return { step, bins: out };
};

export const correlation = () => {
  const pts: Array<{ x: number; y: number }> = [];
  for (const d of downtimes) {
    const rec = records.find((r) => r.equip === d.equip && r.node === d.node);
    if (!rec) continue;
    pts.push({ x: seriesAt(rec, d.date), y: d.hours });
  }
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const p of pts) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) ** 2;
    syy += (p.y - my) ** 2;
  }
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const slope = sxx ? sxy / sxx : 0;
  const intercept = my - slope * mx;
  const strength = Math.abs(r) < 0.2 ? "очень слабая" : Math.abs(r) < 0.4 ? "слабая" : Math.abs(r) < 0.6 ? "умеренная" : "заметная";
  return { r, slope, intercept, pts, strength, n };
};

export const anomalies = () => {
  const rows: Array<{ equip: string; node: string; date: string; hours: number; kind: string; detail: string }> = [];
  for (const d of downtimes) {
    const same = downtimes.filter((x) => x.node === d.node);
    const med = [...same].sort((a, b) => a.hours - b.hours)[Math.floor(same.length / 2)]?.hours ?? 0;
    if (d.hours >= Math.max(8, med * 4)) rows.push({ equip: d.equip, node: d.node, date: d.date, hours: d.hours, kind: "аномально долгий простой", detail: "медиана по узлу " + fmt(med, 2) + " ч" });
  }
  const over = records.filter((r) => r.wear >= 120).map((r) => ({ equip: r.equip, node: r.node, date: months[months.length - 1], hours: r.last, kind: "наработка выше 120 % норматива", detail: pct(r.wear, 0) + " · " + fmt(r.normative) + " ч норматив" }));
  return [
    ...rows.sort((a, b) => b.hours - a.hours),
    ...over.sort((a, b) => b.hours - a.hours),
  ];
};

/** Индекс здоровья: остаток ресурса в % норматива (0 — ресурс исчерпан). */
export const ehi = (wear: number) => Math.max(0, Math.round(100 - wear));
export const unitEhi = (equip: string) => {
  const rs = records.filter((r) => r.equip === equip);
  return Math.round(rs.reduce((s, r) => s + ehi(r.wear), 0) / (rs.length || 1));
};

/** КТГ — расчётно по простоям: (календарь − простои) / календарь. */
export const KTG_HOURS = months.length * 730;
export const unitKtg = (equip: string) => {
  const h = downtimes.filter((d) => d.equip === equip).reduce((s, d) => s + d.hours, 0);
  return Math.max(0, Math.min(100, ((KTG_HOURS - h) / KTG_HOURS) * 100));
};
export const avgKtg = () => EQUIPS.reduce((s, e) => s + unitKtg(e), 0) / (EQUIPS.length || 1);

/** Гараж: демонстрационный план ТОиР (выгрузки нет). */
export type GarageWork = {
  id: string; equip: string; model: string; kind: string; planned: string; fact: string | null;
  status: "выполнено" | "просрочено" | "запланировано" | "в работе"; crew: string; hours: number;
};
export const garageWorks = (): GarageWork[] => {
  const today = new Date("2026-12-08T00:00:00Z");
  const kinds = [
    { kind: "ТО-1", period: 250, hours: 8 },
    { kind: "ТО-2", period: 500, hours: 16 },
    { kind: "ТО-3", period: 1000, hours: 24 },
  ];
  const out: GarageWork[] = [];
  EQUIPS.forEach((e, i) => {
    const model = records.find((r) => r.equip === e)?.model ?? "";
    kinds.forEach((k, j) => {
      const offset = -26 + ((i * 7 + j * 19) % 70);
      const d = new Date(today.getTime() + offset * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const past = d < today;
      const r = (i + j) % 7;
      const status: GarageWork["status"] = past ? (r === 0 || r === 5 ? "просрочено" : r === 1 ? "в работе" : "выполнено") : "запланировано";
      const fact = status === "выполнено" ? new Date(d.getTime() + 86400000).toISOString().slice(0, 10) : null;
      out.push({
        id: e + "-" + k.kind,
        equip: e, model, kind: k.kind, planned: iso, fact, status,
        crew: "Бригада " + (1 + ((i + j) % 3)), hours: k.hours,
      });
    });
  });
  return out.sort((a, b) => a.planned.localeCompare(b.planned));
};
