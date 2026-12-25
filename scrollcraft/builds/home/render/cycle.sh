# The home page product films: one real working cycle per family, fixed camera (see cycles.js).
# Safe to rerun: finished frames are skipped. Then: python encode-cycles.py
for n in sliding telescopic hermetic swing revolving industrial operators access-sensors single-leaf-sliding-door swing-door-operator presence-safety-sensor safety-light-beam key-switch program-selector; do
  f=$(node -e "import('./cycles.js').then(m=>console.log(m.frames('$n')))")
  node render.mjs spin:$n out/cycle/$n 720 720 40 $f '{"cycle":true}' | grep -v "\[page\]"
done
