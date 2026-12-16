# Portrait crops for the industries index and the "why us" picture.
# The door pair for the industries section: node render.mjs leaves out/leaves 1152 1600 160 0 {"name":"pair"}, then python leaves.py
node render.mjs hermetic-sliding-door out/port 1280 1600 128 0 '{"name":"healthcare"}' | grep done
node render.mjs high-speed-roll-door out/port 1280 1600 128 0 '{"name":"industrial"}' | grep done
node render.mjs bi-parting-sliding-door out/port 1280 1600 128 0 '{"name":"retail"}' | grep done
node render.mjs entrance out/port 1280 1600 128 0.36 '{"name":"offices"}' | grep done
node render.mjs tech out/port 1200 1500 128 0.1667 '{"name":"carriage"}' | grep done
