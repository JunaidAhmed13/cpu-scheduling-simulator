# CPU Scheduling Simulator - Sadiq, Malik Junaid Ahmed, Bilawal (CSC 320)

CXX      := g++
CXXFLAGS := -std=c++17 -Wall -Wextra -O2 -Iinclude

APP_OBJS  := src/main.o src/scheduler.o src/display.o
TEST_OBJS := tests/test_runner.o src/scheduler.o

.PHONY: all test run clean

all: scheduler test_runner

scheduler: $(APP_OBJS)
	$(CXX) $(CXXFLAGS) -o $@ $^

test_runner: $(TEST_OBJS)
	$(CXX) $(CXXFLAGS) -o $@ $^

%.o: %.cpp include/scheduler.hpp include/display.hpp
	$(CXX) $(CXXFLAGS) -c $< -o $@

test: test_runner
	./test_runner

run: scheduler
	./scheduler

clean:
	rm -f src/*.o tests/*.o scheduler test_runner
