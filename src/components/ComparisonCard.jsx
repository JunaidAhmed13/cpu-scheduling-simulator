import { fmt, saveCsv } from "../utils/ui.js";
import { DownloadIcon } from "./Icons.jsx";

function isBest(value, minValue) {
  return Math.abs(value - minValue) < 1e-9;
}

function niceAxis(rawMax) {
  if (!rawMax || rawMax <= 0) {
    return { max: 1, ticks: [0, 0.25, 0.5, 0.75, 1] };
  }
  const rawStep = rawMax / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  let stepMult;
  if (normalized <= 1) stepMult = 1;
  else if (normalized <= 2) stepMult = 2;
  else if (normalized <= 2.5) stepMult = 2.5;
  else if (normalized <= 5) stepMult = 5;
  else stepMult = 10;
  const step = stepMult * magnitude;
  const max = step * 4;
  return {
    max,
    ticks: [0, step, step * 2, step * 3, max],
  };
}

function formatTick(value) {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(2)));
}

export default function ComparisonCard({ data, csTime = 0 }) {
  const best = (field) => Math.min(...data.map((d) => d[field]));
  const bw = best("avgWaiting");
  const bt = best("avgTurnaround");
  const br = best("avgResponse");

  const winners = [
    {
      label: "Lowest avg waiting",
      value: bw,
      names: data.filter((d) => isBest(d.avgWaiting, bw)).map((d) => d.name).join(", "),
    },
    {
      label: "Lowest avg turnaround",
      value: bt,
      names: data.filter((d) => isBest(d.avgTurnaround, bt)).map((d) => d.name).join(", "),
    },
    {
      label: "Lowest avg response",
      value: br,
      names: data.filter((d) => isBest(d.avgResponse, br)).map((d) => d.name).join(", "),
    },
  ];

  function exportCsv() {
    saveCsv("comparison.csv", [
      [
        "Algorithm",
        "Avg waiting",
        "Avg turnaround",
        "Avg response",
        "Context switches",
        "Total time",
        "CPU utilisation (%)",
        "Throughput",
      ],
      ...data.map((d) => [
        d.name,
        fmt(d.avgWaiting),
        fmt(d.avgTurnaround),
        fmt(d.avgResponse),
        d.switches,
        d.totalTime,
        fmt(d.utilization),
        d.throughput.toFixed(3),
      ]),
    ]);
  }

  return (
    <section className="card result-enter" aria-labelledby="comparison-heading">
      <div className="card-header">
        <div>
          <h2 id="comparison-heading" className="card-title">
            Comparison (same input)
          </h2>
          <p className="card-subtitle">
            All {data.length} algorithms · context switch time = {csTime}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={exportCsv}
        >
          <DownloadIcon size={15} />
          Export CSV
        </button>
      </div>

      <div className="winners-grid">
        {winners.map((w) => (
          <div key={w.label} className="winner-tile">
            <span className="winner-label">{w.label}</span>
            <span className="winner-algo">{w.names}</span>
            <span className="winner-value">{fmt(w.value)}</span>
          </div>
        ))}
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <caption className="sr-only">
            Comparison of all CPU scheduling algorithms on the current input
          </caption>
          <thead>
            <tr>
              <th scope="col">Algorithm</th>
              <th scope="col" className="num">Avg waiting</th>
              <th scope="col" className="num">Avg turnaround</th>
              <th scope="col" className="num">Avg response</th>
              <th scope="col" className="num">Context switches</th>
              <th scope="col" className="num">Total time</th>
              <th scope="col" className="num">CPU utilisation</th>
              <th scope="col" className="num">Throughput</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => {
              const bestWt = isBest(d.avgWaiting, bw);
              const bestTat = isBest(d.avgTurnaround, bt);
              const bestRt = isBest(d.avgResponse, br);
              return (
                <tr key={d.key}>
                  <td>{d.name}</td>
                  <td className={bestWt ? "num best-cell" : "num"}>
                    {fmt(d.avgWaiting)}
                    {bestWt && <span className="sr-only"> (best)</span>}
                  </td>
                  <td className={bestTat ? "num best-cell" : "num"}>
                    {fmt(d.avgTurnaround)}
                    {bestTat && <span className="sr-only"> (best)</span>}
                  </td>
                  <td className={bestRt ? "num best-cell" : "num"}>
                    {fmt(d.avgResponse)}
                    {bestRt && <span className="sr-only"> (best)</span>}
                  </td>
                  <td className="num">{d.switches}</td>
                  <td className="num">{d.totalTime}</td>
                  <td className="num">{fmt(d.utilization)}%</td>
                  <td className="num">{d.throughput.toFixed(3)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="helper-note" style={{ marginTop: 10 }}>
        Highlighted cells show the lowest value in that column.
      </p>

      <ComparisonChart data={data} />
    </section>
  );
}

function ComparisonChart({ data }) {
  const rawMax = Math.max(
    ...data.map((d) => Math.max(d.avgWaiting, d.avgTurnaround, d.avgResponse)),
    0,
  );
  const axis = niceAxis(rawMax);
  const widthPct = (val) => (axis.max > 0 ? Math.max(0, (val / axis.max) * 100) : 0);

  return (
    <div className="chart-section">
      <div className="chart-header">
        <h3>Average time metrics</h3>
        <div className="chart-legend" aria-hidden="true">
          <span className="legend-item">
            <span className="legend-swatch swatch-wt" />
            Avg waiting
          </span>
          <span className="legend-item">
            <span className="legend-swatch swatch-tat" />
            Avg turnaround
          </span>
          <span className="legend-item">
            <span className="legend-swatch swatch-rt" />
            Avg response
          </span>
        </div>
      </div>

      <div className="bar-chart">
        <div className="bar-chart-inner">
          {data.map((d) => {
            const metrics = [
              { key: "wt", label: "Avg waiting", value: d.avgWaiting },
              { key: "tat", label: "Avg turnaround", value: d.avgTurnaround },
              { key: "rt", label: "Avg response", value: d.avgResponse },
            ];
            return (
              <div key={d.key} className="bar-row">
                <div className="bar-algo-label">{d.name}</div>
                <div className="bar-track-area">
                  <div className="bar-gridlines" aria-hidden="true">
                    {[0, 25, 50, 75, 100].map((pct) => (
                      <span key={pct} className="bar-gridline" style={{ left: `${pct}%` }} />
                    ))}
                  </div>
                  <div className="bar-stack">
                    {metrics.map((m) => (
                      <div
                        key={m.key}
                        className="bar-line"
                        title={`${d.name} — ${m.label}: ${fmt(m.value)}`}
                      >
                        <div
                          className={`bar-fill ${m.key}`}
                          style={{ width: `${widthPct(m.value)}%` }}
                        />
                        <span className="bar-val">{fmt(m.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bar-axis" aria-hidden="true">
          <div aria-hidden="true" />
          <div className="bar-axis-scale">
            {axis.ticks.map((tick, idx) => (
              <span
                key={idx}
                className="bar-axis-tick"
                style={{ left: `${idx * 25}%` }}
              >
                {formatTick(tick)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
