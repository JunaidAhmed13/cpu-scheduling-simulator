// CPU Scheduling Simulator - Sadiq, Malik Junaid Ahmed, Bilawal (CSC 320)
// display.cpp - Gantt chart, metrics table and comparison table.

#include "display.hpp"

#include <cstdio>
#include <iostream>
#include <map>
#include <sys/ioctl.h>
#include <unistd.h>

static bool useColor = true;

// ANSI colour codes
static const char* RESET = "\033[0m";
static const char* CS_COLOR = "\033[97;100m";  // white on grey
static const char* IDLE_COLOR = "\033[2m";     // dim
static const int NCOLORS = 8;
// background colours for the Gantt chart (black text)
static const char* BG[NCOLORS] = {"\033[30;106m", "\033[30;103m", "\033[30;102m", "\033[30;105m",
                                  "\033[30;104m", "\033[30;101m", "\033[30;47m",  "\033[30;43m"};
// text colours for the tables
static const char* FG[NCOLORS] = {"\033[1;96m", "\033[1;93m", "\033[1;92m", "\033[1;95m",
                                  "\033[1;94m", "\033[1;91m", "\033[1;97m", "\033[1;33m"};

// one block of the chart, ready to print
struct Cell {
    std::string text;
    std::string color;
    int start;
    int end;
};

// wrap s in a colour code (or not, with --no-color)
static std::string paint(const std::string& code, const std::string& s) {
    if (!useColor) return s;
    return code + s + RESET;
}

// add spaces after s until it is `width` long
static std::string padRight(const std::string& s, size_t width) {
    if (s.size() >= width) return s;
    return s + std::string(width - s.size(), ' ');
}

// add spaces before s until it is `width` long
static std::string padLeft(const std::string& s, size_t width) {
    if (s.size() >= width) return s;
    return std::string(width - s.size(), ' ') + s;
}

// number with 2 decimals
static std::string fixed2(double v) {
    char buf[32];
    std::snprintf(buf, sizeof(buf), "%.2f", v);
    return buf;
}

// colour number of each process (by its place in the input list)
static std::map<std::string, int> colorMap(const std::vector<Process>& procs) {
    std::map<std::string, int> m;
    for (size_t i = 0; i < procs.size(); i++) m[procs[i].id] = i % NCOLORS;
    return m;
}

// table border like +------+-----+
static std::string border(const std::vector<size_t>& widths) {
    std::string s = "+";
    for (size_t i = 0; i < widths.size(); i++) s += std::string(widths[i] + 2, '-') + "+";
    return s;
}

// table heading row like | PID | AT |
static std::string headRow(const std::vector<std::string>& names, const std::vector<size_t>& widths) {
    std::string s = "|";
    for (size_t i = 0; i < names.size(); i++) s += " " + padRight(names[i], widths[i]) + " |";
    return s;
}

void setColorEnabled(bool on) { useColor = on; }
bool colorEnabled() { return useColor; }

std::string bold(const std::string& s) { return paint("\033[1m", s); }
std::string green(const std::string& s) { return paint("\033[1;32m", s); }
std::string red(const std::string& s) { return paint("\033[1;31m", s); }
std::string yellow(const std::string& s) { return paint("\033[1;33m", s); }

// terminal width from ioctl, 100 if it cannot be read
int terminalWidth() {
    struct winsize ws;
    if (ioctl(STDOUT_FILENO, TIOCGWINSZ, &ws) == 0 && ws.ws_col >= 40) return ws.ws_col;
    return 100;
}

// title box with our PID
void printHeader() {
    std::string bar(66, '=');
    std::cout << paint("\033[1;36m", bar) << "\n";
    std::cout << bold("  CPU SCHEDULING SIMULATOR  (terminal version, C++17)") << "\n";
    std::cout << "  CSC 320 Operating Systems - Sadiq, Malik Junaid Ahmed, Bilawal\n";
    std::cout << "  Process ID getpid() = " << yellow(std::to_string(getpid()))
              << "    parent getppid() = " << getppid() << "\n";
    std::cout << paint("\033[1;36m", bar) << "\n";
}

// table of the input processes
void printProcesses(const std::vector<Process>& procs) {
    if (procs.empty()) {
        std::cout << "  (no processes yet)\n";
        return;
    }
    std::map<std::string, int> colors = colorMap(procs);
    std::vector<size_t> w = {4, 7, 5, 8};
    std::cout << border(w) << "\n" << headRow({"PID", "Arrival", "Burst", "Priority"}, w) << "\n"
              << border(w) << "\n";
    for (size_t i = 0; i < procs.size(); i++) {
        const Process& p = procs[i];
        std::cout << "| " << paint(FG[colors[p.id]], padRight(p.id, 4)) << " | "
                  << padLeft(std::to_string(p.arrival), 7) << " | " << padLeft(std::to_string(p.burst), 5)
                  << " | " << padLeft(std::to_string(p.priority), 8) << " |\n";
    }
    std::cout << border(w) << "\n";
}

// how wide a block is drawn: room for the label and the start time
static int cellWidth(const Block& b, int unit) {
    int width = (b.end - b.start) * unit;
    int label = b.id.size();
    if (b.id != "CS") label += 2;  // one space on each side
    int timeLabel = std::to_string(b.start).size() + 1;
    if (width < label) width = label;
    if (width < timeLabel) width = timeLabel;
    return width;
}

// turn the Gantt blocks into printable cells
static std::vector<Cell> makeCells(const Result& r, const std::vector<Process>& procs, int unit) {
    std::map<std::string, int> colors = colorMap(procs);
    std::vector<Cell> cells;
    for (size_t i = 0; i < r.gantt.size(); i++) {
        const Block& b = r.gantt[i];
        int width = cellWidth(b, unit);
        std::string text = b.id;
        if (width >= (int)b.id.size() + 2) text = " " + b.id;

        Cell c;
        c.text = padRight(text, width);
        c.start = b.start;
        c.end = b.end;
        if (b.id == "CS") c.color = CS_COLOR;
        else if (b.id == "IDLE") c.color = IDLE_COLOR;
        else c.color = BG[colors[b.id]];
        cells.push_back(c);
    }
    return cells;
}

// print the cells from `first` that fit in one line; returns the next cell to print
static size_t printGanttLine(const std::vector<Cell>& cells, size_t first, int maxWidth) {
    std::string bar = "|";
    std::string times = "";
    int used = 1;
    size_t i = first;
    while (i < cells.size()) {
        int w = cells[i].text.size() + 1;
        if (i > first && used + w > maxWidth) break;
        bar += paint(cells[i].color, cells[i].text) + "|";
        times += padRight(std::to_string(cells[i].start), cells[i].text.size() + 1);
        used += w;
        i++;
    }
    times += std::to_string(cells[i - 1].end);
    std::cout << "  " << bar << "\n  " << times << "\n";
    return i;
}

// Gantt chart, split over several lines if it is wider than the terminal
void printGantt(const Result& r, const std::vector<Process>& procs) {
    int maxWidth = terminalWidth() - 4;
    // 2 characters per time unit if it fits, else 1
    int unit = 1;
    if (r.totalTime * 2 + (int)r.gantt.size() + 1 <= maxWidth) unit = 2;

    std::vector<Cell> cells = makeCells(r, procs, unit);
    std::cout << bold("Gantt chart") << "\n";
    size_t next = 0;
    while (next < cells.size()) {
        next = printGanttLine(cells, next, maxWidth);
        if (next < cells.size()) std::cout << "\n";
    }
}

// table with CT, TAT, WT, RT of every process
void printMetricsTable(const Result& r, const std::vector<Process>& procs) {
    std::map<std::string, int> colors = colorMap(procs);
    std::vector<size_t> w = {4, 4, 4, 4, 4, 5, 4, 4};
    std::cout << border(w) << "\n" << headRow({"PID", "AT", "BT", "PR", "CT", "TAT", "WT", "RT"}, w) << "\n"
              << border(w) << "\n";
    for (size_t i = 0; i < r.rows.size(); i++) {
        const Row& row = r.rows[i];
        int values[7] = {row.arrival, row.burst, row.priority, row.completion,
                         row.turnaround, row.waiting, row.response};
        std::cout << "| " << paint(FG[colors[row.id]], padRight(row.id, w[0])) << " |";
        for (int c = 0; c < 7; c++) std::cout << " " << padLeft(std::to_string(values[c]), w[c + 1]) << " |";
        std::cout << "\n";
    }
    std::cout << border(w) << "\n";
    std::cout << "  AT=arrival BT=burst PR=priority CT=completion TAT=CT-AT WT=TAT-BT RT=first run-AT\n";
}

// averages, CPU utilisation and context switches
void printSummary(const Result& r) {
    std::cout << "  Average waiting time     : " << bold(fixed2(r.avgWaiting)) << "\n";
    std::cout << "  Average turnaround time  : " << bold(fixed2(r.avgTurnaround)) << "\n";
    std::cout << "  Average response time    : " << bold(fixed2(r.avgResponse)) << "\n";
    std::cout << "  CPU utilisation          : " << bold(fixed2(r.utilization) + " %") << "\n";
    std::cout << "  Throughput               : " << fixed2(r.throughput) << " processes / time unit\n";
    std::cout << "  Context switches         : " << bold(std::to_string(r.switches)) << "\n";
    std::cout << "  Total time               : " << r.totalTime << "\n";
}

// everything for one algorithm run
void printRun(const AlgorithmInfo& algo, const Options& o, const std::vector<Process>& procs,
              const Result& r) {
    std::string settings = "context switch time = " + std::to_string(o.csTime);
    if (algo.usesQuantum) settings = "quantum = " + std::to_string(o.quantum) + ", " + settings;
    if (algo.usesAging) settings = "aging = " + std::to_string(o.aging) + ", " + settings;

    std::cout << "\n" << paint("\033[1;36m", "=== " + algo.name + " ===") << "  (" << settings << ")\n\n";
    printGantt(r, procs);
    std::cout << "\n";
    printMetricsTable(r, procs);
    std::cout << "\n";
    printSummary(r);
}

// lowest average waiting time among the rows that worked
static double bestWaiting(const std::vector<CompareRow>& rows) {
    double best = 1e300;
    for (size_t i = 0; i < rows.size(); i++) {
        if (rows[i].ok && rows[i].avgWaiting < best) best = rows[i].avgWaiting;
    }
    return best;
}

// one row of the comparison table
static void printCompareRow(int number, const CompareRow& c, const std::vector<size_t>& w, double best) {
    std::cout << "| " << padLeft(std::to_string(number), w[0]) << " | " << padRight(c.name, w[1]) << " | "
              << padLeft(std::to_string(c.childPid), w[2]) << " |";
    if (!c.ok) {
        std::cout << " " << red("child failed") << "\n";
        return;
    }
    std::string wt = padLeft(fixed2(c.avgWaiting), w[3]);
    if (c.avgWaiting == best) wt = green(wt);  // best one in green
    std::cout << " " << wt << " | " << padLeft(fixed2(c.avgTurnaround), w[4]) << " | "
              << padLeft(fixed2(c.avgResponse), w[5]) << " | " << padLeft(fixed2(c.utilization), w[6]) << " | "
              << padLeft(std::to_string(c.switches), w[7]) << " | " << padLeft(std::to_string(c.totalTime), w[8])
              << " |\n";
}

// table comparing all algorithms
void printComparison(const std::vector<CompareRow>& rows, const Options& o) {
    double best = bestWaiting(rows);
    std::vector<size_t> w = {2, 25, 9, 6, 7, 6, 6, 3, 5};
    std::cout << "\n" << bold("Comparison of all algorithms") << "  (quantum = " << o.quantum
              << ", aging = " << o.aging << ", context switch time = " << o.csTime << ")\n";
    std::cout << border(w) << "\n"
              << headRow({"#", "Algorithm", "Child PID", "Avg WT", "Avg TAT", "Avg RT", "CPU %", "CS", "Total"}, w)
              << "\n" << border(w) << "\n";
    for (size_t i = 0; i < rows.size(); i++) printCompareRow(i + 1, rows[i], w, best);
    std::cout << border(w) << "\n";

    // names of the best algorithms
    std::cout << "  Lowest average waiting time: " << green(fixed2(best)) << " (";
    bool first = true;
    for (size_t i = 0; i < rows.size(); i++) {
        if (rows[i].ok && rows[i].avgWaiting == best) {
            std::cout << (first ? "" : ", ") << rows[i].name;
            first = false;
        }
    }
    std::cout << ")\n";
}
