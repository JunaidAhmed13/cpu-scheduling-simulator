// CPU Scheduling Simulator - Sadiq, Malik Junaid Ahmed, Bilawal (CSC 320)
// main.cpp - interactive menu and command line flags.
// System calls: getpid, getppid, fork, pipe, read, write, waitpid.

#include "display.hpp"
#include "scheduler.hpp"

#include <cerrno>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <set>
#include <sstream>
#include <string>
#include <sys/wait.h>
#include <unistd.h>
#include <vector>

const int MAX_VALUE = 1000;  // largest time the user may type

// one child process of the compare mode
struct Child {
    pid_t pid;
    int readFd;  // parent reads the child's result from this pipe end
};

// add spaces after s until it is `width` long
static std::string padRight(const std::string& s, size_t width) {
    if (s.size() >= width) return s + " ";
    return s + std::string(width - s.size(), ' ');
}

// remove spaces at the start and end
static std::string trim(const std::string& s) {
    size_t first = s.find_first_not_of(" \t\r\n");
    if (first == std::string::npos) return "";
    size_t last = s.find_last_not_of(" \t\r\n");
    return s.substr(first, last - first + 1);
}

// true if every character is a digit
static bool allDigits(const std::string& s) {
    if (s.empty()) return false;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] < '0' || s[i] > '9') return false;
    }
    return true;
}

// check that text is a whole number between low and high; message says what is wrong
static bool checkNumber(const std::string& raw, int low, int high, int& value, std::string& message) {
    std::string text = trim(raw);
    if (text.empty()) {
        message = "Please type a number.";
        return false;
    }
    bool negative = (text[0] == '-');
    std::string digits = text;
    if (text[0] == '-' || text[0] == '+') digits = text.substr(1);

    if (!allDigits(digits)) {
        message = "'" + text + "' is not a whole number. Letters and symbols are not allowed.";
        return false;
    }
    if (negative) {
        message = "Negative values are not allowed.";
        return false;
    }
    if (digits.size() > 6 || std::stoi(digits) > high) {
        message = "The value must be at most " + std::to_string(high) + ".";
        return false;
    }
    value = std::stoi(digits);
    if (value < low) {
        message = "The value must be at least " + std::to_string(low) + ".";
        return false;
    }
    return true;
}

// show a prompt and read one line; stop the program at end of input
static std::string readLine(const std::string& prompt) {
    std::cout << prompt << std::flush;
    std::string line;
    if (!std::getline(std::cin, line)) {
        std::cout << "\nEnd of input. Goodbye.\n";
        std::exit(0);
    }
    return line;
}

// keep asking until the user types a valid number
static int askNumber(const std::string& prompt, int low, int high) {
    while (true) {
        int value = 0;
        std::string message;
        if (checkNumber(readLine(prompt), low, high, value, message)) return value;
        std::cout << "  " << red("Invalid input:") << " " << message << " Try again.\n";
    }
}

// write the whole string to a pipe
static bool writeAll(int fd, const std::string& data) {
    size_t sent = 0;
    while (sent < data.size()) {
        ssize_t n = write(fd, data.c_str() + sent, data.size() - sent);
        if (n < 0 && errno == EINTR) continue;
        if (n < 0) return false;
        sent += n;
    }
    return true;
}

// read everything from a pipe until the child closes it
static std::string readAll(int fd) {
    std::string data = "";
    char buf[4096];
    while (true) {
        ssize_t n = read(fd, buf, sizeof(buf));
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) break;
        data.append(buf, n);
    }
    return data;
}

// child side: run one algorithm, send the numbers to the parent, exit
static void runChild(int index, const std::vector<Process>& procs, const Options& o, int writeFd) {
    Result r = runAlgorithm(index, procs, o);
    std::ostringstream out;
    out.precision(17);
    out << getppid() << " " << r.avgWaiting << " " << r.avgTurnaround << " " << r.avgResponse << " "
        << r.utilization << " " << r.switches << " " << r.totalTime << "\n";
    bool ok = writeAll(writeFd, out.str());
    close(writeFd);
    _exit(ok ? 0 : 1);
}

// parent side: start one child for algorithm `index`
static Child startChild(int index, const std::vector<Process>& procs, const Options& o) {
    int fds[2];
    if (pipe(fds) != 0) {
        std::perror("pipe");
        std::exit(1);
    }
    pid_t pid = fork();
    if (pid < 0) {
        std::perror("fork");
        std::exit(1);
    }
    if (pid == 0) {
        close(fds[0]);
        runChild(index, procs, o, fds[1]);
    }
    close(fds[1]);
    Child c;
    c.pid = pid;
    c.readFd = fds[0];
    return c;
}

// parent side: read a child's result, wait for it and print one log line
static CompareRow collectChild(const Child& c, const std::string& name) {
    std::string data = readAll(c.readFd);
    close(c.readFd);
    int status = 0;
    pid_t waited = waitpid(c.pid, &status, 0);

    CompareRow row;
    row.name = name;
    row.childPid = c.pid;
    long childParent = 0;
    std::istringstream in(data);
    in >> childParent >> row.avgWaiting >> row.avgTurnaround >> row.avgResponse >> row.utilization >>
        row.switches >> row.totalTime;
    bool exitedOk = (waited == c.pid && WIFEXITED(status) && WEXITSTATUS(status) == 0);
    row.ok = exitedOk && !in.fail();

    std::cout << "  fork() -> child PID " << yellow(std::to_string(c.pid)) << "  (its getppid() = " << childParent
              << ")  " << padRight(name, 27) << "waitpid(): "
              << (exitedOk ? green("exited, status 0") : red("failed")) << "\n";
    return row;
}

// run every algorithm in its own child process and print the comparison table
static void compareAll(const std::vector<Process>& procs, const Options& o) {
    std::cout << "\n" << bold("Running every algorithm in its own process") << "  (parent PID "
              << yellow(std::to_string(getpid())) << ")\n";
    // flush first so the children do not print the same text again
    std::cout.flush();
    std::fflush(stdout);

    std::vector<Child> children;
    for (size_t i = 0; i < algorithms().size(); i++) {
        children.push_back(startChild((int)i, procs, o));
    }
    std::vector<CompareRow> rows;
    for (size_t i = 0; i < children.size(); i++) {
        rows.push_back(collectChild(children[i], algorithms()[i].name));
    }
    printComparison(rows, o);
}

// first free id: P1, P2, ...
static std::string nextId(const std::vector<Process>& procs) {
    std::set<std::string> used;
    for (size_t i = 0; i < procs.size(); i++) used.insert(procs[i].id);
    int k = 1;
    while (used.count("P" + std::to_string(k)) > 0) k++;
    return "P" + std::to_string(k);
}

// menu 1: type processes from the keyboard
static void addFromKeyboard(std::vector<Process>& procs) {
    int count = askNumber("How many processes do you want to add (1-20)? ", 1, 20);
    for (int k = 0; k < count; k++) {
        Process p;
        p.id = nextId(procs);
        std::cout << bold("  Process " + p.id) << "\n";
        p.arrival = askNumber("    Arrival time : ", 0, MAX_VALUE);
        p.burst = askNumber("    Burst time   : ", 1, MAX_VALUE);
        p.priority = askNumber("    Priority     : ", 0, MAX_VALUE);
        procs.push_back(p);
    }
    std::cout << green("Added " + std::to_string(count) + " process(es).") << "\n";
    printProcesses(procs);
}

// menu 2: load a sample file
static void loadFile(std::vector<Process>& procs) {
    std::cout << "Sample files: samples/setA.txt  samples/setB.txt  samples/setC.txt  samples/setD.txt\n";
    std::string path = trim(readLine("File path: "));
    std::vector<Process> loaded;
    std::string error;
    if (!loadProcessFile(path, loaded, error)) {
        std::cout << red("Error: ") << error << "\n";
        return;
    }
    procs = loaded;
    std::cout << green("Loaded " + std::to_string(procs.size()) + " processes from " + path) << "\n";
    printProcesses(procs);
}

// menu 4: choose an algorithm from the list
static int chooseAlgorithm(int current) {
    for (size_t i = 0; i < algorithms().size(); i++) {
        std::cout << (i < 9 ? "   " : "  ") << i + 1 << ". " << algorithms()[i].name;
        if ((int)i == current) std::cout << "   <- current";
        std::cout << "\n";
    }
    int choice = askNumber("Algorithm number (1-11): ", 1, 11) - 1;
    std::cout << green("Selected: " + algorithms()[choice].name) << "\n";
    return choice;
}

// true if there is something to schedule
static bool haveProcesses(const std::vector<Process>& procs) {
    if (procs.empty()) {
        std::cout << red("No processes yet.") << " Add some (1) or load a sample file (2) first.\n";
        return false;
    }
    return true;
}

// wait so the user can read the output before the menu comes back
static void waitForEnter() {
    readLine("\nPress Enter to go back to the menu...");
}

// print the main menu with the current settings
static void printMenu(const std::vector<Process>& procs, const Options& o, int algo) {
    std::cout << "\n" << bold("MAIN MENU") << "   processes: " << procs.size()
              << " | algorithm: " << algorithms()[algo].name << " | quantum: " << o.quantum
              << " | aging: " << o.aging << " | context switch: " << o.csTime << "\n"
              << "   1. Add processes from keyboard\n"
              << "   2. Load a sample file\n"
              << "   3. Show processes\n"
              << "   4. Choose algorithm\n"
              << "   5. Set time quantum\n"
              << "   6. Set aging interval\n"
              << "   7. Set context switch time\n"
              << "   8. Run selected algorithm\n"
              << "   9. Compare all 11 algorithms (fork + waitpid)\n"
              << "  10. Clear all processes\n"
              << "   0. Quit\n";
}

// the interactive menu loop
static void interactive(std::vector<Process> procs, Options o) {
    int algo = 0;
    printHeader();
    while (true) {
        printMenu(procs, o, algo);
        int choice = askNumber("Choice: ", 0, 10);
        if (choice == 0) {
            std::cout << "Goodbye.\n";
            return;
        } else if (choice == 1) {
            addFromKeyboard(procs);
            waitForEnter();
        } else if (choice == 2) {
            loadFile(procs);
            waitForEnter();
        } else if (choice == 3) {
            printProcesses(procs);
            waitForEnter();
        } else if (choice == 4) {
            algo = chooseAlgorithm(algo);
        } else if (choice == 5) {
            o.quantum = askNumber("Time quantum (1-100): ", 1, 100);
        } else if (choice == 6) {
            o.aging = askNumber("Aging interval (1-100): ", 1, 100);
        } else if (choice == 7) {
            o.csTime = askNumber("Context switch time (0-10): ", 0, 10);
        } else if (choice == 8) {
            if (haveProcesses(procs)) printRun(algorithms()[algo], o, procs, runAlgorithm(algo, procs, o));
            waitForEnter();
        } else if (choice == 9) {
            if (haveProcesses(procs)) compareAll(procs, o);
            waitForEnter();
        } else if (choice == 10) {
            procs.clear();
            std::cout << "All processes removed.\n";
        }
    }
}

// print the --help text
static void usage() {
    std::cout << "Usage:\n"
              << "  ./scheduler                                   interactive menu\n"
              << "  ./scheduler --file FILE --algo KEY [options]  run one algorithm\n"
              << "  ./scheduler --file FILE --compare [options]   run all 11 (one child process each)\n"
              << "Options:\n"
              << "  --quantum N   time quantum for rr and mlfq (default 2)\n"
              << "  --cs N        context switch time (default 0)\n"
              << "  --aging N     aging interval for page (default 5)\n"
              << "  --no-color    plain output without colours\n"
              << "  --help        show this help\n"
              << "Algorithm keys:\n";
    for (size_t i = 0; i < algorithms().size(); i++) {
        std::cout << "  " << padRight(algorithms()[i].key, 6) << algorithms()[i].name << "\n";
    }
    std::cout << "File format: one process per line \"PID arrival burst priority\", '#' starts a comment.\n";
}

// value after a flag, e.g. the "2" in "--quantum 2"
static std::string flagValue(int& i, int argc, char** argv) {
    if (i + 1 >= argc) {
        std::cerr << "Error: " << argv[i] << " needs a value\n";
        std::exit(2);
    }
    i++;
    return argv[i];
}

// number after a flag, stop with an error if it is not valid
static int flagNumber(int& i, int argc, char** argv, int low, int high) {
    std::string flag = argv[i];
    std::string text = flagValue(i, argc, argv);
    int value = 0;
    std::string message;
    if (!checkNumber(text, low, high, value, message)) {
        std::cerr << "Error: " << flag << ": " << message << "\n";
        std::exit(2);
    }
    return value;
}

int main(int argc, char** argv) {
    std::vector<Process> procs;
    Options o;
    std::string file = "";
    int algo = -1;
    bool compare = false;

    // read the command line flags
    for (int i = 1; i < argc; i++) {
        std::string arg = argv[i];
        if (arg == "--file") {
            file = flagValue(i, argc, argv);
        } else if (arg == "--algo") {
            std::string key = flagValue(i, argc, argv);
            algo = findAlgorithm(key);
            if (algo < 0) {
                std::cerr << "Error: unknown algorithm '" << key << "'. Use --help to see the keys.\n";
                return 2;
            }
        } else if (arg == "--quantum") {
            o.quantum = flagNumber(i, argc, argv, 1, 100);
        } else if (arg == "--cs") {
            o.csTime = flagNumber(i, argc, argv, 0, 10);
        } else if (arg == "--aging") {
            o.aging = flagNumber(i, argc, argv, 1, 100);
        } else if (arg == "--compare") {
            compare = true;
        } else if (arg == "--no-color") {
            setColorEnabled(false);
        } else if (arg == "--help" || arg == "-h") {
            usage();
            return 0;
        } else {
            std::cerr << "Error: unknown option '" << arg << "'. Use --help.\n";
            return 2;
        }
    }

    if (file != "") {
        std::string error;
        if (!loadProcessFile(file, procs, error)) {
            std::cerr << "Error: " << error << "\n";
            return 1;
        }
    }

    // no --algo and no --compare: open the menu
    if (algo < 0 && !compare) {
        interactive(procs, o);
        return 0;
    }
    if (procs.empty()) {
        std::cerr << "Error: --algo and --compare need --file FILE\n";
        return 2;
    }

    printHeader();
    std::cout << "Input: " << file << "\n";
    printProcesses(procs);
    if (algo >= 0) printRun(algorithms()[algo], o, procs, runAlgorithm(algo, procs, o));
    if (compare) compareAll(procs, o);
    return 0;
}
