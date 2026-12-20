// CPU Scheduling Simulator - Sadiq, Malik Junaid Ahmed, Bilawal (CSC 320)
// scheduler.hpp - data types and the 11 scheduling algorithms.
//
// A process has an id ("P1"), an arrival time, a burst time and a priority.
// Lower priority number = higher priority.
// csTime = context switch time. It is added every time the CPU moves from one
// process to a different process. It is not added for the first process or
// after the CPU was idle, because then there is no old process to save.
#ifndef SCHEDULER_HPP
#define SCHEDULER_HPP

#include <string>
#include <vector>

struct Process {
    std::string id;
    int arrival = 0;
    int burst = 1;
    int priority = 0;
};

// one block of the Gantt chart; id is a process id, "CS" or "IDLE"
struct Block {
    std::string id;
    int start = 0;
    int end = 0;
};

// one row of the result table
struct Row {
    std::string id;
    int arrival = 0;
    int burst = 0;
    int priority = 0;
    int completion = 0;
    int turnaround = 0;  // TAT = CT - AT
    int waiting = 0;     // WT  = TAT - BT
    int response = 0;    // RT  = first time on CPU - AT
};

struct Result {
    std::vector<Block> gantt;
    std::vector<Row> rows;
    double avgWaiting = 0;
    double avgTurnaround = 0;
    double avgResponse = 0;
    int switches = 0;
    int totalTime = 0;
    double utilization = 0;  // CPU utilisation in %
    double throughput = 0;   // processes finished per time unit
};

// settings shared by all algorithms
struct Options {
    int quantum = 2;  // used by RR and MLFQ
    int csTime = 0;   // context switch time
    int aging = 5;    // used by Priority with aging
};

// the algorithms
Result fcfs(const std::vector<Process>& p, int csTime = 0);
Result sjf(const std::vector<Process>& p, int csTime = 0);
Result srtf(const std::vector<Process>& p, int csTime = 0);
Result ljf(const std::vector<Process>& p, int csTime = 0);
Result lrtf(const std::vector<Process>& p, int csTime = 0);
Result hrrn(const std::vector<Process>& p, int csTime = 0);
Result roundRobin(const std::vector<Process>& p, int quantum, int csTime = 0);
Result priorityNP(const std::vector<Process>& p, int csTime = 0);
Result priorityP(const std::vector<Process>& p, int csTime = 0);
Result priorityAging(const std::vector<Process>& p, int aging = 5, int csTime = 0);
Result mlfq(const std::vector<Process>& p, int quantum, int csTime = 0);

// list of algorithms (same order and keys as the web version)
struct AlgorithmInfo {
    std::string key;
    std::string name;
    bool usesQuantum;
    bool usesAging;
};
const std::vector<AlgorithmInfo>& algorithms();

// index of the algorithm with this key in algorithms(), or -1
int findAlgorithm(const std::string& key);

// run algorithm number `index` of algorithms()
Result runAlgorithm(int index, const std::vector<Process>& p, const Options& o);

// gantt chart as text, e.g. "P1 0-5 | P2 5-8"
std::string ganttText(const Result& r);

// read a process file (lines "PID arrival burst priority", '#' starts a comment).
// returns false and fills `error` if the file cannot be used.
bool loadProcessFile(const std::string& path, std::vector<Process>& out, std::string& error);

#endif
