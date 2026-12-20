// CPU Scheduling Simulator - Sadiq, Malik Junaid Ahmed, Bilawal (CSC 320)
// display.hpp - terminal output: Gantt chart, metrics table, comparison table.
#ifndef DISPLAY_HPP
#define DISPLAY_HPP

#include <string>
#include <sys/types.h>
#include <vector>

#include "scheduler.hpp"

// ANSI colours on/off (--no-color turns them off)
void setColorEnabled(bool on);
bool colorEnabled();

// width of the terminal (ioctl TIOCGWINSZ), 100 if it cannot be read
int terminalWidth();

void printHeader();
void printProcesses(const std::vector<Process>& procs);
void printGantt(const Result& r, const std::vector<Process>& procs);
void printMetricsTable(const Result& r, const std::vector<Process>& procs);
void printSummary(const Result& r);

// one full run: title, Gantt chart, table, averages
void printRun(const AlgorithmInfo& algo, const Options& o, const std::vector<Process>& procs,
              const Result& r);

// one line of the comparison table (filled in by a child process)
struct CompareRow {
    std::string name;
    pid_t childPid = 0;
    bool ok = false;
    double avgWaiting = 0;
    double avgTurnaround = 0;
    double avgResponse = 0;
    double utilization = 0;
    int switches = 0;
    int totalTime = 0;
};
void printComparison(const std::vector<CompareRow>& rows, const Options& o);

// small helpers used by main.cpp
std::string bold(const std::string& s);
std::string green(const std::string& s);
std::string red(const std::string& s);
std::string yellow(const std::string& s);

#endif
