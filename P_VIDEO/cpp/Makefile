# Makefile for OpenMP C++ Video Processing Engine
CXX = g++
CXXFLAGS = -O3 -std=c++17 -fopenmp -Wall -Wextra
TARGET = openmp_renderer
SRC = openmp_renderer.cpp

all: $(TARGET)

$(TARGET): $(SRC)
	$(CXX) $(CXXFLAGS) -o $(TARGET) $(SRC)

clean:
	rm -f $(TARGET) *.o

.PHONY: all clean
