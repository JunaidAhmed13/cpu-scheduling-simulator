import { useState, useEffect } from "react";
import GanttChart from "./GanttChart.jsx";
import {
  DownloadIcon,
  ImageIcon,
  PlayIcon,
  PauseIcon,
  StepBackIcon,
  StepForwardIcon,
} from "./Icons.jsx";
import { fmt, processDotColor, saveCsv, saveGanttPng } from "../utils/ui.js";

function StateAt({ result, t, live }) {
  const block = result.gantt.find((b) => b.start <= t && t < b.end);
  const running = block ? block.id : null;
  const finished = result.rows.filter((r) => r.completion <= t).map((r) => r.id);
  const waiting = result.rows
    .filter((r) => r.arrival <= t && r.completion > t && r.id !== running)
    .map((r) => r.id);
  const notArrived = result.rows.filter((r) => r.arrival > t).map((r) => r.id);

  let cpu = "nothing (all done)";
  if (running === "IDLE") cpu = "idle";
  else if (running === "CS") cpu = "context switch";
  else if (running) cpu = running;

  return (
    <div className="state-grid" aria-live={live ? "polite" : "off"}>
      <div className="state-item">
        <span className="state-label">CPU</span>
        <span className="state-value">{cpu}</span>
      </div>
      <div className="state-item">
        <span className="state-label">Waiting</span>
        <span className="state-value">{waiting.join(", ") || "none"}</span>
      </div>
      <div className="state-item">
        <span className="state-label">Not arrived</span>
        <span className="state-value">{notArrived.join(", ") || "none"}</span>
      </div>
      <div className="state-item">
        <span className="state-label">Finished</span>
        <span className="state-value">{finished.join(", ") || "none"}</span>
      </div>
    </div>
  );
}

export default function ResultCard({ result, csTime = 0, description = "" }) {
  const total = result.totalTime;
  const [t, setT] = useState(total);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setT(total);
    setPlaying(false);
  }, [result, total]);

  useEffect(() => {
    if (!playing) return;
    if (t >= total) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setT(t + 1), 400);
    return () => clearTimeout(id);
  }, [playing, t, total]);

  function exportCsv() {
    saveCsv(`${result.name.replace(/[^A-Za-z0-9]+/g, "_")}_result.csv`, [
      ["Algorithm", result.name],
      [],
      [
        "Process",
        "Arrival",
        "Burst",
        "Priority",
        "Completion",
        "Turnaround",
        "Waiting",
        "Response",
      ],
      ...result.rows.map((r) => [
        r.id,
        r.arrival,
        r.burst,
        r.priority,
        r.completion,
        r.turnaround,
        r.waiting,
        r.response,
      ]),
      [],
      ["Average waiting time", fmt(result.avgWaiting)],
      ["Average turnaround time", fmt(result.avgTurnaround)],
      ["Average response time", fmt(result.avgResponse)],
      ["Context switches", result.switches],
      ["Total time", result.totalTime],
      ["CPU utilisation (%)", fmt(result.utilization)],
      ["Throughput (processes per unit)", result.throughput.toFixed(3)],
      [],
      ["Gantt block", "Start", "End"],
      ...result.gantt.map((b) => [b.id, b.start, b.end]),
    ]);
  }

  return (
    <section className="card result-enter" aria-labelledby="result-heading">
      <div className="card-header">
        <div>
          <h2 id="result-heading" className="card-title">
            {result.name}
          </h2>
          <p className="card-subtitle">
            {description || `Context switch time: ${csTime} units`}
          </p>
        </div>
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={exportCsv}
          >
            <DownloadIcon size={15} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => saveGanttPng(result)}
          >
            <ImageIcon size={15} />
            Save Gantt PNG
          </button>
        </div>
      </div>

      <GanttChart gantt={result.gantt} upTo={t} totalTime={total} />

      <div className="playback-bar">
        <div className="playback-buttons">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (t >= total) setT(0);
              setPlaying(!playing);
            }}
          >
            {playing ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={t <= 0}
            onClick={() => {
              setPlaying(false);
              setT(Math.max(0, t - 1));
            }}
          >
            <StepBackIcon size={15} />
            Step back
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={t >= total}
            onClick={() => {
              setPlaying(false);
              setT(Math.min(total, t + 1));
            }}
          >
            <StepForwardIcon size={15} />
            Step
          </button>
        </div>

        <div className="playback-scrubber">
          <input
            type="range"
            className="range-input"
            min="0"
            max={total}
            value={t}
            aria-label="Playback time"
            onChange={(e) => {
              setPlaying(false);
              setT(Number(e.target.value));
            }}
          />
          <span className="time-readout">
            t = {t} / {total}
          </span>
        </div>
      </div>

      <StateAt result={result} t={t} live={!playing} />

      <div className="stats-grid">
        <div className="stat-tile is-primary">
          <span className="stat-label">Avg waiting</span>
          <span className="stat-value">{fmt(result.avgWaiting)}</span>
          <span className="stat-unit">time units</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Avg turnaround</span>
          <span className="stat-value">{fmt(result.avgTurnaround)}</span>
          <span className="stat-unit">time units</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Avg response</span>
          <span className="stat-value">{fmt(result.avgResponse)}</span>
          <span className="stat-unit">time units</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Context switches</span>
          <span className="stat-value">{result.switches}</span>
          <span className="stat-unit">switches</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">CPU utilisation</span>
          <span className="stat-value">{fmt(result.utilization)}%</span>
          <span className="stat-unit">busy / total</span>
        </div>
        <div className="stat-tile">
          <span className="stat-label">Throughput</span>
          <span className="stat-value">{result.throughput.toFixed(3)}</span>
          <span className="stat-unit">proc / unit</span>
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <caption className="sr-only">
            Per-process scheduling results for {result.name}
          </caption>
          <thead>
            <tr>
              <th scope="col">Process</th>
              <th scope="col" className="num">
                Arrival
              </th>
              <th scope="col" className="num">
                Burst
              </th>
              <th scope="col" className="num">
                Priority
              </th>
              <th scope="col" className="num">
                Completion
              </th>
              <th scope="col" className="num">
                Turnaround
              </th>
              <th scope="col" className="num">
                Waiting
              </th>
              <th scope="col" className="num">
                Response
              </th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <span className="proc-badge">
                    <span
                      className="color-dot"
                      style={{ backgroundColor: processDotColor(r.id) }}
                      aria-hidden="true"
                    />
                    {r.id}
                  </span>
                </td>
                <td className="num">{r.arrival}</td>
                <td className="num">{r.burst}</td>
                <td className="num">{r.priority}</td>
                <td className="num">{r.completion}</td>
                <td className="num">{r.turnaround}</td>
                <td className="num">{r.waiting}</td>
                <td className="num">{r.response}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
