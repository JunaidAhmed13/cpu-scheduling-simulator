import { processDotColor } from "../utils/ui.js";
import { PlusIcon, TrashIcon, ShuffleIcon, RotateCcwIcon, CpuIcon } from "./Icons.jsx";

export default function ProcessPanel({
  rows,
  onUpdateCell,
  onAddRow,
  onRemoveRow,
  onLoadSample,
  onRandom,
  onClear,
  maxProcesses,
}) {
  return (
    <section className="card" aria-labelledby="processes-heading">
      <div className="card-header">
        <h2 id="processes-heading" className="card-title">Processes</h2>
        <span className="card-subtitle">{rows.length} / {maxProcesses}</span>
      </div>

      <div className="table-scroll">
        <table className="data-table process-table">
          <caption className="sr-only">
            Process input table with arrival time, burst time, and priority
          </caption>
          <thead>
            <tr>
              <th scope="col">Process</th>
              <th scope="col">Arrival</th>
              <th scope="col">Burst</th>
              <th scope="col">Priority</th>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="helper-note">
                  No processes yet. Add a process or load the sample set.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={r.rowKey ?? r.id}>
                  <td>
                    <span className="proc-badge">
                      <span
                        className="color-dot"
                        style={{ background: processDotColor(r.id) }}
                        aria-hidden="true"
                      />
                      {r.id}
                    </span>
                  </td>
                  <td>
                    <input
                      className="num-input"
                      value={r.arrival}
                      inputMode="numeric"
                      aria-label={`${r.id} arrival time`}
                      onChange={(e) => onUpdateCell(i, "arrival", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      className="num-input"
                      value={r.burst}
                      inputMode="numeric"
                      aria-label={`${r.id} burst time`}
                      onChange={(e) => onUpdateCell(i, "burst", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      className="num-input"
                      value={r.priority}
                      inputMode="numeric"
                      aria-label={`${r.id} priority`}
                      onChange={(e) => onUpdateCell(i, "priority", e.target.value)}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon-only"
                      onClick={() => onRemoveRow(i)}
                      aria-label={`Remove ${r.id}`}
                      title={`Remove ${r.id}`}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="btn-row" style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onAddRow}
          disabled={rows.length >= maxProcesses}
        >
          <PlusIcon size={15} />
          Add process
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onLoadSample}
        >
          <CpuIcon size={15} />
          Load sample
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRandom}
        >
          <ShuffleIcon size={15} />
          Random input
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onClear}
        >
          <RotateCcwIcon size={15} />
          Clear
        </button>
      </div>

      <p className="helper-note" style={{ marginTop: 10 }}>
        Lower priority number means higher priority. Enter whole numbers only.
      </p>
    </section>
  );
}
