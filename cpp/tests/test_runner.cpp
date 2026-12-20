// CPU Scheduling Simulator - Sadiq, Malik Junaid Ahmed, Bilawal (CSC 320)
// test_runner.cpp - the same 25 checks as tests/check.mjs of the web version.
// Expected values were worked out by hand.

#include "scheduler.hpp"

#include <cmath>
#include <iostream>
#include <string>
#include <vector>

namespace {

const std::vector<Process> setA = {
    {"P1", 0, 5, 3}, {"P2", 1, 3, 2}, {"P3", 2, 8, 1}, {"P4", 3, 6, 4}};
// idle gap from 3 to 5, and P2/P3 tie on everything
const std::vector<Process> setB = {
    {"P1", 0, 3, 2}, {"P2", 5, 2, 1}, {"P3", 5, 2, 1}, {"P4", 6, 1, 3}};
// HRRN and SJF choose differently at time 3
const std::vector<Process> setC = {
    {"P1", 0, 3, 1}, {"P2", 1, 6, 1}, {"P3", 3, 2, 1}, {"P4", 5, 1, 1}};
// MLFQ preemption by a new arrival
const std::vector<Process> setD = {{"P1", 0, 10, 1}, {"P2", 5, 2, 1}};

struct Case {
    std::string name;
    Result r;
    std::string gantt;
    double wt, tat, rt;
    int cs;
};

struct MetricCase {
    std::string name;
    Result r;
    double util, thr;
};

}  // namespace

int main() {
    const std::vector<Case> tests = {
        {"A FCFS", fcfs(setA), "P1 0-5 | P2 5-8 | P3 8-16 | P4 16-22", 5.75, 11.25, 5.75, 3},
        {"A SJF", sjf(setA), "P1 0-5 | P2 5-8 | P4 8-14 | P3 14-22", 5.25, 10.75, 5.25, 3},
        {"A SRTF", srtf(setA), "P1 0-1 | P2 1-4 | P1 4-8 | P4 8-14 | P3 14-22", 5.0, 10.5, 4.25, 4},
        {"A RR q=2", roundRobin(setA, 2),
         "P1 0-2 | P2 2-4 | P3 4-6 | P1 6-8 | P4 8-10 | P2 10-11 | P3 11-13 | P1 13-14 | P4 14-16 | P3 16-18 | P4 18-20 | P3 20-22",
         9.75, 15.25, 2.0, 11},
        {"A Priority NP", priorityNP(setA), "P1 0-5 | P3 5-13 | P2 13-16 | P4 16-22", 7.0, 12.5, 7.0, 3},
        {"A Priority P", priorityP(setA), "P1 0-1 | P2 1-2 | P3 2-10 | P2 10-12 | P1 12-16 | P4 16-22", 8.0, 13.5, 3.25, 5},

        // context switch time = 1
        {"A FCFS cs=1", fcfs(setA, 1), "P1 0-5 | CS 5-6 | P2 6-9 | CS 9-10 | P3 10-18 | CS 18-19 | P4 19-25", 7.25, 12.75, 7.25, 3},
        {"A RR q=2 cs=1", roundRobin(setA, 2, 1),
         "P1 0-2 | CS 2-3 | P2 3-5 | CS 5-6 | P3 6-8 | CS 8-9 | P1 9-11 | CS 11-12 | P4 12-14 | CS 14-15 | P2 15-16 | CS 16-17 | P3 17-19 | CS 19-20 | P1 20-21 | CS 21-22 | P4 22-24 | CS 24-25 | P3 25-27 | CS 27-28 | P4 28-30 | CS 30-31 | P3 31-33",
         18.0, 23.5, 3.75, 11},

        // edge cases: idle CPU and ties
        {"B FCFS", fcfs(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2},
        {"B SJF", sjf(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P4 7-8 | P3 8-10", 1.0, 3.0, 1.0, 2},
        {"B SRTF", srtf(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P4 7-8 | P3 8-10", 1.0, 3.0, 1.0, 2},
        {"B RR q=2", roundRobin(setB, 2), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2},
        {"B Priority NP", priorityNP(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2},
        {"B Priority P", priorityP(setB), "P1 0-3 | IDLE 3-5 | P2 5-7 | P3 7-9 | P4 9-10", 1.25, 3.25, 1.25, 2},

        // extra algorithms on set A
        {"A LJF", ljf(setA), "P1 0-5 | P3 5-13 | P4 13-19 | P2 19-22", 7.75, 13.25, 7.75, 3},
        {"A LRTF", lrtf(setA),
         "P1 0-2 | P3 2-5 | P4 5-6 | P3 6-7 | P4 7-8 | P3 8-9 | P4 9-10 | P1 10-11 | P2 11-12 | P3 12-13 | P4 13-14 | P1 14-15 | P2 15-16 | P3 16-17 | P4 17-18 | P1 18-19 | P2 19-20 | P3 20-21 | P4 21-22",
         13.5, 19.0, 3.0, 18},
        {"A HRRN", hrrn(setA), "P1 0-5 | P2 5-8 | P4 8-14 | P3 14-22", 5.25, 10.75, 5.25, 3},
        {"A Priority aging=5", priorityAging(setA, 5),
         "P1 0-1 | P2 1-2 | P3 2-7 | P2 7-9 | P3 9-11 | P1 11-14 | P3 14-15 | P1 15-16 | P4 16-22", 8.5, 14.0, 3.25, 8},
        {"A MLFQ q=2", mlfq(setA, 2),
         "P1 0-2 | P2 2-4 | P3 4-6 | P4 6-8 | P1 8-11 | P2 11-12 | P3 12-16 | P4 16-20 | P3 20-22", 9.25, 14.75, 1.5, 8},

        // set C: HRRN picks the long waiting job P2 at time 3, SJF picks P3
        {"C HRRN", hrrn(setC), "P1 0-3 | P2 3-9 | P4 9-10 | P3 10-12", 3.25, 6.25, 3.25, 3},
        {"C SJF", sjf(setC), "P1 0-3 | P3 3-5 | P4 5-6 | P2 6-12", 1.25, 4.25, 1.25, 3},

        // set D: P2 arrives in the top MLFQ queue and preempts P1 in the second queue
        {"D MLFQ q=2", mlfq(setD, 2), "P1 0-5 | P2 5-7 | P1 7-12", 1.0, 7.0, 0.0, 2},
    };

    const std::vector<MetricCase> metricTests = {
        {"A FCFS utilisation", fcfs(setA), 100, 4.0 / 22},
        {"A FCFS cs=1 utilisation", fcfs(setA, 1), 88, 4.0 / 25},
        {"B FCFS utilisation (idle 3-5)", fcfs(setB), 80, 4.0 / 10},
    };

    int passed = 0;
    for (const Case& t : tests) {
        bool ok = ganttText(t.r) == t.gantt && t.r.avgWaiting == t.wt && t.r.avgTurnaround == t.tat &&
                  t.r.avgResponse == t.rt && t.r.switches == t.cs;
        if (ok) passed++;
        std::cout << (ok ? "PASS" : "FAIL") << "  " << t.name << "\n";
        if (!ok) {
            std::cout << "   got gantt: " << ganttText(t.r) << "\n";
            std::cout << "   got WT, TAT, RT, CS: " << t.r.avgWaiting << " " << t.r.avgTurnaround << " "
                      << t.r.avgResponse << " " << t.r.switches << "\n";
        }
    }
    for (const MetricCase& t : metricTests) {
        bool ok = std::fabs(t.r.utilization - t.util) < 1e-9 && std::fabs(t.r.throughput - t.thr) < 1e-9;
        if (ok) passed++;
        std::cout << (ok ? "PASS" : "FAIL") << "  " << t.name << "\n";
        if (!ok)
            std::cout << "   got utilisation, throughput: " << t.r.utilization << " " << t.r.throughput << "\n";
    }

    const int total = static_cast<int>(tests.size() + metricTests.size());
    std::cout << "\n" << passed << "/" << total << " passed\n";
    return passed == total ? 0 : 1;
}
