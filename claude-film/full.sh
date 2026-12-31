#!/bin/bash
# full.sh DIR W H FPS SPP  : 4 single-thread workers, resumable
cd "$(dirname "$0")"; for i in 0 1 2 3; do OMP_NUM_THREADS=1 ../bv/bin/python render.py ../render/$1 $2 $3 $4 $5 -r 0 101.355 -w $i 4 -j 1 > ../out/$1.$i.log 2>&1 & done; wait; ls ../render/$1/*.png | wc -l; grep -h -E "Error|error" ../out/$1.*.log | sort | uniq -c | head
