// Shared UI constants, color helpers, validation, and export utilities.

export const SAMPLE = [
  { id: "P1", arrival: 0, burst: 5, priority: 3 },
  { id: "P2", arrival: 1, burst: 3, priority: 2 },
  { id: "P3", arrival: 2, burst: 8, priority: 1 },
  { id: "P4", arrival: 3, burst: 6, priority: 4 },
];

export const MAX_PROCESSES = 20;
export const MAX_ARRIVAL = 500;
export const MAX_BURST = 100;
export const MAX_QUANTUM = 50;
export const MAX_CS = 10;
export const MAX_AGING = 100;

export const GROUP_MEMBERS = [
  { name: "Muhammad Sadiq Aslam Khan", roll: "01-134242-091" },
  { name: "Malik Junaid Ahmed", roll: "01-134242-061" },
  { name: "Bilawal Khokhar", roll: "01-134242-036" },
];

export const ALGO_DESCRIPTIONS = {
  fcfs: "Non-preemptive. Runs the ready process with the earliest arrival time.",
  sjf: "Non-preemptive. Runs the ready process with the smallest burst time.",
  srtf: "Preemptive. Selects the ready process with the smallest remaining time each unit.",
  ljf: "Non-preemptive. Runs the ready process with the largest burst time.",
  lrtf: "Preemptive. Selects the ready process with the largest remaining time each unit.",
  hrrn: "Non-preemptive. Picks the highest response ratio (waited + burst) / burst to prevent starvation.",
  rr: "Preemptive. Gives each process up to quantum time units, then moves it to the back of the queue.",
  pnp: "Non-preemptive. Runs the ready process with the lowest priority number.",
  pp: "Preemptive. Selects the ready process with the lowest priority number each unit.",
  page: "Preemptive priority. Waiting lowers a process priority number by 1 per aging interval.",
  mlfq: "Three queues: Q0 (RR, q), Q1 (RR, 2q), Q2 (FCFS). Higher queues preempt lower ones.",
};

// Verified WCAG AA >= 4.5:1 process color pairs
export const PROCESS_PALETTE = [
  { bg: "#2b5b84", ink: "#ffffff" }, // P1
  { bg: "#a84e0d", ink: "#ffffff" }, // P2
  { bg: "#256b4f", ink: "#ffffff" }, // P3
  { bg: "#a6363c", ink: "#ffffff" }, // P4
  { bg: "#1f6f78", ink: "#ffffff" }, // P5
  { bg: "#e0b341", ink: "#1f1a0a" }, // P6
  { bg: "#6d4a7e", ink: "#ffffff" }, // P7
  { bg: "#75503e", ink: "#ffffff" }, // P8
  { bg: "#43568c", ink: "#ffffff" }, // P9
  { bg: "#4f6d2a", ink: "#ffffff" }, // P10
];

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const light = l / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (v) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function relativeLuminance(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(lumA, lumB) {
  const hi = Math.max(lumA, lumB);
  const lo = Math.min(lumA, lumB);
  return (hi + 0.05) / (lo + 0.05);
}

function contrastInkForHex(hex) {
  const bgLum = relativeLuminance(hex);
  const darkInk = "#141920";
  const lightInk = "#ffffff";
  const darkRatio = contrastRatio(bgLum, relativeLuminance(darkInk));
  const lightRatio = contrastRatio(bgLum, relativeLuminance(lightInk));
  return darkRatio >= lightRatio ? darkInk : lightInk;
}

export function colorInfoOf(id) {
  if (id === "IDLE") {
    return { bg: "var(--idle-bg)", ink: "var(--idle-ink)", hex: "#e9edf2", isIdle: true, isCs: false };
  }
  if (id === "CS") {
    return { bg: "var(--cs-bg)", ink: "var(--cs-ink)", hex: "#343c47", isIdle: false, isCs: true };
  }
  const n = Math.max(0, (parseInt(String(id).slice(1), 10) || 1) - 1);
  if (n < PROCESS_PALETTE.length) {
    const entry = PROCESS_PALETTE[n];
    return { bg: entry.bg, ink: entry.ink, hex: entry.bg, isIdle: false, isCs: false };
  }
  const hue = (n * 137) % 360;
  let hex = hslToHex(hue, 52, 38);
  let ink = contrastInkForHex(hex);
  if (contrastRatio(relativeLuminance(hex), relativeLuminance(ink)) < 4.5) {
    hex = hslToHex(hue, 52, 30);
    ink = contrastInkForHex(hex);
  }
  return { bg: hex, ink, hex, isIdle: false, isCs: false };
}

export function processDotColor(id) {
  return colorInfoOf(id).bg;
}

// Read a text box as a whole number; returns NaN for blank, decimals, "1e1", and so on.
export function wholeNumber(text, allowNegative = false) {
  const s = String(text).trim();
  const ok = allowNegative ? /^-?\d+$/.test(s) : /^\d+$/.test(s);
  return ok ? Number(s) : NaN;
}

// Check the input; returns { procs, opts } or { error }.
export function readInput(rows, quantum, csTime, aging) {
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

// Random processes for quick testing (4-6 processes, P1 arrives at 0).
export function randomRows() {
  const n = 4 + Math.floor(Math.random() * 3);
  const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  return Array.from({ length: n }, (_, i) => ({
    id: "P" + (i + 1),
    arrival: i === 0 ? 0 : rand(0, 10),
    burst: rand(1, 10),
    priority: rand(1, 5),
  }));
}

export function download(name, href) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}

export function saveCsv(name, lines) {
  const text = lines
    .map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  download(name, url);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fmt = (x) => x.toFixed(2);

function makeHatchPattern(ctx, bg, stripe) {
  const tile = document.createElement("canvas");
  tile.width = 10;
  tile.height = 10;
  const tc = tile.getContext("2d");
  tc.fillStyle = bg;
  tc.fillRect(0, 0, 10, 10);
  tc.strokeStyle = stripe;
  tc.lineWidth = 2;
  tc.beginPath();
  tc.moveTo(-2, 10);
  tc.lineTo(10, -2);
  tc.moveTo(0, 12);
  tc.lineTo(12, 0);
  tc.stroke();
  return ctx.createPattern(tile, "repeat");
}

// Render the Gantt chart on a 1280x210 canvas and download it as a PNG.
export function saveGanttPng(result) {
  const gantt = result.gantt;
  if (!gantt || gantt.length === 0) return;

  const total = gantt[gantt.length - 1].end;
  const W = 1280;
  const H = 210;
  const left = 24;
  const right = 24;
  const top = 56;
  const barH = 68;
  const chartW = W - left - right;
  const scale = total > 0 ? chartW / total : chartW;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");

  const sansFont = "'IBM Plex Sans', 'Segoe UI', Arial, sans-serif";
  const monoFont = "'IBM Plex Mono', Consolas, monospace";

  // Background
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, W, H);

  // Header line
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.fillStyle = "#141920";
  c.font = `600 18px ${sansFont}`;
  c.fillText(`${result.name} — Gantt chart`, left, 28);

  c.textAlign = "right";
  c.fillStyle = "#5c6776";
  c.font = `500 13px ${monoFont}`;
  c.fillText(`Total time: ${total} units`, W - right, 28);

  // Hatch patterns matching the web UI
  const idlePattern = makeHatchPattern(c, "#e9edf2", "#cfd7e1");
  const csPattern = makeHatchPattern(c, "#343c47", "#4e5968");

  // Draw Gantt blocks
  for (const b of gantt) {
    const x = left + b.start * scale;
    const w = (b.end - b.start) * scale;
    const info = colorInfoOf(b.id);

    if (info.isIdle) {
      c.fillStyle = idlePattern || info.hex;
    } else if (info.isCs) {
      c.fillStyle = csPattern || info.hex;
    } else {
      c.fillStyle = info.hex;
    }
    c.fillRect(x, top, w, barH);

    // Subtle crisp divider between blocks
    c.strokeStyle = "#ffffff";
    c.lineWidth = 1;
    c.strokeRect(x, top, w, barH);

    if (w >= 28) {
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `600 13px ${sansFont}`;
      c.fillStyle = info.isIdle ? "#242c36" : info.isCs ? "#f4f6f8" : info.ink;
      c.fillText(b.id, x + w / 2, top + barH / 2);
    }
  }

  // Outer border around the chart bar
  c.strokeStyle = "#2b3440";
  c.lineWidth = 1.25;
  c.strokeRect(left, top, chartW, barH);

  // Edge-clamped tick labels
  const tickY = top + barH + 18;
  c.font = `500 12px ${monoFont}`;
  c.fillStyle = "#343c47";
  c.textBaseline = "top";

  // Start tick (0) left-aligned
  const startX = left;
  c.textAlign = "left";
  c.fillText(String(gantt[0].start), startX, tickY);
  let lastTickX = startX;

  // End tick (total) reserved right-aligned
  const endX = left + chartW;

  // Interior ticks centered with >= 28px spacing check
  c.textAlign = "center";
  for (let i = 1; i < gantt.length; i += 1) {
    const val = gantt[i].start;
    const x = left + val * scale;
    if (x - lastTickX >= 28 && endX - x >= 28) {
      c.fillText(String(val), x, tickY);
      lastTickX = x;
    }
  }

  c.textAlign = "right";
  c.fillText(String(total), endX, tickY);

  // Bottom legend row (unique processes + CS if present + IDLE if present)
  const seen = new Set();
  const procIds = [];
  let hasCs = false;
  let hasIdle = false;

  for (const b of gantt) {
    if (b.id === "CS") hasCs = true;
    else if (b.id === "IDLE") hasIdle = true;
    else if (!seen.has(b.id)) {
      seen.add(b.id);
      procIds.push(b.id);
    }
  }

  procIds.sort((a, b) => {
    const na = parseInt(String(a).slice(1), 10) || 0;
    const nb = parseInt(String(b).slice(1), 10) || 0;
    return na - nb;
  });

  const legendItems = [...procIds];
  if (hasCs) legendItems.push("CS");
  if (hasIdle) legendItems.push("IDLE");

  const legendY = H - 28;
  const swatchSize = 12;
  let cursorX = left;

  c.font = `500 12px ${sansFont}`;
  c.textAlign = "left";
  c.textBaseline = "middle";

  for (const id of legendItems) {
    const info = colorInfoOf(id);
    const label = id === "CS" ? "Context switch" : id === "IDLE" ? "Idle" : id;
    const labelW = c.measureText(label).width;

    if (cursorX + swatchSize + 6 + labelW > W - right) break;

    if (info.isIdle) {
      c.fillStyle = idlePattern || info.hex;
    } else if (info.isCs) {
      c.fillStyle = csPattern || info.hex;
    } else {
      c.fillStyle = info.hex;
    }
    c.fillRect(cursorX, legendY - swatchSize / 2, swatchSize, swatchSize);
    c.strokeStyle = "#8a95a5";
    c.lineWidth = 0.75;
    c.strokeRect(cursorX, legendY - swatchSize / 2, swatchSize, swatchSize);

    c.fillStyle = "#343c47";
    c.fillText(label, cursorX + swatchSize + 6, legendY);
    cursorX += swatchSize + 6 + labelW + 18;
  }

  download(`${result.name.replace(/[^A-Za-z0-9]+/g, "_")}_gantt.png`, canvas.toDataURL("image/png"));
}
