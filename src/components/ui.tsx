import React from "react";

export const Card = ({ title, right, children, pad = true, style }: { title?: string; right?: React.ReactNode; children: React.ReactNode; pad?: boolean; style?: React.CSSProperties }) => (
  <div className="card" style={style}>
    {(title || right) && (
      <div className="flex items-center justify-between gap-3" style={{ padding: "14px 20px 0" }}>
        {title && <p className="mono">{title}</p>}
        {right}
      </div>
    )}
    <div className={pad ? "pad" : ""}>{children}</div>
  </div>
);

export const Stat = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "risk" | "warn" | "ok" }) => (
  <div className="card pad" style={{ minWidth: 0 }}>
    <p className="mono">{label}</p>
    <div className="h2" style={{ marginTop: 6, fontSize: 26, color: tone === "risk" ? "#b3301a" : tone === "warn" ? "#8a5c0a" : undefined }}>{value}</div>
    {sub && <p className="small muted" style={{ marginTop: 4 }}>{sub}</p>}
  </div>
);

export const Sparkline = ({ values, height = 34, color = "#0b0b0c", fill = "rgba(11,11,12,.06)" }: { values: number[]; height?: number; color?: string; fill?: string }) => {
  const w = 120, h = height;
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values.map((v, i) => [ (i / Math.max(1, values.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6) ]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return (
    <svg width="100%" height={h} viewBox={"0 0 " + w + " " + h} preserveAspectRatio="none" style={{ display: "block" }}>
      <path d={d + " L " + w + " " + h + " L 0 " + h + " Z"} fill={fill} />
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

export const HBars = ({ items, unit = "", max }: { items: Array<{ label: string; value: number; extra?: string; color?: string }>; unit?: string; max?: number }) => {
  const m = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label}>
          <div className="flex items-baseline justify-between gap-3 small">
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.label}</span>
            <b style={{ whiteSpace: "nowrap" }}>{i.value.toLocaleString("ru-RU", { maximumFractionDigits: 0 })} {unit}</b>
          </div>
          <div style={{ height: 6, background: "rgba(11,11,12,.06)", borderRadius: 3, marginTop: 3 }}>
            <div style={{ width: Math.max(2, (i.value / m) * 100) + "%", height: 6, borderRadius: 3, background: i.color || "var(--color-ink)" }} />
          </div>
          {i.extra && <p className="mono" style={{ marginTop: 2 }}>{i.extra}</p>}
        </div>
      ))}
    </div>
  );
};

export const ZoneBar = ({ z }: { z: { ok: number; warn: number; risk: number } }) => {
  const total = z.ok + z.warn + z.risk || 1;
  const seg = [
    { k: "ok", v: z.ok, c: "#2f7d4f", l: "0–50 %" },
    { k: "warn", v: z.warn, c: "#c98a17", l: "50–90 %" },
    { k: "risk", v: z.risk, c: "#c8381f", l: "> 90 %" },
  ];
  return (
    <div>
      <div style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden" }}>
        {seg.map((s) => (
          <div key={s.k} title={s.l + ": " + s.v} style={{ width: (s.v / total) * 100 + "%", background: s.c }} />
        ))}
      </div>
      <div className="flex gap-4 small muted" style={{ marginTop: 8 }}>
        {seg.map((s) => (
          <span key={s.k} className="flex items-center gap-1">
            <i style={{ width: 8, height: 8, borderRadius: 2, background: s.c, display: "inline-block" }} /> {s.l}: <b style={{ color: "var(--color-ink)" }}>{s.v}</b>
          </span>
        ))}
      </div>
    </div>
  );
};

export const Pill = ({ tone, children }: { tone?: "risk" | "warn" | "ok"; children: React.ReactNode }) => (
  <span className="pill" style={tone ? { borderColor: "transparent", background: tone === "risk" ? "#fbe9e5" : tone === "warn" ? "#fbf1dc" : "#e8f3ec", color: tone === "risk" ? "#a52d16" : tone === "warn" ? "#7d5209" : "#235f3c" } : undefined}>{children}</span>
);
