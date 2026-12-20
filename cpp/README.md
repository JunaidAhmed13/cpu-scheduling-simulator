# CPU Scheduling Simulator (C++ terminal version)

CSC 320 Operating Systems - Sadiq, Malik Junaid Ahmed, Bilawal

Terminal version of our web CPU scheduling simulator. It has the same 11 algorithms,
the same tie rules and the same context switch time. It gives the same numbers as the web version.

## Build and test (Ubuntu)

    sudo apt install -y build-essential
    make            # builds ./scheduler and ./test_runner
    make test       # 25 checks, prints "25/25 passed"
    make clean

## Run

    ./scheduler                                                  # interactive menu
    ./scheduler --file samples/setA.txt --algo rr --quantum 2 --cs 1
    ./scheduler --file samples/setA.txt --algo srtf
    ./scheduler --file samples/setA.txt --compare                # all 11, one child process each
    ./scheduler --help

Options: `--quantum N` (RR, MLFQ), `--cs N` (context switch time), `--aging N`
(priority with aging), `--no-color`.

Algorithm keys: fcfs, sjf, srtf, ljf, lrtf, hrrn, rr, pnp, pp, page, mlfq.

## Sample file format

One process per line: `PID arrival burst priority`. A `#` starts a comment.
Lower priority number = higher priority.

## Linux system calls used

- `getpid()` / `getppid()`: shown in the header
- `fork()`, `pipe()`, `read()`, `write()`, `waitpid()`: `--compare` runs each algorithm in its own child process
- `ioctl(TIOCGWINSZ)`: terminal width for the Gantt chart
- sample files are read with `std::ifstream`

## Folders

    include/   scheduler.hpp, display.hpp
    src/       scheduler.cpp (algorithms), display.cpp (output), main.cpp (menu and flags)
    tests/     test_runner.cpp (same 25 checks as the web version)
    samples/   setA.txt ... setD.txt
