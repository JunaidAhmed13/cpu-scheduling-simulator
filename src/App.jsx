import { useState, useEffect, useMemo, useRef } from "react";
import { ALGORITHMS } from "./scheduler.js";
import {
  SAMPLE,
  MAX_PROCESSES,
  MAX_QUANTUM,
  MAX_CS,
  MAX_AGING,
  GROUP_MEMBERS,
  ALGO_DESCRIPTIONS,
  readInput,
  randomRows,
} from "./utils/ui.js";
import { BrandMark, SunIcon, MoonIcon, CpuIcon } from "./components/Icons.jsx";
import ProcessPanel from "./components/ProcessPanel.jsx";
import SettingsPanel from "./components/SettingsPanel.jsx";
import ResultCard from "./components/ResultCard.jsx";
import ComparisonCard from "./components/ComparisonCard.jsx";

export default function App() {
  const nextKeyRef = useRef(1);

  function attachKeys(list) {
    return list.map((row) => ({ ...row, rowKey: nextKeyRef.current++ }));
  }

  const [rows, setRows] = useState(() => attachKeys(SAMPLE));
  const [algo, setAlgo] = useState("fcfs");
  const [quantum, setQuantum] = useState("2");
  const [csTime, setCsTime] = useState("0");
  const [aging, setAging] = useState("5");
  const [view, setView] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("theme") || "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* storage blocked: theme just isn't remembered */
    }
  }, [theme]);

  const input = useMemo(
    () => readInput(rows, quantum, csTime, aging),
    [rows, quantum, csTime, aging],
  );

  const selectedAlgo = useMemo(
    () => ALGORITHMS.find((x) => x.key === algo),
    [algo],
  );

  const result = useMemo(() => {
    if (view !== "run" || input.error) return null;
    const a = ALGORITHMS.find((x) => x.key === algo);
    return { name: a.name, ...a.run(input.procs, input.opts) };
  }, [view, input, algo]);

  const comparison = useMemo(() => {
    if (view !== "compare" || input.error) return null;
    return ALGORITHMS.map((a) => ({
      key: a.key,
      name: a.name,
      ...a.run(input.procs, input.opts),
    }));
  }, [view, input]);

  function updateCell(i, field, value) {
    setRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)),
    );
  }

  function addRow() {
    setRows((prev) => {
      if (prev.length >= MAX_PROCESSES) return prev;
      return [
        ...prev,
        {
          rowKey: nextKeyRef.current++,
          id: "P" + (prev.length + 1),
          arrival: 0,
          burst: 1,
          priority: 1,
        },
      ];
    });
  }

  function removeRow(i) {
    setRows((prev) =>
      prev
        .filter((_, j) => j !== i)
        .map((r, j) => ({ ...r, id: "P" + (j + 1) })),
    );
  }

  function loadSample() {
    setRows(attachKeys(SAMPLE));
  }

  function loadRandom() {
    setRows(attachKeys(randomRows()));
  }

  function clearRows() {
    setRows([]);
  }

  const showError = view !== null && Boolean(input.error);
  const processLabel = rows.length === 1 ? "1 process" : `${rows.length} processes`;

  return (
    <div className="page">
      <header className="app-header">
        <div className="header-main">
          <div className="brand-row">
            <BrandMark />
            <h1 className="app-title">CPU Scheduling Simulator</h1>
          </div>
          <p className="course-meta">
            Operating Systems (CSC 320) · BS(CS)-5B · Bahria University Islamabad
          </p>
          <p className="app-intro">
            Compare 11 CPU scheduling algorithms with proportional Gantt timelines, step-by-step playback, and context-switch overhead analysis.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary theme-toggle"
          aria-pressed={theme === "dark"}
          aria-label={
            theme === "light" ? "Switch to dark mode" : "Switch to light mode"
          }
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          {theme === "light" ? <MoonIcon size={16} /> : <SunIcon size={16} />}
          {theme === "light" ? "Dark mode" : "Light mode"}
        </button>
      </header>

      <div className="workspace-grid">
        <ProcessPanel
          rows={rows}
          onUpdateCell={updateCell}
          onAddRow={addRow}
          onRemoveRow={removeRow}
          onLoadSample={loadSample}
          onRandom={loadRandom}
          onClear={clearRows}
          maxProcesses={MAX_PROCESSES}
        />

        <SettingsPanel
          algo={algo}
          onAlgoChange={setAlgo}
          quantum={quantum}
          onQuantumChange={setQuantum}
          aging={aging}
          onAgingChange={setAging}
          csTime={csTime}
          onCsTimeChange={setCsTime}
          view={view}
          onRun={() => setView("run")}
          onCompare={() => setView("compare")}
          error={showError ? input.error : null}
          hasView={view !== null}
          maxQuantum={MAX_QUANTUM}
          maxAging={MAX_AGING}
          maxCs={MAX_CS}
        />
      </div>

      <main id="main-results" className="main-results">
        {result ? (
          <ResultCard
            result={result}
            csTime={input.opts.csTime}
            description={ALGO_DESCRIPTIONS[algo]}
          />
        ) : comparison ? (
          <ComparisonCard data={comparison} csTime={input.opts.csTime} />
        ) : !showError ? (
          <section className="card empty-state" aria-label="Simulation output">
            <CpuIcon size={20} />
            <h2 className="card-title">No simulation run yet</h2>
            <p className="helper-note">
              {processLabel} loaded · {selectedAlgo ? selectedAlgo.name : algo} · context switch {String(csTime).trim() === "" ? "0" : csTime}
            </p>
          </section>
        ) : null}
      </main>

      <footer className="app-footer">
        <p className="footer-course">
          CPU Scheduling Simulator — Operating Systems (CSC 320), BS(CS)-5B, Bahria University Islamabad.
        </p>
        <ul className="footer-members" aria-label="Group members">
          {GROUP_MEMBERS.map((m) => (
            <li key={m.roll}>
              {m.name} <span className="footer-roll">{m.roll}</span>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
