#!/bin/bash
# loop.sh offset stride port
cd "$(dirname "$0")/app"; for n in $(seq 1 25); do node render.js $1 $2 $(( $3 + n*4 )) && exit 0; sleep 3; done
