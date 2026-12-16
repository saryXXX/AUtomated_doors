# Final product stills, then the technology film (desktop and phone).
for n in bi-parting-sliding-door single-leaf-sliding-door telescopic-bi-parting-door hermetic-sliding-door swing-door-operator-set three-wing-revolving-door high-speed-roll-door sliding-door-operator swing-door-operator radar-motion-sensor presence-safety-sensor safety-light-beam key-switch program-selector; do
  node render.mjs $n out/prod 1600 1200 160 0 "{\"name\":\"$n\"}" 2>&1 | grep done
done
node render.mjs tech out/tech-d 1600 1000 64 121
node render.mjs tech out/tech-m 900 900 64 85
