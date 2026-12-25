// Working cycles for the home page product films: one family, one fixed camera, one real
// open-and-close, in seconds. Pure data, so the shell script can read the frame counts.
// Each step is [seconds] (hold) or [seconds, k, ease] (move to k; 0 shut, 1 open).
// For the revolving door k is a third of a turn, so the film starts and ends on the same picture.
export const FPS = 25;

/** Operator profile: a short acceleration, a fast travel, a long soft check-speed into the stop. */
const OPEN = [0.36, 0, 0.16, 1];
/** Closing runs slower and settles gently, as closing doors are set to for safety. */
const CLOSE = [0.42, 0, 0.24, 1];
/** High-speed roll doors leave fast and brake hard at the top. */
const FAST = [0.3, 0, 0.12, 1];
/** A revolving door gathers speed, turns steadily, and slows to rest. */
const TURN = [0.42, 0, 0.58, 1];
/** Even steps, for a selector clicking through its positions. */
const EVEN = [0, 0, 1, 1];

export const CYCLES = {
  sliding: { steps: [[0.6], [1.5, 1, OPEN], [1.6], [2.1, 0, CLOSE], [0.5]] },
  telescopic: { steps: [[0.6], [1.7, 1, OPEN], [1.6], [2.3, 0, CLOSE], [0.5]] },
  // Released from its seal, slid open, slid back and pressed home: the first and last bit of k is the press.
  hermetic: { steps: [[0.6], [2.4, 1, OPEN], [1.4], [2.8, 0, CLOSE], [0.6]] },
  swing: { steps: [[0.6], [2.0, 1, OPEN], [1.8], [3.2, 0, CLOSE], [0.5]] },
  revolving: { steps: [[0.3], [6.4, 1, TURN], [0.3]] },
  industrial: { steps: [[0.6], [1.2, 1, FAST], [1.4], [2.3, 0, CLOSE], [0.5]] },
  operators: { steps: [[0.6], [1.5, 1, OPEN], [1.4], [2.1, 0, CLOSE], [0.5]], model: "operator-door" },
  // The radar sees the visitor first, then the leaves part.
  // Single products whose action differs from their family's film.
  "single-leaf-sliding-door": { steps: [[0.6], [1.6, 1, OPEN], [1.6], [2.2, 0, CLOSE], [0.5]] },
  "swing-door-operator": { steps: [[0.6], [2.0, 1, OPEN], [1.8], [3.2, 0, CLOSE], [0.5]] },
  // The sensor lights while something stands in the leaf's path.
  "presence-safety-sensor": { steps: [[0.9], [0.2, 1, EVEN], [2.4], [0.2, 0, EVEN], [0.9]], focus: { x: 0.6, y: 0.66, span: 1.3, rise: 0.2 } },
  "safety-light-beam": { steps: [[0.7], [0.5, 1, FAST], [2.6], [0.4, 0, CLOSE], [0.7]] },
  "key-switch": { steps: [[0.7], [0.7, 1, OPEN], [1.8], [0.7, 0, CLOSE], [0.7]], focus: { y: 1.0, span: 1.1, rise: 0.12 } },
  "program-selector": { steps: [[0.7], [3.0, 1, EVEN], [1.0], [3.0, 0, EVEN], [0.7]], focus: { y: 1.0, span: 1.1, rise: 0.12 } },
  "access-sensors": { steps: [[0.9], [1.5, 1, OPEN], [1.6], [2.1, 0, CLOSE], [0.5]], model: "sensor-door", sense: [0.35, 4.0] },
};

export const seconds = (name) => CYCLES[name].steps.reduce((s, [d]) => s + d, 0);
export const frames = (name) => Math.round(seconds(name) * FPS);

/** Cubic bezier easing, as in CSS. */
function bezier([x1, y1, x2, y2]) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) { const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d; }
    t = Math.min(1, Math.max(0, t));
    return ((ay * t + by) * t + cy) * t;
  };
}

/** Where the door is, 0 shut to 1 open, at `s` seconds into its cycle. */
export function at(name, s) {
  let k = 0, t0 = 0;
  for (const [d, to, ease] of CYCLES[name].steps) {
    if (to === undefined) { if (s < t0 + d) return k; }
    else { if (s < t0 + d) return k + (to - k) * bezier(ease)((s - t0) / d); k = to; }
    t0 += d;
  }
  return k;
}
