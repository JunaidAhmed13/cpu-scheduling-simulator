import { ALGORITHMS, USES_QUANTUM, USES_AGING } from "../scheduler.js";
import { ALGO_DESCRIPTIONS, wholeNumber } from "../utils/ui.js";
import { PlayIcon, BarChartIcon } from "./Icons.jsx";

export default function SettingsPanel({
  algo,
  onAlgoChange,
  quantum,
  onQuantumChange,
  aging,
  onAgingChange,
  csTime,
  onCsTimeChange,
  view,
  onRun,
  onCompare,
  error,
  hasView,
  maxQuantum,
  maxAging,
  maxCs,
}) {
  const usesQuantum = USES_QUANTUM.includes(algo) || view === "compare";
  const usesAging = USES_AGING.includes(algo) || view === "compare";
  const sliderValue = Math.min(10, Math.max(1, wholeNumber(quantum) || 1));

  return (
    <section className="card" aria-labelledby="settings-heading">
      <div className="card-header">
        <h2 id="settings-heading" className="card-title">Settings</h2>
      </div>

      <div className="settings-form">
        <div className="field">
          <label htmlFor="algo-select" className="field-label">
            Algorithm
          </label>
          <select
            id="algo-select"
            className="select-input"
            value={algo}
            onChange={(e) => onAlgoChange(e.target.value)}
          >
            {ALGORITHMS.map((a) => (
              <option key={a.key} value={a.key}>
                {a.name}
              </option>
            ))}
          </select>
          <p className="field-hint">{ALGO_DESCRIPTIONS[algo]}</p>
        </div>

        <div className="params-grid">
          <div className={`field param-full${usesQuantum ? "" : " field-unused"}`}>
            <label htmlFor="quantum-input" className="field-label">
              <span>Time quantum (RR, MLFQ)</span>
              {!usesQuantum && <span className="field-tag">Unused</span>}
            </label>
            <div className="quantum-row">
              <input
                id="quantum-input"
                className="num-input"
                value={quantum}
                inputMode="numeric"
                onChange={(e) => onQuantumChange(e.target.value)}
              />
              <input
                id="quantum-slider"
                type="range"
                className="range-input"
                min="1"
                max="10"
                aria-label="Time quantum slider"
                value={sliderValue}
                onChange={(e) => onQuantumChange(e.target.value)}
              />
            </div>
            <p className="field-hint">Range 1 to {maxQuantum} (slider 1–10)</p>
          </div>

          <div className={`field${usesAging ? "" : " field-unused"}`}>
            <label htmlFor="aging-input" className="field-label">
              <span>Aging interval</span>
              {!usesAging && <span className="field-tag">Unused</span>}
            </label>
            <input
              id="aging-input"
              className="num-input"
              style={{ width: "100%" }}
              value={aging}
              inputMode="numeric"
              onChange={(e) => onAgingChange(e.target.value)}
            />
            <p className="field-hint">1–{maxAging}</p>
          </div>

          <div className="field">
            <label htmlFor="cs-input" className="field-label">
              <span>Context switch</span>
              <span className="field-tag">Custom</span>
            </label>
            <input
              id="cs-input"
              className="num-input"
              style={{ width: "100%" }}
              value={csTime}
              inputMode="numeric"
              onChange={(e) => onCsTimeChange(e.target.value)}
            />
            <p className="field-hint">0–{maxCs} (adds CS blocks)</p>
          </div>
        </div>

        <div className="action-row">
          <button
            type="button"
            className={`btn btn-primary${view === "run" ? " btn-active" : ""}`}
            onClick={onRun}
          >
            <PlayIcon size={15} />
            Run
          </button>
          <button
            type="button"
            className={`btn btn-secondary${view === "compare" ? " btn-active" : ""}`}
            onClick={onCompare}
          >
            <BarChartIcon size={15} />
            Compare all algorithms
          </button>
        </div>

        <div className="status-slot" aria-live="polite">
          {error ? (
            <p className="error-banner" role="alert">{error}</p>
          ) : hasView ? (
            <p className="helper-note">Results update live as you edit inputs.</p>
          ) : (
            <p className="helper-note">
              Choose an algorithm, then run or compare all 11.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
