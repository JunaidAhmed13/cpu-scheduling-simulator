// App.jsx - the GUI. It takes the input, calls scheduler.js and shows the results.
import { useState, useEffect, useMemo } from "react";
import { ALGORITHMS, USES_QUANTUM, USES_AGING } from "./scheduler.js";

// sample input (same as test set A in the report)
const SAMPLE = [
  { id: "P1", arrival: 0, burst: 5, priority: 3 },
  { id: "P2", arrival: 1, burst: 3, priority: 2 },
  { id: "P3", arrival: 2, burst: 8, priority: 1 },
  { id: "P4", arrival: 3, burst: 6, priority: 4 },
];

// limits that keep every run small enough to draw (and fast)
const MAX_PROCESSES = 20;
const MAX_ARRIVAL = 500;
const MAX_BURST = 100;
const MAX_QUANTUM = 50;
const MAX_CS = 10;
const MAX_AGING = 100;

// one colour per process in the Gantt chart; after P8 new colours are made from the hue circle
const COLORS = ["#4e79a7", "#f28e2b", "#59a14f", "#e15759", "#76b7b2", "#edc948", "#b07aa1", "#9c755f"];

function colorOf(id) {
  if (id === "IDLE") return "var(--idle)";
  if (id === "CS") return "var(--cs)";
  const n = parseInt(id.slice(1)) - 1;
  if (n < COLORS.length) return COLORS[n];
  return `hsl(${(n * 137) % 360}, 55%, 45%)`;
}

// colours for the PNG export (a canvas cannot read CSS variables)
function exportColorOf(id) {
  if (id === "IDLE") return "#e0e0e0";
  if (id === "CS") return "#555555";
  return colorOf(id);
}

// read a text box as a whole number; returns NaN for blank, decimals, "1e1" and so on
function wholeNumber(text, allowNegative = false) {
  const s = String(text).trim();
  const ok = allowNegative ? /^-?\d+$/.test(s) : /^\d+$/.test(s);
  return ok ? Number(s) : NaN;
}

// check the input; returns { procs, opts } or { error }
function readInput(rows, quantum, csTime, aging) {
  if (rows.length === 0) return { error: "Add at least one process." };
  if (rows.length > MAX_PROCESSES) return { error: `At most ${MAX_PROCESSES} processes.` };
  const procs = [];
  for (const r of rows) {
    const arrival = wholeNumber(r.arrival);
    const burst = wholeNumber(r.burst);
    const priority = wholeNumber(r.priority, true);
    if (isNaN(arrival) || arrival > MAX_ARRIVAL)
      return { error: `${r.id}: arrival time must be a whole number from 0 to ${MAX_ARRIVAL}.` };
    if (isNaN(burst) || burst < 1 || burst > MAX_BURST)
      return { error: `${r.id}: burst time must be a whole number from 1 to ${MAX_BURST}.` };
    if (isNaN(priority) || Math.abs(priority) > 99)
      return { error: `${r.id}: priority must be a whole number from -99 to 99.` };
    procs.push({ id: r.id, arrival, burst, priority });
  }
  const q = wholeNumber(quantum);
  const cs = wholeNumber(csTime);
  const ag = wholeNumber(aging);
  if (isNaN(q) || q < 1 || q > MAX_QUANTUM) return { error: `Time quantum must be a whole number from 1 to ${MAX_QUANTUM}.` };
  if (isNaN(cs) || cs > MAX_CS) return { error: `Context switch time must be a whole number from 0 to ${MAX_CS}.` };
  if (isNaN(ag) || ag < 1 || ag > MAX_AGING) return { error: `Aging interval must be a whole number from 1 to ${MAX_AGING}.` };
  return { procs, opts: { quantum: q, csTime: cs, aging: ag } };
}

// random processes for quick testing
function randomRows() {
  const n = 4 + Math.floor(Math.random() * 3);
  const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  return Array.from({ length: n }, (_, i) => ({
    id: "P" + (i + 1), arrival: i === 0 ? 0 : rand(0, 10), burst: rand(1, 10), priority: rand(1, 5),
  }));
}

// save text or a canvas as a file
function download(name, href) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}

function saveCsv(name, lines) {
  const text = lines.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  download(name, url);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fmt = (x) => x.toFixed(2);

export default function App() {
  const [rows, setRows] = useState(SAMPLE);
  const [algo, setAlgo] = useState("fcfs");
  const [quantum, setQuantum] = useState("2");
  const [csTime, setCsTime] = useState("0");
  const [aging, setAging] = useState("5");
  const [view, setView] = useState(null); // null, "run" or "compare"
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("theme") || "light"; } catch { return "light"; }
  });

  // dark/light mode: put the theme on the <html> tag so styles.css can change the colours
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("theme", theme); } catch { /* storage blocked: theme just isn't remembered */ }
  }, [theme]);

  // the results are worked out again whenever the input changes, so they are never out of date
  const input = useMemo(() => readInput(rows, quantum, csTime, aging), [rows, quantum, csTime, aging]);
  const result = useMemo(() => {
    if (view !== "run" || input.error) return null;
    const a = ALGORITHMS.find((x) => x.key === algo);
    return { name: a.name, ...a.run(input.procs, input.opts) };
  }, [view, input, algo]);
  const comparison = useMemo(() => {
    if (view !== "compare" || input.error) return null;
    return ALGORITHMS.map((a) => ({ key: a.key, name: a.name, ...a.run(input.procs, input.opts) }));
  }, [view, input]);

  // change one cell of the input table
  function updateCell(i, field, value) {
    const copy = rows.map((r) => ({ ...r }));
    copy[i][field] = value;
    setRows(copy);
  }

  // add a new process row; ids stay P1, P2, P3 ...
  function addRow() {
    if (rows.length >= MAX_PROCESSES) return;
    setRows([...rows, { id: "P" + (rows.length + 1), arrival: 0, burst: 1, priority: 1 }]);
  }

  function removeRow(i) {
    const left = rows.filter((_, j) => j !== i);
    setRows(left.map((r, j) => ({ ...r, id: "P" + (j + 1) })));
  }

  const showError = view !== null && input.error;

  return (
    <div className="page">
      <div className="top">
        <h1>CPU Scheduling Simulator</h1>
        <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
          {theme === "light" ? "Dark mode" : "Light mode"}
        </button>
      </div>

      {/* ---------- input ---------- */}
      <div className="card">
        <h2>Processes</h2>
        <table>
          <thead>
            <tr><th>Process</th><th>Arrival time</th><th>Burst time</th><th>Priority</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.id}</td>
                <td><input value={r.arrival} inputMode="numeric" aria-label={`${r.id} arrival time`}
                  onChange={(e) => updateCell(i, "arrival", e.target.value)} /></td>
                <td><input value={r.burst} inputMode="numeric" aria-label={`${r.id} burst time`}
                  onChange={(e) => updateCell(i, "burst", e.target.value)} /></td>
                <td><input value={r.priority} inputMode="numeric" aria-label={`${r.id} priority`}
                  onChange={(e) => updateCell(i, "priority", e.target.value)} /></td>
                <td><button className="small" onClick={() => removeRow(i)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="buttons">
          <button onClick={addRow} disabled={rows.length >= MAX_PROCESSES}>Add process</button>
          <button onClick={() => setRows(SAMPLE)}>Load sample</button>
          <button onClick={() => setRows(randomRows())}>Random input</button>
          <button onClick={() => setRows([])}>Clear</button>
        </div>
        <p className="note">Lower priority number = higher priority. Times are whole units.</p>

        <h2>Settings</h2>
        <div className="settings">
          <label>Algorithm
            <select value={algo} onChange={(e) => setAlgo(e.target.value)}>
              {ALGORITHMS.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
            </select>
          </label>
          <label className={USES_QUANTUM.includes(algo) || view === "compare" ? "" : "unused"}>
            Time quantum (RR, MLFQ)
            <span className="with-slider">
              <input className="short" value={quantum} inputMode="numeric" onChange={(e) => setQuantum(e.target.value)} />
              <input type="range" min="1" max="10" aria-label="Time quantum slider"
                value={Math.min(10, Math.max(1, wholeNumber(quantum) || 1))}
                onChange={(e) => setQuantum(e.target.value)} />
            </span>
          </label>
          <label className={USES_AGING.includes(algo) || view === "compare" ? "" : "unused"}>
            Aging interval
            <input className="short" value={aging} inputMode="numeric" onChange={(e) => setAging(e.target.value)} />
          </label>
          <label>Context switch time
            <input className="short" value={csTime} inputMode="numeric" onChange={(e) => setCsTime(e.target.value)} />
          </label>
        </div>
        <div className="buttons">
          <button className="main" onClick={() => setView("run")}>Run</button>
          <button className="main" onClick={() => setView("compare")}>Compare all algorithms</button>
        </div>
        {showError && <p className="error" role="alert">{input.error}</p>}
        {view && !showError && <p className="note">Results update as you change the input.</p>}
      </div>

      {result && <ResultCard result={result} />}
      {comparison && <ComparisonCard data={comparison} />}
    </div>
  );
}

// ---------- result of one algorithm ----------
function ResultCard({ result }) {
  const total = result.totalTime;
  const [t, setT] = useState(total);
  const [playing, setPlaying] = useState(false);

  // a new result shows the whole chart again
  useEffect(() => { setT(total); setPlaying(false); }, [result, total]);

  // play: move the time forward by one unit every 400 ms
  useEffect(() => {
    if (!playing) return;
    if (t >= total) { setPlaying(false); return; }
    const id = setTimeout(() => setT(t + 1), 400);
    return () => clearTimeout(id);
  }, [playing, t, total]);

  function exportCsv() {
    saveCsv(`${result.name.replace(/[^A-Za-z0-9]+/g, "_")}_result.csv`, [
      ["Algorithm", result.name],
      [],
      ["Process", "Arrival", "Burst", "Priority", "Completion", "Turnaround", "Waiting", "Response"],
      ...result.rows.map((r) => [r.id, r.arrival, r.burst, r.priority, r.completion, r.turnaround, r.waiting, r.response]),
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
    <div className="card">
      <h2>{result.name}</h2>
      <Gantt gantt={result.gantt} upTo={t} />

      {/* step-by-step playback */}
      <div className="playback">
        <button className="small" onClick={() => { if (t >= total) setT(0); setPlaying(!playing); }}>
          {playing ? "Pause" : "Play"}
        </button>
        <button className="small" onClick={() => { setPlaying(false); setT(Math.max(0, t - 1)); }}>Step back</button>
        <button className="small" onClick={() => { setPlaying(false); setT(Math.min(total, t + 1)); }}>Step</button>
        <input type="range" min="0" max={total} value={t} aria-label="Time"
          onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} />
        <span className="time-label">t = {t}</span>
      </div>
      <StateAt result={result} t={t} />

      <table>
        <thead>
          <tr><th>Process</th><th>Arrival</th><th>Burst</th><th>Priority</th><th>Completion</th>
            <th>Turnaround</th><th>Waiting</th><th>Response</th></tr>
        </thead>
        <tbody>
          {result.rows.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td><td>{r.arrival}</td><td>{r.burst}</td><td>{r.priority}</td><td>{r.completion}</td>
              <td>{r.turnaround}</td><td>{r.waiting}</td><td>{r.response}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="averages">
        <span>Average waiting time: <b>{fmt(result.avgWaiting)}</b></span>
        <span>Average turnaround time: <b>{fmt(result.avgTurnaround)}</b></span>
        <span>Average response time: <b>{fmt(result.avgResponse)}</b></span>
        <span>Context switches: <b>{result.switches}</b></span>
        <span>Total time: <b>{result.totalTime}</b></span>
        <span>CPU utilisation: <b>{fmt(result.utilization)}%</b></span>
        <span>Throughput: <b>{result.throughput.toFixed(3)}</b> per unit</span>
      </div>
      <div className="buttons export">
        <button onClick={exportCsv}>Export CSV</button>
        <button onClick={() => saveGanttPng(result)}>Save Gantt chart as PNG</button>
      </div>
    </div>
  );
}

// what the CPU and the processes are doing at time t
function StateAt({ result, t }) {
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
    <div className="state">
      <span>CPU: <b>{cpu}</b></span>
      <span>Waiting: <b>{waiting.join(", ") || "none"}</b></span>
      <span>Not arrived: <b>{notArrived.join(", ") || "none"}</b></span>
      <span>Finished: <b>{finished.join(", ") || "none"}</b></span>
    </div>
  );
}

// Gantt chart: each block's width is proportional to how long it ran.
// Blocks after time `upTo` are faded (used by the playback).
function Gantt({ gantt, upTo }) {
  const total = gantt[gantt.length - 1].end;
  // only print a time under the chart if it is not too close to the one before it
  const ticks = [];
  for (const x of [...gantt.map((b) => b.start), total]) {
    const last = ticks[ticks.length - 1];
    if (last === undefined || (x - last) / total >= 0.035) ticks.push(x);
    else if (x === total) ticks[ticks.length - 1] = x; // always show the last time
  }
  return (
    <div className="gantt">
      <div className="gantt-row">
        {gantt.map((b, i) => {
          const width = ((b.end - b.start) / total) * 100;
          const past = Math.min(1, Math.max(0, (upTo - b.start) / (b.end - b.start))) * 100;
          return (
            <div key={i} className="block" title={`${b.id}: ${b.start} to ${b.end}`}
              style={{ width: width + "%", background: colorOf(b.id),
                color: b.id === "IDLE" ? "var(--idle-text)" : "#fff" }}>
              {width >= 3.5 ? b.id : ""}
              {past < 100 && <div className="future" style={{ left: past + "%" }} />}
            </div>
          );
        })}
        {upTo < total && <div className="now" style={{ left: (upTo / total) * 100 + "%" }} />}
      </div>
      <div className="gantt-times">
        {ticks.map((x) => <span key={x} style={{ left: (x / total) * 100 + "%" }}>{x}</span>)}
      </div>
      <p className="note">Grey = CPU idle, dark grey CS = context switch. Hover a block to see its times.</p>
    </div>
  );
}

// draw the Gantt chart on a canvas and save it as a PNG file
function saveGanttPng(result) {
  const gantt = result.gantt;
  const total = gantt[gantt.length - 1].end;
  const W = 1200, left = 20, right = 20, top = 50, h = 60;
  const scale = (W - left - right) / total;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = 150;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, canvas.height);
  c.fillStyle = "#222";
  c.font = "bold 18px Arial";
  c.fillText(`${result.name} - Gantt chart`, left, 30);
  c.textAlign = "center";
  c.textBaseline = "middle";
  let lastTick = -Infinity;
  for (const b of gantt) {
    const x = left + b.start * scale, w = (b.end - b.start) * scale;
    c.fillStyle = exportColorOf(b.id);
    c.fillRect(x, top, w, h);
    c.strokeStyle = "#fff";
    c.strokeRect(x, top, w, h);
    c.font = "bold 14px Arial";
    c.fillStyle = b.id === "IDLE" ? "#333" : "#fff";
    if (w >= 28) c.fillText(b.id, x + w / 2, top + h / 2);
    if (x - lastTick >= 26) {
      c.fillStyle = "#222";
      c.font = "13px Arial";
      c.fillText(String(b.start), x, top + h + 16);
      lastTick = x;
    }
  }
  c.fillStyle = "#222";
  c.font = "13px Arial";
  c.fillText(String(total), left + total * scale, top + h + 16);
  c.strokeStyle = "#333";
  c.strokeRect(left, top, total * scale, h);
  download(`${result.name.replace(/[^A-Za-z0-9]+/g, "_")}_gantt.png`, canvas.toDataURL("image/png"));
}

// ---------- comparison of all algorithms ----------
function ComparisonCard({ data }) {
  // best (lowest) average waiting, turnaround and response time are shown in bold
  const best = (field) => Math.min(...data.map((d) => d[field]));
  const bw = best("avgWaiting"), bt = best("avgTurnaround"), br = best("avgResponse");
  const b = (v, m, text) => (Math.abs(v - m) < 1e-9 ? <b className="best">{text}</b> : text);

  function exportCsv() {
    saveCsv("comparison.csv", [
      ["Algorithm", "Avg waiting", "Avg turnaround", "Avg response", "Context switches", "Total time",
        "CPU utilisation (%)", "Throughput"],
      ...data.map((d) => [d.name, fmt(d.avgWaiting), fmt(d.avgTurnaround), fmt(d.avgResponse), d.switches,
        d.totalTime, fmt(d.utilization), d.throughput.toFixed(3)]),
    ]);
  }

  return (
    <div className="card">
      <h2>Comparison (same input)</h2>
      <table>
        <thead>
          <tr><th>Algorithm</th><th>Avg waiting</th><th>Avg turnaround</th><th>Avg response</th>
            <th>Context switches</th><th>Total time</th><th>CPU utilisation</th><th>Throughput</th></tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <td className="left">{d.name}</td>
              <td>{b(d.avgWaiting, bw, fmt(d.avgWaiting))}</td>
              <td>{b(d.avgTurnaround, bt, fmt(d.avgTurnaround))}</td>
              <td>{b(d.avgResponse, br, fmt(d.avgResponse))}</td>
              <td>{d.switches}</td><td>{d.totalTime}</td>
              <td>{fmt(d.utilization)}%</td><td>{d.throughput.toFixed(3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">Bold = lowest value in that column.</p>
      <BarChart data={data} />
      <div className="buttons export">
        <button onClick={exportCsv}>Export CSV</button>
      </div>
    </div>
  );
}

// bar chart of average waiting, turnaround and response time for every algorithm
function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.avgTurnaround));
  return (
    <div className="chart">
      {data.map((d) => (
        <div key={d.key} className="chart-row">
          <div className="chart-label">{d.name}</div>
          <div className="chart-bars">
            <div className="bar wt" style={{ width: (d.avgWaiting / max) * 100 + "%" }}>{fmt(d.avgWaiting)}</div>
            <div className="bar tat" style={{ width: (d.avgTurnaround / max) * 100 + "%" }}>{fmt(d.avgTurnaround)}</div>
            <div className="bar rt" style={{ width: (d.avgResponse / max) * 100 + "%" }}>{fmt(d.avgResponse)}</div>
          </div>
        </div>
      ))}
      <p className="note"><span className="key wt"></span> Average waiting time &nbsp;
        <span className="key tat"></span> Average turnaround time &nbsp;
        <span className="key rt"></span> Average response time</p>
    </div>
  );
}
