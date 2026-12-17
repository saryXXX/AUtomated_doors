# The turntable films: 72 frames each, one full turn and one working cycle. Safe to rerun: finished frames are skipped.
for n in sliding telescopic hermetic swing revolving industrial operators access-sensors; do node render.mjs spin:$n out/spin/$n 1400 1120 48 73 '{"to":72}' | grep -v "\[page\]"; done
