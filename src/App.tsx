import { useState } from "react";
import { D, EQUIPS, fmt } from "./lib";
import Overview from "./screens/Overview";
import Priority from "./screens/Priority";
import Forecast from "./screens/Forecast";
import Downtime from "./screens/Downtime";
import Machine from "./screens/Machine";
import Recommendations from "./screens/Recommendations";
import Method from "./screens/Method";
import Uptime from "./screens/Uptime";
import Correlation from "./screens/Correlation";
import Anomalies from "./screens/Anomalies";
import Garage from "./screens/Garage";

const NAV = [
  { group: "Обзор", items: [ { id: "overview", label: "Парк ПДМ" } ] },
  { group: "Надёжность", items: [
    { id: "priority", label: "Приоритизация" },
    { id: "forecast", label: "Прогноз отказов" },
    { id: "uptime", label: "Наработка" },
    { id: "downtime", label: "Простои" },
    { id: "correlation", label: "Корреляция" },
    { id: "anomalies", label: "Аномалии" },
  ]},
  { group: "Оборудование", items: [ { id: "machine", label: "Карточка машины" } ] },
  { group: "Гараж", items: [ { id: "garage", label: "План ТОиР" } ] },
  { group: "Решения", items: [ { id: "recommendations", label: "Рекомендации" } ] },
  { group: "Данные", items: [ { id: "method", label: "Методика и источники" } ] },
];

export default function App() {
  const [route, setRoute] = useState("overview");
  const go = (id: string) => {
    setRoute(id);
    const main = document.querySelector(".main");
    if (main) main.scrollTop = 0;
  };
  const base = route.split(":")[0];

  return (
    <div className="app">
      <header className="top">
        <div className="mark">Б</div>
        <div className="brand">
          <div className="brand-title">Барометр · ИЗО</div>
          <div className="mono sub">индекс здоровья оборудования · пилот ЗФ</div>
        </div>
        <div style={{ marginLeft: "auto" }} className="flex items-center gap-2">
          <span className="pill hide-sm">ПДМ · Таймырский</span>
          <span className="pill hide-sm">данные: {D.meta.period}</span>
          <span className="pill dark">{fmt(D.totals.units)} машин</span>
        </div>
      </header>

      <div className="shell">
        <aside className="side">
          <div className="space-y-5">
            {NAV.map((g) => (
              <div key={g.group}>
                <p className="mono" style={{ marginBottom: 6 }}>{g.group.toLowerCase()}</p>
                <div className="space-y-1">
                  {g.items.map((it) => {
                    const active = base === it.id;
                    return (
                      <button key={it.id} onClick={() => go(it.id === "machine" ? "machine:" + EQUIPS[0] : it.id)}
                        style={{
                          display: "block", width: "100%", textAlign: "left", border: "1px solid transparent",
                          borderRadius: 10, padding: "8px 10px", fontSize: 13.5, fontWeight: active ? 600 : 500,
                          background: active ? "var(--color-ink)" : "transparent", color: active ? "var(--color-paper)" : "inherit",
                        }}>{it.label}</button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="card pad" style={{ marginTop: 22 }}>
            <p className="mono">статус прототипа</p>
            <p className="small muted" style={{ marginTop: 6 }}>
              Данные пилотные: {fmt(D.totals.nodes)} узлов, {fmt(D.totals.events)} простоев.
              Гараж и ИИ-модуль не подключены — см. «Методика».
            </p>
          </div>
        </aside>

        <main className="main">
          {base === "overview" && <Overview go={go} />}
          {base === "priority" && <Priority go={go} />}
          {base === "forecast" && <Forecast go={go} />}
          {base === "downtime" && <Downtime />}
          {base === "uptime" && <Uptime />}
          {base === "correlation" && <Correlation />}
          {base === "anomalies" && <Anomalies />}
          {base === "garage" && <Garage />}
          {base === "machine" && <Machine equip={route.includes(":") ? route.split(":")[1] : EQUIPS[0]} go={go} />}
          {base === "recommendations" && <Recommendations go={go} />}
          {base === "method" && <Method />}
        </main>
      </div>
    </div>
  );
}
