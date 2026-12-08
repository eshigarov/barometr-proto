import { D, fmt, records } from "../lib";
import { Card } from "../components/ui";

export default function Method() {
  const over = records.filter((r) => r.wear >= 100).length;
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">данные и методика</p>
        <h1 className="h2 mt-1">Откуда цифры и чего в них нет</h1>
        <p className="small muted mt-1">Прототип собран на пилотном наборе ПДМ. Ниже — источники, формула индекса и честные ограничения.</p>
      </div>

      <div className="grid gap-4 two">
        <Card title="источники">
          <ul className="space-y-2 small">
            {D.meta.sources.map((s) => <li key={s}>• {s}</li>)}
          </ul>
          <p className="mono" style={{ marginTop: 12 }}>периметр: {D.meta.perimeter}</p>
          <p className="mono">период: {D.meta.period} · {D.months.length} месяцев</p>
          <p className="mono">объём: {fmt(D.totals.nodes)} записей «машина × узел», {fmt(D.totals.events)} событий простоев</p>
        </Card>

        <Card title="как считается износ">
          <p className="small">Износ узла = наработка с начала наблюдения ÷ нормативная наработка × 100 %.</p>
          <div className="card pad" style={{ marginTop: 10, background: "rgba(11,11,12,.03)" }}>
            <p className="mono">формула</p>
            <p className="mono" style={{ marginTop: 4 }}>wear = last / normative × 100</p>
            <p className="mono">rate = средний прирост за 3 мес.</p>
            <p className="mono">months_left = (normative − last) / rate</p>
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>Зоны: 0–50 % норма, 50–90 % наблюдение, выше 90 % риск, выше 100 % — за нормативом ({fmt(over)} узлов).</p>
          <div className="card pad" style={{ marginTop: 10, background: "rgba(11,11,12,.03)" }}>
            <p className="mono">дополнительные показатели</p>
            <p className="small" style={{ marginTop: 6 }}>ИЗО (индекс здоровья) = 100 − износ: остаток ресурса в процентах норматива, 0 — ресурс исчерпан.</p>
            <p className="small">КТГ = (календарный фонд − простои) / календарный фонд. Считается по событиям простоев; это расчёт прототипа, не факт из системы.</p>
          </div>
        </Card>
      </div>

      <Card title="ограничения прототипа">
        <div className="grid gap-4 two">
          <div className="space-y-2 small">
            <p><b>Нет замечаний и дефектов.</b> В концепции ИЗО это отдельный блок; в наборе есть только простои и наработка, поэтому реестр дефектов не строится.</p>
            <p><b>Нет ТСО и стоимости.</b> Рекомендации «ремонт или замена» требуют цен и бюджета — здесь только техническая часть.</p>
            <p><b>Нормативы статичны.</b> В прототипе один норматив на узел; в продукте он зависит от условий и стратегии обслуживания.</p>
          </div>
          <div className="space-y-2 small">
            <p><b>Гараж на синтетике.</b> План ТОиР, статусы и бригады сгенерированы по правилам: выгрузки из Гаража нет. Экран показывает логику модуля, а не факт.</p>
            <p><b>ИИ-модуль не включён.</b> Все выводы — правила и арифметика, без LLM. Следующий шаг по концепции — ИИ-ассистент (этап 1 из 3).</p>
            <p><b>Данные пилотные.</b> Это не выгрузка из АСУ ГР «как есть», а подготовленный набор для демонстрации логики. У четырёх машин (407, 422, 427, 428) наработка по всем узлам в источнике совпадает — это ограничение набора, а не расчёт.</p>
          </div>
        </div>
      </Card>

      <Card title="документация, на которой собран прототип">
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          <div className="small"><b>Products/Барометр.md</b><br /><span className="muted">состав: EHI, Наработки, Гараж, EHI2; пилот, источники</span></div>
          <div className="small"><b>Products/EHI2.md</b><br /><span className="muted">фичи ИЗО 2.0: светофор, иконки групп, часы простоев, что принято и что отклонено</span></div>
          <div className="small"><b>Architecture/Барометр-API.md</b><br /><span className="muted">~55 эндпоинтов: состояние, наработки, замечания, простои, прогноз, бюджет</span></div>
          <div className="small"><b>Architecture/Гараж-API.md</b><br /><span className="muted">~33 эндпоинта: планирование ТО, виды работ, обеспеченность</span></div>
          <div className="small"><b>Products/ПДМ.md</b><br /><span className="muted">парк 20 машин, нормативы по узлам, статистика простоев</span></div>
          <div className="small"><b>Architecture/Барометр-АИ-Прототип.md</b><br /><span className="muted">архитектура дашборда и правила аномалий</span></div>
        </div>
        <p className="small muted" style={{ marginTop: 10 }}>Источник: vault Тайги, разделы Products и Architecture.</p>
      </Card>

      <Card title="что дальше">
        <ol className="space-y-2 small" style={{ paddingLeft: 18, listStyle: "decimal" }}>
          <li>Подключить реальные источники: АСУ ГР, наработки, SAP EAM — вместо подготовленного набора.</li>
          <li>Добавить блок замечаний и дефектов с критичностью, как в концепции ИЗО 2.0.</li>
          <li>Связать с Гаражом: план ТОиР, наряд-задания, потребность в МТР.</li>
          <li>Включить расчёт ТСО и сценарии «ремонт / замена / капремонт».</li>
          <li>ИИ-ассистент: ответы по данным, проактивные отклонения, затем ко-пилот и автопилот.</li>
        </ol>
      </Card>
    </div>
  );
}
