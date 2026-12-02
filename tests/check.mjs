// check.mjs - compares the simulator with answers we worked out by hand.
// Run with:  npm test
import { fcfs, sjf, srtf, roundRobin, priorityNP, priorityP, ljf, lrtf, hrrn, priorityAging, mlfq } from "../src/scheduler.js";

// Test set A (4 processes, used in the report)
const setA = [
  { id: "P1", arrival: 0, burst: 5, priority: 3 },
  { id: "P2", arrival: 1, burst: 3, priority: 2 },
  { id: "P3", arrival: 2, burst: 8, priority: 1 },
  { id: "P4", arrival: 3, burst: 6, priority: 4 },
];

// Test set B (idle gap from 3 to 5, and P2/P3 tie on everything)
const setB = [
  { id: "P1", arrival: 0, burst: 3, priority: 2 },
  { id: "P2", arrival: 5, burst: 2, priority: 1 },
  { id: "P3", arrival: 5, burst: 2, priority: 1 },
  { id: "P4", arrival: 6, burst: 1, priority: 3 },
];

// Test set C (HRRN and SJF choose differently at time 3)
const setC = [
  { id: "P1", arrival: 0, burst: 3, priority: 1 },
  { id: "P2", arrival: 1, burst: 6, priority: 1 },
  { id: "P3", arrival: 3, burst: 2, priority: 1 },
  { id: "P4", arrival: 5, burst: 1, priority: 1 },
];

// Test set D (MLFQ preemption by a new arrival)
const setD = [
  { id: "P1", arrival: 0, burst: 10, priority: 1 },
  { id: "P2", arrival: 5, burst: 2, priority: 1 },
];

// gantt chart as text, e.g. "P1 0-5 | P2 5-8"
const ganttText = (r) => r.gantt.map((b) => `${b.id} ${b.start}-${b.end}`).join(" | ");

// expected values worked out by hand: [gantt, avg WT, avg TAT, avg RT, context switches]
const tests = [
  ["A FCFS", fcfs(setA), "P1 0-5 | P2 5-8 | P3 8-16 | P4 16-22", 5.75, 11.25, 5.75, 3],
  ["A SJF", sjf(setA), "P1 0-5 | P2 5-8 | P4 8-14 | P3 14-22", 5.25, 10.75, 5.25, 3],
  ["A SRTF", srtf(setA), "P1 0-1 | P2 1-4 | P1 4-8 | P4 8-14 | P3 14-22", 5.0, 10.5, 4.25, 4],
  ["A RR q=2", roundRobin(setA, 2),
    "P1 0-2 | P2 2-4 | P3 4-6 | P1 6-8 | P4 8-10 | P2 10-11 | P3 11-13 | P1 13-14 | P4 14-16 | P3 16-18 | P4 18-20 | P3 20-22",
    9.75, 15.25, 2.0, 11],
  ["A Priority NP", priorityNP(setA), "P1 0-5 | P3 5-13 | P2 13-16 | P4 16-22", 7.0, 12.5, 7.0, 3],
  ["A Priority P", priorityP(setA), "P1 0-1 | P2 1-2 | P3 2-10 | P2 10-12 | P1 12-16 | P4 16-22", 8.0, 13.5, 3.25, 5],

  // own feature: context switch time = 1
  ["A FCFS cs=1", fcfs(setA, 1), "P1 0-5 | CS 5-6 | P2 6-9 | CS 9-10 | P3 10-18 | CS 18-19 | P4 19-25", 7.25, 12.75, 7.25, 3],
  ["A RR q=2 cs=1", roundRobin(setA, 2, 1),
    "P1 0-2 | CS 2-3 | P2 3-5 | CS 5-6 | P3 6-8 | CS 8-9 | P1 9-11 | CS 11-12 | P4 12-14 | CS 14-15 | P2 15-16 | CS 16-17 | P3 17-19 | CS 19-20 | P1 20-21 | CS 21-22 | P4 22-24 | CS 24-25 | P3 25-27 | CS 27-28 | P4 28-30 | CS 30-31 | P3 31-33",
    18.0, 23.5, 3.75, 11],

  // edge cases: idle CPU and ties
  ["B FCFS", fcfs(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2],
  ["B SJF", sjf(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P4 7-8 | P3 8-10", 1.0, 3.0, 1.0, 2],
  ["B SRTF", srtf(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P4 7-8 | P3 8-10", 1.0, 3.0, 1.0, 2],
  ["B RR q=2", roundRobin(setB, 2), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2],
  ["B Priority NP", priorityNP(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2],
  ["B Priority P", priorityP(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2],

  // extra algorithms on set A
  ["A LJF", ljf(setA), "P1 0-5 | P3 5-13 | P4 13-19 | P2 19-22", 7.75, 13.25, 7.75, 3],
  ["A LRTF", lrtf(setA),
    "P1 0-2 | P3 2-5 | P4 5-6 | P3 6-7 | P4 7-8 | P3 8-9 | P4 9-10 | P1 10-11 | P2 11-12 | P3 12-13 | P4 13-14 | P1 14-15 | P2 15-16 | P3 16-17 | P4 17-18 | P1 18-19 | P2 19-20 | P3 20-21 | P4 21-22",
    13.5, 19.0, 3.0, 18],
  ["A HRRN", hrrn(setA), "P1 0-5 | P2 5-8 | P4 8-14 | P3 14-22", 5.25, 10.75, 5.25, 3],
  ["A Priority aging=5", priorityAging(setA, 5),
    "P1 0-1 | P2 1-2 | P3 2-7 | P2 7-9 | P3 9-11 | P1 11-14 | P3 14-15 | P1 15-16 | P4 16-22", 8.5, 14.0, 3.25, 8],
  ["A MLFQ q=2", mlfq(setA, 2),
    "P1 0-2 | P2 2-4 | P3 4-6 | P4 6-8 | P1 8-11 | P2 11-12 | P3 12-16 | P4 16-20 | P3 20-22", 9.25, 14.75, 1.5, 8],

  // set C: HRRN picks the long waiting job P2 at time 3, where SJF would pick P3
  ["C HRRN", hrrn(setC), "P1 0-3 | P2 3-9 | P4 9-10 | P3 10-12", 3.25, 6.25, 3.25, 3],
  ["C SJF", sjf(setC), "P1 0-3 | P3 3-5 | P4 5-6 | P2 6-12", 1.25, 4.25, 1.25, 3],

  // set D: P2 arrives in the top MLFQ queue and preempts P1, which is running in the second queue
  ["D MLFQ q=2", mlfq(setD, 2), "P1 0-5 | P2 5-7 | P1 7-12", 1.0, 7.0, 0.0, 2],
];

// CPU utilisation (%) and throughput: [name, result, utilisation, throughput]
const metricTests = [
  ["A FCFS utilisation", fcfs(setA), 100, 4 / 22],
  ["A FCFS cs=1 utilisation", fcfs(setA, 1), 88, 4 / 25],
  ["B FCFS utilisation (idle 3-5)", fcfs(setB), 80, 4 / 10],
];

let passed = 0;
for (const [name, r, gantt, wt, tat, rt, cs] of tests) {
  const ok = ganttText(r) === gantt && r.avgWaiting === wt && r.avgTurnaround === tat &&
    r.avgResponse === rt && r.switches === cs;
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) {
    console.log("   got gantt:", ganttText(r));
    console.log("   got WT, TAT, RT, CS:", r.avgWaiting, r.avgTurnaround, r.avgResponse, r.switches);
  }
}
for (const [name, r, util, thr] of metricTests) {
  const ok = Math.abs(r.utilization - util) < 1e-9 && Math.abs(r.throughput - thr) < 1e-9;
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) console.log("   got utilisation, throughput:", r.utilization, r.throughput);
}
const total = tests.length + metricTests.length;
console.log(`\n${passed} of ${total} tests passed`);
if (passed !== total) process.exit(1);
