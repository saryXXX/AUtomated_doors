# The street behind the navigation, 24 frames from one entrance to the next. Safe to rerun: finished frames are skipped.
node render.mjs street out/street-d 1920 720 56 121 | grep -v "\[page\]"
node render.mjs street out/street-m 800 640 48 121 | grep -v "\[page\]"
