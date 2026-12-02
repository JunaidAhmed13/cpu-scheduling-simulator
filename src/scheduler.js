// scheduler.js
// All the CPU scheduling logic of the project is in this file.
// The GUI (App.jsx) only collects the input and shows what these functions return.
//
// A process looks like: { id: "P1", arrival: 0, burst: 5, priority: 3 }
// Lower priority number = higher priority.
// csTime = context switch time (our own feature). It is added every time the
// CPU moves from one process to a different process. It is not added for the
// first process or after the CPU was idle, because then there is no old
// process whose state has to be saved.

// ---------- small helpers ----------

// make a working copy of the processes so we never change the user's input
function copyProcesses(processes) {
  return processes.map((p, index) => ({
    ...p,
    index: index, // position in the input table, used to break ties
    remaining: p.burst,
    start: -1, // time the process first gets the CPU (-1 = not yet)
    completion: 0,
  }));
}

// add a block to the Gantt chart; join it with the last block if it is the same process
function addBlock(gantt, id, start, end) {
  const last = gantt[gantt.length - 1];
  if (last && last.id === id && last.end === start) {
    last.end = end;
  } else {
    gantt.push({ id: id, start: start, end: end });
  }
}

// tie breaking rule used by every algorithm: earlier arrival first, then lower index (P1 before P2)
function tieBreak(a, b) {
  if (a.arrival !== b.arrival) return a.arrival - b.arrival;
  return a.index - b.index;
}

// pick the best process from the ready list using the given key (smaller key wins)
function pickBest(ready, key) {
  let best = ready[0];
  for (const p of ready) {
    const diff = key(p) - key(best);
    if (diff < 0 || (diff === 0 && tieBreak(p, best) < 0)) best = p;
  }
  return best;
}

// add the context switch block if the CPU is moving to a different process
// returns the new time
function contextSwitch(gantt, lastId, nextId, time, csTime) {
  if (lastId !== null && lastId !== nextId && csTime > 0) {
    addBlock(gantt, "CS", time, time + csTime);
    return time + csTime;
  }
  return time;
}

// count context switches = number of times the CPU went from one process straight to another
function countSwitches(gantt) {
  let count = 0;
  let last = null;
  for (const block of gantt) {
    if (block.id === "IDLE") {
      last = null; // after idle there is nothing to switch from
    } else if (block.id !== "CS") {
      if (last !== null && last !== block.id) count++;
      last = block.id;
    }
  }
  return count;
}

// work out completion, turnaround, waiting and response time, and the averages
function buildResult(procs, gantt) {
  const rows = procs.map((p) => {
    const turnaround = p.completion - p.arrival; // TAT = CT - AT
    const waiting = turnaround - p.burst; // WT = TAT - BT
    const response = p.start - p.arrival; // RT = first time on CPU - AT
    return {
      id: p.id,
      arrival: p.arrival,
      burst: p.burst,
      priority: p.priority,
      completion: p.completion,
      turnaround: turnaround,
      waiting: waiting,
      response: response,
    };
  });

  const n = rows.length;
  const sum = (field) => rows.reduce((total, r) => total + r[field], 0);
  const totalTime = gantt[gantt.length - 1].end;
  const busy = sum("burst"); // time the CPU spent running processes (not idle, not CS)
  return {
    gantt: gantt,
    rows: rows,
    avgWaiting: sum("waiting") / n,
    avgTurnaround: sum("turnaround") / n,
    avgResponse: sum("response") / n,
    switches: countSwitches(gantt),
    totalTime: totalTime,
    utilization: (busy / totalTime) * 100, // CPU utilisation in %
    throughput: n / totalTime, // processes finished per time unit
  };
}

// ---------- non-preemptive algorithms (FCFS, SJF, LJF, HRRN, Priority) ----------
// Once a process gets the CPU it runs until it finishes.
// key(p, time) decides which ready process goes next (smaller key wins).
function nonPreemptive(processes, csTime, key) {
  const procs = copyProcesses(processes);
  const gantt = [];
  let time = 0;
  let done = 0;
  let lastId = null;

  while (done < procs.length) {
    // ready list = arrived and not finished
    const ready = procs.filter((p) => p.arrival <= time && p.remaining > 0);

    if (ready.length === 0) {
      // nothing has arrived yet, so the CPU is idle until the next arrival
      const next = Math.min(...procs.filter((p) => p.remaining > 0).map((p) => p.arrival));
      addBlock(gantt, "IDLE", time, next);
      time = next;
      lastId = null;
      continue;
    }

    const now = time;
    const p = pickBest(ready, (x) => key(x, now));
    time = contextSwitch(gantt, lastId, p.id, time, csTime);

    p.start = time;
    addBlock(gantt, p.id, time, time + p.burst);
    time += p.burst;
    p.remaining = 0;
    p.completion = time;
    done++;
    lastId = p.id;
  }
  return buildResult(procs, gantt);
}

// ---------- preemptive algorithms (SRTF, LRTF, Preemptive Priority, Priority with aging) ----------
// Every time unit we check again which ready process should have the CPU,
// so a newly arrived process can take the CPU away from the running one.
function preemptive(processes, csTime, key) {
  const procs = copyProcesses(processes);
  const gantt = [];
  let time = 0;
  let done = 0;
  let lastId = null;

  while (done < procs.length) {
    const ready = procs.filter((p) => p.arrival <= time && p.remaining > 0);

    if (ready.length === 0) {
      addBlock(gantt, "IDLE", time, time + 1);
      time++;
      lastId = null;
      continue;
    }

    const now = time;
    const p = pickBest(ready, (x) => key(x, now));
    time = contextSwitch(gantt, lastId, p.id, time, csTime);

    if (p.start === -1) p.start = time;
    addBlock(gantt, p.id, time, time + 1); // run for one time unit
    time++;
    p.remaining--;
    if (p.remaining === 0) {
      p.completion = time;
      done++;
    }
    lastId = p.id;
  }
  return buildResult(procs, gantt);
}

// ---------- the six main algorithms ----------

// First Come First Served: earliest arrival first
export function fcfs(processes, csTime = 0) {
  return nonPreemptive(processes, csTime, (p) => p.arrival);
}

// Shortest Job First (non-preemptive): smallest burst first
export function sjf(processes, csTime = 0) {
  return nonPreemptive(processes, csTime, (p) => p.burst);
}

// Shortest Remaining Time First (preemptive SJF): smallest remaining time first
export function srtf(processes, csTime = 0) {
  return preemptive(processes, csTime, (p) => p.remaining);
}

// Priority (non-preemptive): smallest priority number first
export function priorityNP(processes, csTime = 0) {
  return nonPreemptive(processes, csTime, (p) => p.priority);
}

// Priority (preemptive): smallest priority number first, can take the CPU away
export function priorityP(processes, csTime = 0) {
  return preemptive(processes, csTime, (p) => p.priority);
}

// Round Robin: each process gets at most `quantum` time units, then goes to the back of the queue
export function roundRobin(processes, quantum, csTime = 0) {
  const procs = copyProcesses(processes);
  const order = [...procs].sort(tieBreak); // processes in arrival order
  const queue = [];
  const gantt = [];
  let time = 0;
  let done = 0;
  let next = 0; // index in `order` of the next process that has not arrived yet
  let lastId = null;

  // put every process that has arrived by `time` at the back of the ready queue
  function addArrivals() {
    while (next < order.length && order[next].arrival <= time) {
      queue.push(order[next]);
      next++;
    }
  }

  addArrivals();
  while (done < procs.length) {
    if (queue.length === 0) {
      // CPU idle until the next process arrives
      addBlock(gantt, "IDLE", time, order[next].arrival);
      time = order[next].arrival;
      lastId = null;
      addArrivals();
      continue;
    }

    const p = queue.shift();
    time = contextSwitch(gantt, lastId, p.id, time, csTime);
    addArrivals(); // processes that arrived during the context switch

    if (p.start === -1) p.start = time;
    const run = Math.min(quantum, p.remaining);
    addBlock(gantt, p.id, time, time + run);
    time += run;
    p.remaining -= run;

    // new arrivals join the queue before the process that was just preempted
    addArrivals();
    if (p.remaining > 0) {
      queue.push(p);
    } else {
      p.completion = time;
      done++;
    }
    lastId = p.id;
  }
  return buildResult(procs, gantt);
}

// ---------- extra algorithms ----------

// Longest Job First (non-preemptive): largest burst first
export function ljf(processes, csTime = 0) {
  return nonPreemptive(processes, csTime, (p) => -p.burst);
}

// Longest Remaining Time First (preemptive LJF): largest remaining time first
export function lrtf(processes, csTime = 0) {
  return preemptive(processes, csTime, (p) => -p.remaining);
}

// Highest Response Ratio Next (non-preemptive):
// response ratio = (time waited so far + burst) / burst, highest ratio goes first.
// A long job's ratio keeps growing while it waits, so it cannot starve.
export function hrrn(processes, csTime = 0) {
  return nonPreemptive(processes, csTime, (p, time) => -((time - p.arrival + p.burst) / p.burst));
}

// Priority (preemptive) with aging: for every `aging` time units a process has spent
// waiting in total, its priority number goes down by 1 (so its priority goes up).
// waited so far = time since arrival - time it has already run.
export function priorityAging(processes, aging = 5, csTime = 0) {
  return preemptive(processes, csTime, (p, time) => {
    const waited = time - p.arrival - (p.burst - p.remaining);
    return p.priority - Math.floor(waited / aging);
  });
}

// Multilevel Feedback Queue with three queues:
//   Q0: Round Robin, quantum q      (every new process starts here)
//   Q1: Round Robin, quantum 2q     (a process that used its whole slice in Q0 moves here)
//   Q2: FCFS                        (a process that used its whole slice in Q1 moves here)
// A lower queue runs only when all higher queues are empty. If a process arrives in a
// higher queue while a lower-queue process is running, the running process is preempted
// and goes back to the end of its own queue (it is not moved down).
export function mlfq(processes, quantum, csTime = 0) {
  const procs = copyProcesses(processes);
  const order = [...procs].sort(tieBreak);
  const queues = [[], [], []];
  const slices = [quantum, 2 * quantum, Infinity];
  const gantt = [];
  let time = 0;
  let done = 0;
  let next = 0;
  let lastId = null;
  let current = null; // process on the CPU
  let used = 0; // time units used by `current` in its present slice

  function addArrivals() {
    while (next < order.length && order[next].arrival <= time) {
      order[next].level = 0;
      queues[0].push(order[next]);
      next++;
    }
  }

  addArrivals();
  while (done < procs.length) {
    // a process waiting in a higher queue takes the CPU from the running one
    if (current && queues.slice(0, current.level).some((q) => q.length > 0)) {
      queues[current.level].push(current);
      current = null;
    }

    if (!current) {
      const level = queues.findIndex((q) => q.length > 0);
      if (level === -1) {
        // nothing ready: CPU idle until the next arrival
        addBlock(gantt, "IDLE", time, order[next].arrival);
        time = order[next].arrival;
        lastId = null;
        addArrivals();
        continue;
      }
      current = queues[level].shift();
      used = 0;
      time = contextSwitch(gantt, lastId, current.id, time, csTime);
      addArrivals(); // processes that arrived during the context switch
    }

    const p = current;
    if (p.start === -1) p.start = time;
    addBlock(gantt, p.id, time, time + 1); // run for one time unit
    time++;
    p.remaining--;
    used++;
    lastId = p.id;
    addArrivals(); // new arrivals join before a process that is moved down

    if (p.remaining === 0) {
      p.completion = time;
      done++;
      current = null;
    } else if (used === slices[p.level]) {
      p.level++; // used its whole slice: move down one queue
      queues[p.level].push(p);
      current = null;
    }
  }
  return buildResult(procs, gantt);
}

// list used by the GUI for the drop-down and the comparison
// o = { quantum, csTime, aging }
export const ALGORITHMS = [
  { key: "fcfs", name: "FCFS", run: (procs, o) => fcfs(procs, o.csTime) },
  { key: "sjf", name: "SJF (non-preemptive)", run: (procs, o) => sjf(procs, o.csTime) },
  { key: "srtf", name: "SRTF (preemptive SJF)", run: (procs, o) => srtf(procs, o.csTime) },
  { key: "ljf", name: "LJF (non-preemptive)", run: (procs, o) => ljf(procs, o.csTime) },
  { key: "lrtf", name: "LRTF (preemptive LJF)", run: (procs, o) => lrtf(procs, o.csTime) },
  { key: "hrrn", name: "HRRN", run: (procs, o) => hrrn(procs, o.csTime) },
  { key: "rr", name: "Round Robin", run: (procs, o) => roundRobin(procs, o.quantum, o.csTime) },
  { key: "pnp", name: "Priority (non-preemptive)", run: (procs, o) => priorityNP(procs, o.csTime) },
  { key: "pp", name: "Priority (preemptive)", run: (procs, o) => priorityP(procs, o.csTime) },
  { key: "page", name: "Priority with aging", run: (procs, o) => priorityAging(procs, o.aging, o.csTime) },
  { key: "mlfq", name: "MLFQ (3 queues)", run: (procs, o) => mlfq(procs, o.quantum, o.csTime) },
];

// algorithms that use the time quantum / aging interval (so the GUI can show the right settings)
export const USES_QUANTUM = ["rr", "mlfq"];
export const USES_AGING = ["page"];
