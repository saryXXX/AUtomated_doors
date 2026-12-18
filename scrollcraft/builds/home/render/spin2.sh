# Turntables for the six catalogue products the family films do not show. Safe to rerun.
for n in single-leaf-sliding-door swing-door-operator presence-safety-sensor safety-light-beam key-switch program-selector; do node render.mjs spin:$n out/spin/$n 1400 1120 48 73 '{"to":72}' | grep -v "\[page\]"; done
