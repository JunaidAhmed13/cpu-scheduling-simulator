// CPU Scheduling Simulator - Sadiq, Malik Junaid Ahmed, Bilawal (CSC 320)
// scheduler.cpp - all the scheduling algorithms.
// Tie rule everywhere: earlier arrival first, then the one entered first (P1 before P2).

#include "scheduler.hpp"

#include <algorithm>
#include <climits>
#include <cmath>
#include <deque>
#include <fstream>
#include <set>
#include <sstream>

// working copy of a process while an algorithm runs
struct Work {
    std::string id;
    int arrival;
    int burst;
    int priority;
    int index;       // position in the input list
    int remaining;   // burst time still left
    int start;       // first time on the CPU, -1 = not yet
    int completion;
    int level;       // MLFQ queue number
};

// how a ready process is chosen (smallest value wins)
enum Rule {
    BY_ARRIVAL,
    BY_BURST,
    BY_REMAINING,
    BY_PRIORITY,
    BY_LONGEST_BURST,
    BY_LONGEST_REMAINING,
    BY_RESPONSE_RATIO,
    BY_AGED_PRIORITY
};

// copy the input so it is never changed
static std::vector<Work> copyProcesses(const std::vector<Process>& input) {
    std::vector<Work> list;
    for (size_t i = 0; i < input.size(); i++) {
        Work w;
        w.id = input[i].id;
        w.arrival = input[i].arrival;
        w.burst = input[i].burst;
        w.priority = input[i].priority;
        w.index = (int)i;
        w.remaining = input[i].burst;
        w.start = -1;
        w.completion = 0;
        w.level = 0;
        list.push_back(w);
    }
    return list;
}

// add a block to the Gantt chart, join it with the last one if it is the same process
static void addBlock(std::vector<Block>& gantt, const std::string& id, int start, int end) {
    if (!gantt.empty() && gantt.back().id == id && gantt.back().end == start) {
        gantt.back().end = end;
        return;
    }
    Block b;
    b.id = id;
    b.start = start;
    b.end = end;
    gantt.push_back(b);
}

// true if a should go before b when their values are equal
static bool comesFirst(const Work& a, const Work& b) {
    if (a.arrival != b.arrival) return a.arrival < b.arrival;
    return a.index < b.index;
}

// value of a process for the given rule (smaller is better)
static double valueOf(const Work& p, Rule rule, int time, int aging) {
    switch (rule) {
        case BY_ARRIVAL: return p.arrival;
        case BY_BURST: return p.burst;
        case BY_REMAINING: return p.remaining;
        case BY_PRIORITY: return p.priority;
        case BY_LONGEST_BURST: return -p.burst;
        case BY_LONGEST_REMAINING: return -p.remaining;
        case BY_RESPONSE_RATIO: {
            // ratio = (waited + burst) / burst, highest ratio wins
            double ratio = (double)(time - p.arrival + p.burst) / p.burst;
            return -ratio;
        }
        case BY_AGED_PRIORITY: {
            // priority number goes down by 1 for every `aging` units waited
            int waited = time - p.arrival - (p.burst - p.remaining);
            return p.priority - std::floor((double)waited / aging);
        }
    }
    return 0;
}

// pick the ready process with the smallest value
static Work* pickBest(const std::vector<Work*>& ready, Rule rule, int time, int aging) {
    Work* best = ready[0];
    for (size_t i = 1; i < ready.size(); i++) {
        double diff = valueOf(*ready[i], rule, time, aging) - valueOf(*best, rule, time, aging);
        if (diff < 0 || (diff == 0 && comesFirst(*ready[i], *best))) best = ready[i];
    }
    return best;
}

// processes that have arrived and are not finished
static std::vector<Work*> readyList(std::vector<Work>& procs, int time) {
    std::vector<Work*> ready;
    for (size_t i = 0; i < procs.size(); i++) {
        if (procs[i].arrival <= time && procs[i].remaining > 0) ready.push_back(&procs[i]);
    }
    return ready;
}

// earliest arrival among unfinished processes
static int nextArrival(const std::vector<Work>& procs) {
    int next = INT_MAX;
    for (size_t i = 0; i < procs.size(); i++) {
        if (procs[i].remaining > 0 && procs[i].arrival < next) next = procs[i].arrival;
    }
    return next;
}

// add a CS block if the CPU changes process; lastId "" means nothing ran before
static int contextSwitch(std::vector<Block>& gantt, const std::string& lastId,
                         const std::string& nextId, int time, int csTime) {
    if (lastId != "" && lastId != nextId && csTime > 0) {
        addBlock(gantt, "CS", time, time + csTime);
        return time + csTime;
    }
    return time;
}

// count how often the CPU went from one process straight to another
static int countSwitches(const std::vector<Block>& gantt) {
    int count = 0;
    std::string last = "";
    for (size_t i = 0; i < gantt.size(); i++) {
        const std::string& id = gantt[i].id;
        if (id == "IDLE") {
            last = "";  // nothing to switch from after idle
        } else if (id != "CS") {
            if (last != "" && last != id) count++;
            last = id;
        }
    }
    return count;
}

// fill in the table and the averages
static Result buildResult(const std::vector<Work>& procs, const std::vector<Block>& gantt) {
    Result r;
    r.gantt = gantt;
    double sumWT = 0, sumTAT = 0, sumRT = 0, busy = 0;
    for (size_t i = 0; i < procs.size(); i++) {
        const Work& p = procs[i];
        Row row;
        row.id = p.id;
        row.arrival = p.arrival;
        row.burst = p.burst;
        row.priority = p.priority;
        row.completion = p.completion;
        row.turnaround = p.completion - p.arrival;
        row.waiting = row.turnaround - p.burst;
        row.response = p.start - p.arrival;
        r.rows.push_back(row);
        sumWT += row.waiting;
        sumTAT += row.turnaround;
        sumRT += row.response;
        busy += p.burst;
    }
    double n = procs.size();
    r.avgWaiting = sumWT / n;
    r.avgTurnaround = sumTAT / n;
    r.avgResponse = sumRT / n;
    r.switches = countSwitches(gantt);
    r.totalTime = gantt.empty() ? 0 : gantt.back().end;
    r.utilization = busy / r.totalTime * 100;
    r.throughput = n / r.totalTime;
    return r;
}

// non-preemptive: the chosen process runs until it finishes
static Result nonPreemptive(const std::vector<Process>& input, int csTime, Rule rule) {
    std::vector<Work> procs = copyProcesses(input);
    std::vector<Block> gantt;
    int time = 0;
    size_t done = 0;
    std::string lastId = "";

    while (done < procs.size()) {
        std::vector<Work*> ready = readyList(procs, time);
        // nothing ready: CPU is idle until the next arrival
        if (ready.empty()) {
            int next = nextArrival(procs);
            addBlock(gantt, "IDLE", time, next);
            time = next;
            lastId = "";
            continue;
        }
        Work* p = pickBest(ready, rule, time, 1);
        time = contextSwitch(gantt, lastId, p->id, time, csTime);
        p->start = time;
        addBlock(gantt, p->id, time, time + p->burst);
        time += p->burst;
        p->remaining = 0;
        p->completion = time;
        done++;
        lastId = p->id;
    }
    return buildResult(procs, gantt);
}

// preemptive: choose again after every time unit
static Result preemptive(const std::vector<Process>& input, int csTime, Rule rule, int aging) {
    std::vector<Work> procs = copyProcesses(input);
    std::vector<Block> gantt;
    int time = 0;
    size_t done = 0;
    std::string lastId = "";

    while (done < procs.size()) {
        std::vector<Work*> ready = readyList(procs, time);
        // nothing ready: one idle time unit
        if (ready.empty()) {
            addBlock(gantt, "IDLE", time, time + 1);
            time++;
            lastId = "";
            continue;
        }
        Work* p = pickBest(ready, rule, time, aging);
        time = contextSwitch(gantt, lastId, p->id, time, csTime);
        if (p->start == -1) p->start = time;
        addBlock(gantt, p->id, time, time + 1);
        time++;
        p->remaining--;
        if (p->remaining == 0) {
            p->completion = time;
            done++;
        }
        lastId = p->id;
    }
    return buildResult(procs, gantt);
}

// sort rule for arrival order
static bool arrivalLess(const Work* a, const Work* b) {
    return comesFirst(*a, *b);
}

// pointers to the processes in arrival order
static std::vector<Work*> arrivalOrder(std::vector<Work>& procs) {
    std::vector<Work*> order;
    for (size_t i = 0; i < procs.size(); i++) order.push_back(&procs[i]);
    std::stable_sort(order.begin(), order.end(), arrivalLess);
    return order;
}

// move every process that has arrived by `time` to the back of the queue
static void addArrivals(std::vector<Work*>& order, size_t& next, int time, std::deque<Work*>& queue) {
    while (next < order.size() && order[next]->arrival <= time) {
        order[next]->level = 0;
        queue.push_back(order[next]);
        next++;
    }
}

Result fcfs(const std::vector<Process>& p, int csTime) { return nonPreemptive(p, csTime, BY_ARRIVAL); }
Result sjf(const std::vector<Process>& p, int csTime) { return nonPreemptive(p, csTime, BY_BURST); }
Result ljf(const std::vector<Process>& p, int csTime) { return nonPreemptive(p, csTime, BY_LONGEST_BURST); }
Result hrrn(const std::vector<Process>& p, int csTime) { return nonPreemptive(p, csTime, BY_RESPONSE_RATIO); }
Result priorityNP(const std::vector<Process>& p, int csTime) { return nonPreemptive(p, csTime, BY_PRIORITY); }
Result srtf(const std::vector<Process>& p, int csTime) { return preemptive(p, csTime, BY_REMAINING, 1); }
Result lrtf(const std::vector<Process>& p, int csTime) { return preemptive(p, csTime, BY_LONGEST_REMAINING, 1); }
Result priorityP(const std::vector<Process>& p, int csTime) { return preemptive(p, csTime, BY_PRIORITY, 1); }

Result priorityAging(const std::vector<Process>& p, int aging, int csTime) {
    return preemptive(p, csTime, BY_AGED_PRIORITY, aging);
}

// Round Robin: run at most `quantum` units, then go to the back of the queue
Result roundRobin(const std::vector<Process>& input, int quantum, int csTime) {
    std::vector<Work> procs = copyProcesses(input);
    std::vector<Work*> order = arrivalOrder(procs);
    std::deque<Work*> queue;
    std::vector<Block> gantt;
    int time = 0;
    size_t done = 0;
    size_t next = 0;
    std::string lastId = "";

    addArrivals(order, next, time, queue);
    while (done < procs.size()) {
        // queue empty: CPU idle until the next arrival
        if (queue.empty()) {
            addBlock(gantt, "IDLE", time, order[next]->arrival);
            time = order[next]->arrival;
            lastId = "";
            addArrivals(order, next, time, queue);
            continue;
        }
        Work* p = queue.front();
        queue.pop_front();
        time = contextSwitch(gantt, lastId, p->id, time, csTime);
        addArrivals(order, next, time, queue);  // arrived during the switch

        if (p->start == -1) p->start = time;
        int run = std::min(quantum, p->remaining);
        addBlock(gantt, p->id, time, time + run);
        time += run;
        p->remaining -= run;

        // new arrivals go in before the process that just ran
        addArrivals(order, next, time, queue);
        if (p->remaining > 0) {
            queue.push_back(p);
        } else {
            p->completion = time;
            done++;
        }
        lastId = p->id;
    }
    return buildResult(procs, gantt);
}

// true if any queue above `level` has a process waiting
static bool higherQueueWaiting(std::deque<Work*> queues[], int level) {
    for (int i = 0; i < level; i++) {
        if (!queues[i].empty()) return true;
    }
    return false;
}

// first queue that is not empty, -1 if all are empty
static int firstNonEmpty(std::deque<Work*> queues[]) {
    for (int i = 0; i < 3; i++) {
        if (!queues[i].empty()) return i;
    }
    return -1;
}

// MLFQ: Q0 = RR(q), Q1 = RR(2q), Q2 = FCFS
Result mlfq(const std::vector<Process>& input, int quantum, int csTime) {
    std::vector<Work> procs = copyProcesses(input);
    std::vector<Work*> order = arrivalOrder(procs);
    std::deque<Work*> queues[3];
    int slice[3] = {quantum, 2 * quantum, INT_MAX};
    std::vector<Block> gantt;
    int time = 0;
    size_t done = 0;
    size_t next = 0;
    std::string lastId = "";
    Work* current = nullptr;  // process on the CPU
    int used = 0;             // time used in its current slice

    addArrivals(order, next, time, queues[0]);
    while (done < procs.size()) {
        // a process in a higher queue takes the CPU; the old one goes back to its own queue
        if (current != nullptr && higherQueueWaiting(queues, current->level)) {
            queues[current->level].push_back(current);
            current = nullptr;
        }

        if (current == nullptr) {
            int level = firstNonEmpty(queues);
            // nothing ready: CPU idle until the next arrival
            if (level == -1) {
                addBlock(gantt, "IDLE", time, order[next]->arrival);
                time = order[next]->arrival;
                lastId = "";
                addArrivals(order, next, time, queues[0]);
                continue;
            }
            current = queues[level].front();
            queues[level].pop_front();
            used = 0;
            time = contextSwitch(gantt, lastId, current->id, time, csTime);
            addArrivals(order, next, time, queues[0]);
        }

        // run one time unit
        Work* p = current;
        if (p->start == -1) p->start = time;
        addBlock(gantt, p->id, time, time + 1);
        time++;
        p->remaining--;
        used++;
        lastId = p->id;
        addArrivals(order, next, time, queues[0]);

        if (p->remaining == 0) {
            p->completion = time;
            done++;
            current = nullptr;
        } else if (used == slice[p->level]) {
            // used the whole slice: move down one queue
            p->level++;
            queues[p->level].push_back(p);
            current = nullptr;
        }
    }
    return buildResult(procs, gantt);
}

// list of all algorithms: key, name, uses quantum, uses aging
const std::vector<AlgorithmInfo>& algorithms() {
    static const std::vector<AlgorithmInfo> list = {
        {"fcfs", "FCFS", false, false},
        {"sjf", "SJF (non-preemptive)", false, false},
        {"srtf", "SRTF (preemptive SJF)", false, false},
        {"ljf", "LJF (non-preemptive)", false, false},
        {"lrtf", "LRTF (preemptive LJF)", false, false},
        {"hrrn", "HRRN", false, false},
        {"rr", "Round Robin", true, false},
        {"pnp", "Priority (non-preemptive)", false, false},
        {"pp", "Priority (preemptive)", false, false},
        {"page", "Priority with aging", false, true},
        {"mlfq", "MLFQ (3 queues)", true, false},
    };
    return list;
}

// find an algorithm by its key, -1 if not found
int findAlgorithm(const std::string& key) {
    for (size_t i = 0; i < algorithms().size(); i++) {
        if (algorithms()[i].key == key) return (int)i;
    }
    return -1;
}

// run algorithm number `index` from the list above
Result runAlgorithm(int index, const std::vector<Process>& p, const Options& o) {
    switch (index) {
        case 0: return fcfs(p, o.csTime);
        case 1: return sjf(p, o.csTime);
        case 2: return srtf(p, o.csTime);
        case 3: return ljf(p, o.csTime);
        case 4: return lrtf(p, o.csTime);
        case 5: return hrrn(p, o.csTime);
        case 6: return roundRobin(p, o.quantum, o.csTime);
        case 7: return priorityNP(p, o.csTime);
        case 8: return priorityP(p, o.csTime);
        case 9: return priorityAging(p, o.aging, o.csTime);
        default: return mlfq(p, o.quantum, o.csTime);
    }
}

// Gantt chart as one line of text, e.g. "P1 0-5 | P2 5-8"
std::string ganttText(const Result& r) {
    std::string text = "";
    for (size_t i = 0; i < r.gantt.size(); i++) {
        if (i > 0) text += " | ";
        text += r.gantt[i].id + " " + std::to_string(r.gantt[i].start) + "-" + std::to_string(r.gantt[i].end);
    }
    return text;
}

// true if s is a whole number >= 0 (digits only)
static bool readNumber(const std::string& s, int& value) {
    if (s.empty() || s.size() > 6) return false;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] < '0' || s[i] > '9') return false;
    }
    value = std::stoi(s);
    return true;
}

// split a line into words
static std::vector<std::string> splitWords(const std::string& line) {
    std::vector<std::string> words;
    std::istringstream in(line);
    std::string w;
    while (in >> w) words.push_back(w);
    return words;
}

// load processes from a file: "PID arrival burst priority" per line, '#' = comment
bool loadProcessFile(const std::string& path, std::vector<Process>& out, std::string& error) {
    std::ifstream file(path);
    if (!file) {
        error = "cannot open file '" + path + "'";
        return false;
    }
    std::vector<Process> list;
    std::set<std::string> usedIds;
    std::string line;
    int lineNo = 0;
    while (std::getline(file, line)) {
        lineNo++;
        // remove the comment part
        size_t hash = line.find('#');
        if (hash != std::string::npos) line = line.substr(0, hash);
        std::vector<std::string> words = splitWords(line);
        if (words.empty()) continue;

        std::string where = path + " line " + std::to_string(lineNo) + ": ";
        if (words.size() != 4) {
            error = where + "expected 4 values: PID arrival burst priority";
            return false;
        }
        Process p;
        p.id = words[0];
        if (!readNumber(words[1], p.arrival) || !readNumber(words[2], p.burst) ||
            !readNumber(words[3], p.priority)) {
            error = where + "arrival, burst and priority must be whole numbers >= 0";
            return false;
        }
        if (p.burst < 1) {
            error = where + "burst time must be at least 1";
            return false;
        }
        if (p.id == "CS" || p.id == "IDLE" || usedIds.count(p.id) > 0) {
            error = where + "process id '" + p.id + "' is reserved or used twice";
            return false;
        }
        usedIds.insert(p.id);
        list.push_back(p);
    }
    if (list.empty()) {
        error = path + ": no processes found";
        return false;
    }
    out = list;
    return true;
}
