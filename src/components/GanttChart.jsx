import { useState, useEffect, useMemo } from "react";
import { colorInfoOf } from "../utils/ui.js";

function parseProcNum(id) {
  const n = parseInt(String(id).slice(1), 10);
  return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
}

export default function GanttChart({ gantt, upTo, totalTime }) {
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  useEffect(() => {
    setSelectedIdx(null);
    setHoveredIdx(null);
  }, [gantt]);

  const safeTotal = totalTime > 0 ? totalTime : 1;

  const ticks = useMemo(() => {
    if (!gantt || gantt.length === 0 || totalTime <= 0) {
      return [0];
    }
    const candidates = Array.from(
      new Set([0, ...gantt.map((b) => b.start), totalTime])
    ).sort((a, b) => a - b);

    const kept = [];
    for (const x of candidates) {
      const last = kept[kept.length - 1];
      if (last === undefined || (x - last) / totalTime >= 0.045) {
        kept.push(x);
      } else if (x === totalTime) {
        if (kept.length > 1) {
          kept[kept.length - 1] = x;
        } else {
          kept.push(x);
        }
      }
    }
    if (kept[0] !== 0) kept.unshift(0);
    if (kept[kept.length - 1] !== totalTime) kept.push(totalTime);
    return kept;
  }, [gantt, totalTime]);

  const processIds = useMemo(() => {
    const unique = new Set();
    for (const b of gantt) {
      if (b.id !== "IDLE" && b.id !== "CS") {
        unique.add(b.id);
      }
    }
    return Array.from(unique).sort((a, b) => {
      const diff = parseProcNum(a) - parseProcNum(b);
      return diff !== 0 ? diff : a.localeCompare(b);
    });
  }, [gantt]);

  const activeIdx = hoveredIdx !== null ? hoveredIdx : selectedIdx;
  const active = activeIdx !== null ? gantt[activeIdx] || null : null;

  const activeLabel = active
    ? active.id === "CS"
      ? "Context switch"
      : active.id === "IDLE"
        ? "CPU idle"
        : active.id
    : null;

  return (
    <div className="gantt-wrap">
      <div className="gantt-meta">
        <span>Timeline</span>
        <span className="gantt-total">Total: {totalTime} units</span>
      </div>

      <div className="gantt-frame">
        <div className="gantt-track" role="group" aria-label="CPU execution Gantt chart">
        {gantt.map((b, i) => {
          const duration = b.end - b.start;
          const widthPct = (duration / safeTotal) * 100;
          const past =
            duration > 0
              ? Math.min(1, Math.max(0, (upTo - b.start) / duration)) * 100
              : 100;
          const info = colorInfoOf(b.id);
          const classes = [
            "gantt-block",
            info.isIdle ? "is-idle" : "",
            info.isCs ? "is-cs" : "",
            selectedIdx === i ? "is-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <button
              key={`${b.id}-${b.start}-${b.end}-${i}`}
              type="button"
              className={classes}
              style={{
                width: `${widthPct}%`,
                backgroundColor: info.isIdle || info.isCs ? undefined : info.bg,
                color: info.ink,
              }}
              title={`${b.id}: ${b.start} to ${b.end} (${duration} unit${duration === 1 ? "" : "s"})`}
              aria-label={`${b.id}, from ${b.start} to ${b.end}, duration ${duration} units`}
              aria-pressed={selectedIdx === i}
              onClick={() => setSelectedIdx((prev) => (prev === i ? null : i))}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {widthPct >= 4 ? b.id : ""}
              {past < 100 && (
                <span
                  className="gantt-future"
                  style={{ left: `${past}%` }}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
        {upTo < totalTime && (
          <div
            className="gantt-playhead"
            style={{ left: `${(upTo / safeTotal) * 100}%` }}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="gantt-ticks" aria-hidden="true">
        {ticks.map((x) => {
          const tickClass =
            x === 0
              ? "tick-start"
              : x === totalTime
                ? "tick-end"
                : "tick-mid";
          return (
            <span
              key={x}
              className={`gantt-tick ${tickClass}`}
              style={{ left: `${(x / safeTotal) * 100}%` }}
            >
              {x}
            </span>
          );
        })}
      </div>

      <div className="gantt-inspector" aria-live="polite">
        {active ? (
          <span>
            {activeLabel} · t = {active.start} to {active.end} · duration{" "}
            {active.end - active.start}
          </span>
        ) : (
          <span>
            Hover or click a block to inspect its exact interval
          </span>
        )}
      </div>
      </div>

      <div className="gantt-legend" aria-label="Gantt chart legend">
        {processIds.map((id) => {
          const info = colorInfoOf(id);
          return (
            <span key={id} className="legend-item">
              <span
                className="legend-swatch"
                style={{ backgroundColor: info.bg }}
                aria-hidden="true"
              />
              {id}
            </span>
          );
        })}
        <span className="legend-item">
          <span className="legend-swatch is-cs" aria-hidden="true" />
          CS — Context switch
        </span>
        <span className="legend-item">
          <span className="legend-swatch is-idle" aria-hidden="true" />
          IDLE — CPU idle
        </span>
      </div>
    </div>
  );
}
