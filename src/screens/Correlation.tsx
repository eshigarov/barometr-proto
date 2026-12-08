import { useMemo } from "react";
import { correlation, fmt } from "../lib";
import { Card, Stat } from "../components/ui";

export default function Correlation() {
  const c = useMemo(() => correlation(), []);
  const w = 900, h = 320, padL = 56, padB = 30, padT = 12;
  const maxX = Math.max(...c.pts.map((p) => p.x), 1);
  const maxY = Math.max(...c.pts.map((p) => p.y), 1);
  const sx = (v: number) => padL + (v / maxX) * (w - padL - 14);
  const sy = (v: number) => padT + (1 - v / maxY) * (h - padT - padB);
  const x1 = 0, x2 = maxX;
  const y1 = c.intercept + c.slope * x1, y2 = c.intercept + c.slope * x2;

  return (
    <div className="space-y-4">
      <div>
        <p className="mono">корреляция · наработка ↔ простои</p>
        <h1 className="h2 mt-1">Связана ли наработка с длительностью простоя</h1>
        <p className="small muted mt-1">Пары «наработка узла на дату события — длительность события». {fmt(c.n)} наблюдений.</p>
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <Stat label="Коэффициент Пирсона (r)" value={fmt(c.r, 3)} sub={c.strength + (c.r >= 0 ? ", положительная" : ", отрицательная")} />
        <Stat label="Интерпретация" value={Math.abs(c.r) < 0.2 ? "связи нет" : Math.abs(c.r) < 0.4 ? "слабая связь" : "связь заметна"} sub="порог практической значимости |r| ≥ 0,2" />
        <Stat label="Наклон линии" value={fmt(c.slope, 4)} sub="ч простоя на 1 мч наработки" />
      </div>

      <Card title="диаграмма рассеяния" right={<span className="pill">{fmt(c.pts.length)} точек</span>}>
        <svg viewBox={"0 0 " + w + " " + h} style={{ width: "100%", height: 340 }}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line x1={padL} x2={w - 14} y1={sy(maxY * f)} y2={sy(maxY * f)} stroke="#d8d4cb" strokeDasharray="3 3" />
              <text x={padL - 8} y={sy(maxY * f) + 3} textAnchor="end" fontSize="9" fill="#6f6c66">{fmt(maxY * f, 0)}</text>
            </g>
          ))}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <text key={f} x={sx(maxX * f)} y={h - 8} textAnchor="middle" fontSize="9" fill="#6f6c66">{fmt(maxX * f / 1000, 0)}k</text>
          ))}
          {c.pts.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="1.9" fill="#0b0b0c" opacity=".38" />)}
          <line x1={sx(x1)} y1={sy(y1)} x2={sx(x2)} y2={sy(y2)} stroke="#ff5a1f" strokeWidth="1.8" />
        </svg>
        <p className="mono" style={{ marginTop: 6 }}>по оси X — наработка, мч · по оси Y — длительность простоя, ч · оранжевая линия — регрессия</p>
      </Card>

      <Card title="что это значит">
        <p className="small">
          {Math.abs(c.r) < 0.2
            ? "Связи между наработкой и длительностью простоя нет. Длительность определяется другими факторами: качеством обслуживания, условиями эксплуатации, наличием запчастей."
            : "Связь есть, но её силы недостаточно для прогноза только по наработке: нужны дефекты, условия эксплуатации и история ремонтов."}
        </p>
        <p className="small muted" style={{ marginTop: 8 }}>
          Поэтому в «Прогнозе отказов» используется темп наработки, а не корреляция: для планирования ТОиР важна дата подхода к нормативу, а не объяснение длительности.
        </p>
      </Card>
    </div>
  );
}
