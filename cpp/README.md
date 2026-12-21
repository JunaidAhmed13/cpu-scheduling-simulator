# CPU Scheduling Simulator (C++ terminal version)

CSC 320 Operating Systems - Sadiq, Malik Junaid Ahmed, Bilawal

Terminal version of our web CPU scheduling simulator. It has the 7 CSC 320 algorithms,
the same tie rules and the same context switch time. It gives the same numbers as the web version.

## Build and test (Ubuntu)

    sudo apt install -y build-essential
    make            # builds ./scheduler and ./test_runner
    make test       # 20 checks, prints "20/20 passed"
    make clean

## Run

    ./scheduler                                                  # interactive menu
    ./scheduler --file samples/setA.txt --algo rr --quantum 2 --cs 1
    ./scheduler --file samples/setA.txt --algo srtf
    ./scheduler --file samples/setA.txt --compare                # all 7, one child process each
    ./scheduler --help

Options: `--quantum N` (RR, MLFQ), `--cs N` (context switch time), `--no-color`.

Algorithm keys: fcfs, sjf, srtf, rr, pnp, pp, mlfq.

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
    tests/     test_runner.cpp (20 hand-worked checks)
    samples/   setA.txt ... setD.txt
