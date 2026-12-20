# CPU Scheduling Simulator

Operating Systems (CSC 320) semester project, BS(CS)-5B, Bahria University Islamabad.

Group members:
- Muhammad Sadiq Aslam Khan (01-134242-091)
- Malik Junaid Ahmed (01-134242-061)
- Bilawal Khokhar (01-134242-036)

**Live version (no install needed):** https://junaidahmed13.github.io/cpu-scheduling-simulator/

**Second copy on Vercel:** https://os-cpusim.vercel.app

## What it does

It simulates these CPU scheduling algorithms:

- FCFS (First Come First Served)
- SJF (Shortest Job First, non-preemptive)
- SRTF (Shortest Remaining Time First, the preemptive form of SJF)
- LJF (Longest Job First) and LRTF (Longest Remaining Time First)
- HRRN (Highest Response Ratio Next)
- Round Robin (with a time quantum you choose)
- Priority, both non-preemptive and preemptive (lower number = higher priority)
- Priority with aging (a waiting process gains priority, so it cannot starve)
- MLFQ, a multilevel feedback queue with three levels (quantum q, quantum 2q, then FCFS)

For each run it shows a Gantt chart and the completion, turnaround, waiting and response time of every process, along with the averages, the number of context switches, the CPU utilisation and the throughput. **Compare all algorithms** runs all eleven on the same input and draws a bar chart.

Other features:

- **Context switch time** (our own feature): each time the CPU moves from one process to a different one, that much time is added and appears as a `CS` block on the Gantt chart, so you can see how the overhead raises waiting and turnaround times (most of all in Round Robin).
- **Step-by-step playback:** play the schedule one time unit at a time and see which process has the CPU, which are waiting and which have finished.
- **Export:** save the results or the comparison as a CSV file, and the Gantt chart as a PNG image.
- **Random input** button and a slider for the time quantum.
- Input checking: every box must hold a whole number in range; the results update as soon as the input changes.
- Dark/light mode.

## How to run

Open the live version above, or run it on your own computer. You need Node.js 18 or newer.

```
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

To check the simulator against our hand-worked answers:

```
npm test
```

## C++ version (Linux terminal)

The `cpp/` folder has the same 11 algorithms in C++17, with a terminal Gantt chart, a keyboard menu and a
`--compare` mode that runs each algorithm in its own child process with `fork()` and `waitpid()`.
We built and tested it on Ubuntu 26.04 in VMware. It passes the same 25 checks.

```
cd cpp
make && make test
./scheduler --file samples/setA.txt --algo rr --quantum 2 --cs 1
```

See `cpp/README.md` for all options.

## Files

| File | What it has |
|---|---|
| `src/scheduler.js` | All the scheduling algorithms and the time calculations |
| `src/App.jsx` | Holds the input state, runs the chosen algorithm and lays out the page |
| `src/utils/ui.js` | Input checks, sample input, process colours, CSV and PNG export |
| `src/components/` | ProcessPanel, SettingsPanel, ResultCard, GanttChart and ComparisonCard |
| `src/styles.css` | Page styling, light and dark mode |
| `tests/check.mjs` | 25 test cases that compare the simulator with answers we worked out by hand |
| `cpp/` | C++ terminal version: Makefile, src, include, tests, samples |
