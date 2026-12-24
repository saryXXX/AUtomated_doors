import type { DrawingKind, DrawingView } from "../../types";
import { t } from "../../i18n";

/**
 * Technical line drawings of each product family. viewBox 480 x 360.
 * Ink strokes for the object, brass for dimensions and motion.
 * Drawn, not photographed: they stand in honestly until real product
 * photography exists, and they suit an engineering brand.
 */

/** A label on the drawing. Called while rendering, so it follows the page language. */
const say = (key: string) => t(`drawing.${key}`, undefined, "product");

const INK = "currentColor";
const BRASS = "var(--color-brass-deep)";

function Dim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <g stroke={BRASS} strokeWidth={1} fill="none">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <line x1={x1} y1={y - 6} x2={x1} y2={y + 6} />
      <line x1={x2} y1={y - 6} x2={x2} y2={y + 6} />
      <text x={(x1 + x2) / 2} y={y - 6} textAnchor="middle" fill={BRASS} stroke="none" fontSize={11} fontFamily="var(--font-sans)" letterSpacing="0.08em">
        {label}
      </text>
    </g>
  );
}

function Arrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const dir = Math.sign(x2 - x1);
  return (
    <g stroke={BRASS} strokeWidth={1.2} fill="none">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <polyline points={`${x2 - dir * 7},${y - 4} ${x2},${y} ${x2 - dir * 7},${y + 4}`} />
    </g>
  );
}

function Glass({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} strokeWidth={0.6} />
      <line x1={x + w * 0.25} y1={y + h * 0.18} x2={x + w * 0.55} y2={y + h * 0.04 + 6} strokeWidth={0.6} opacity={0.5} />
      <line x1={x + w * 0.2} y1={y + h * 0.3} x2={x + w * 0.7} y2={y + h * 0.08} strokeWidth={0.6} opacity={0.5} />
    </g>
  );
}

function Floor() {
  return <line x1={24} y1={318} x2={456} y2={318} strokeWidth={1.6} />;
}

const drawings: Record<DrawingKind, () => React.ReactNode> = {
  sliding: () => (
    <>
      <Floor />
      <rect x={60} y={42} width={360} height={30} />
      <rect x={233} y={72} width={14} height={6} />
      <rect x={60} y={72} width={6} height={246} />
      <rect x={414} y={72} width={6} height={246} />
      <Glass x={66} y={78} w={84} h={240} />
      <Glass x={330} y={78} w={84} h={240} />
      <Glass x={146} y={80} w={92} h={238} />
      <Glass x={242} y={80} w={92} h={238} />
      <Arrow x1={180} x2={150} y={200} />
      <Arrow x1={300} x2={330} y={200} />
      <Dim x1={150} x2={330} y={342} label={say("clearOpening")} />
    </>
  ),
  telescopic: () => (
    <>
      <Floor />
      <rect x={50} y={42} width={380} height={30} />
      <rect x={233} y={72} width={14} height={6} />
      <rect x={50} y={72} width={6} height={246} />
      <rect x={424} y={72} width={6} height={246} />
      <Glass x={56} y={80} w={92} h={238} />
      <Glass x={144} y={80} w={96} h={238} />
      <Glass x={240} y={80} w={96} h={238} />
      <Glass x={332} y={80} w={92} h={238} />
      <Arrow x1={130} x2={92} y={170} />
      <Arrow x1={215} x2={160} y={200} />
      <Arrow x1={265} x2={320} y={200} />
      <Arrow x1={350} x2={388} y={170} />
      <Dim x1={56} x2={424} y={342} label={say("wideClearOpening")} />
    </>
  ),
  hermetic: () => (
    <>
      <Floor />
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1={40 + i * 10} y1={60} x2={30 + i * 10} y2={70} strokeWidth={0.6} />
      ))}
      <rect x={30} y={40} width={420} height={30} />
      <rect x={110} y={70} width={10} height={248} />
      <rect x={360} y={70} width={10} height={248} />
      <rect x={124} y={82} width={232} height={232} rx={6} />
      <rect x={130} y={88} width={220} height={220} rx={4} strokeWidth={0.6} strokeDasharray="3 4" />
      <rect x={210} y={118} width={60} height={70} rx={4} />
      <line x1={344} y1={190} x2={344} y2={240} strokeWidth={2} />
      <Arrow x1={240} x2={300} y={268} />
      <g stroke={BRASS} strokeWidth={1.2} fill="none">
        <line x1={300} y1={268} x2={300} y2={294} />
        <polyline points="296,287 300,294 304,287" />
      </g>
      <Dim x1={124} x2={356} y={342} label={say("airtightSeal")} />
    </>
  ),
  swing: () => (
    <>
      <rect x={40} y={190} width={140} height={14} />
      <rect x={300} y={190} width={140} height={14} />
      {[60, 80, 100, 120, 140, 160, 320, 340, 360, 380, 400, 420].map((x) => (
        <line key={x} x1={x} y1={204} x2={x + 10} y2={190} strokeWidth={0.6} />
      ))}
      <line x1={180} y1={197} x2={221} y2={84} strokeWidth={5} strokeLinecap="round" />
      <path d="M 300 197 A 120 120 0 0 0 221 84" strokeDasharray="4 5" strokeWidth={0.9} />
      <circle cx={180} cy={197} r={4} />
      <rect x={150} y={150} width={60} height={16} />
      <line x1={196} y1={158} x2={208} y2={124} strokeWidth={1.4} />
      <Dim x1={180} x2={300} y={238} label={say("leafWidth")} />
      <text x={240} y={300} textAnchor="middle" fontSize={11} fill={BRASS} stroke="none" fontFamily="var(--font-sans)" letterSpacing="0.08em">{say("plan")}</text>
    </>
  ),
  revolving: () => (
    <>
      <path d="M 158 116 A 112 112 0 0 1 322 116" />
      <path d="M 158 264 A 112 112 0 0 0 322 264" />
      <path d="M 154 120 A 106 106 0 0 1 326 120" strokeWidth={0.6} />
      <path d="M 154 260 A 106 106 0 0 0 326 260" strokeWidth={0.6} />
      <circle cx={240} cy={190} r={8} />
      {[90, 210, 330].map((a) => {
        const r = (a * Math.PI) / 180;
        return <line key={a} x1={240} y1={190} x2={240 + 104 * Math.cos(r)} y2={190 + 104 * Math.sin(r)} strokeWidth={4} strokeLinecap="round" />;
      })}
      <line x1={60} y1={116} x2={158} y2={116} />
      <line x1={322} y1={116} x2={420} y2={116} />
      <line x1={60} y1={264} x2={158} y2={264} />
      <line x1={322} y1={264} x2={420} y2={264} />
      <path d="M 300 70 A 140 140 0 0 1 372 150" stroke={BRASS} strokeWidth={1.2} />
      <polyline points="364,146 372,150 374,141" stroke={BRASS} strokeWidth={1.2} />
      <Dim x1={128} x2={352} y={330} label={say("drumDiameter")} />
    </>
  ),
  industrial: () => (
    <>
      <Floor />
      <rect x={70} y={36} width={340} height={44} rx={22} />
      <circle cx={92} cy={58} r={10} />
      <rect x={70} y={80} width={22} height={238} />
      <rect x={388} y={80} width={22} height={238} />
      <rect x={92} y={80} width={296} height={128} />
      {[110, 140, 170, 200].map((y) => (
        <line key={y} x1={92} y1={y} x2={388} y2={y} strokeWidth={0.6} />
      ))}
      <rect x={110} y={150} width={260} height={22} strokeWidth={0.8} />
      <rect x={92} y={204} width={296} height={8} />
      {[230, 252, 274, 296].map((y) => (
        <g key={y}>
          <circle cx={81} cy={y} r={2.4} fill={BRASS} stroke="none" />
          <circle cx={399} cy={y} r={2.4} fill={BRASS} stroke="none" />
          <line x1={84} y1={y} x2={396} y2={y} stroke={BRASS} strokeWidth={0.6} strokeDasharray="2 6" />
        </g>
      ))}
      <g stroke={BRASS} strokeWidth={1.2} fill="none">
        <line x1={420} y1={200} x2={420} y2={120} />
        <polyline points="416,127 420,120 424,127" />
      </g>
    </>
  ),
  operator: () => (
    <>
      <rect x={30} y={110} width={420} height={64} rx={3} />
      <rect x={30} y={110} width={420} height={10} strokeWidth={0.6} />
      <rect x={48} y={128} width={54} height={32} rx={10} />
      <rect x={102} y={134} width={26} height={20} />
      <circle cx={140} cy={144} r={11} />
      <circle cx={416} cy={144} r={11} />
      <line x1={140} y1={133} x2={416} y2={133} />
      <line x1={140} y1={155} x2={416} y2={155} />
      <rect x={340} y={124} width={58} height={26} />
      <line x1={348} y1={132} x2={390} y2={132} strokeWidth={0.6} />
      <line x1={348} y1={140} x2={380} y2={140} strokeWidth={0.6} />
      {[180, 270].map((x) => (
        <g key={x}>
          <rect x={x} y={162} width={56} height={18} />
          <circle cx={x + 14} cy={162} r={6} />
          <circle cx={x + 42} cy={162} r={6} />
          <line x1={x + 28} y1={180} x2={x + 28} y2={232} strokeWidth={0.8} strokeDasharray="3 4" />
        </g>
      ))}
      <line x1={150} y1={232} x2={330} y2={232} strokeWidth={0.8} strokeDasharray="3 4" />
      <Arrow x1={236} x2={196} y={260} />
      <Arrow x1={294} x2={334} y={260} />
      <Dim x1={30} x2={450} y={92} label={say("operatorHousing")} />
    </>
  ),
  sensor: () => (
    <>
      <line x1={60} y1={70} x2={420} y2={70} strokeWidth={1.6} />
      <path d="M 196 70 L 284 70 L 274 108 L 206 108 Z" />
      <rect x={214} y={80} width={52} height={18} rx={9} />
      <circle cx={240} cy={89} r={4} fill={BRASS} stroke="none" />
      <path d="M 240 108 L 110 318 M 240 108 L 370 318" stroke={BRASS} strokeWidth={0.9} strokeDasharray="4 6" fill="none" />
      <path d="M 110 318 Q 240 346 370 318" stroke={BRASS} strokeWidth={0.9} strokeDasharray="4 6" fill="none" />
      {[150, 200, 250].map((r, i) => (
        <path key={r} d={`M ${240 - r * 0.42} ${108 + r * 0.72} Q 240 ${108 + r * 0.86} ${240 + r * 0.42} ${108 + r * 0.72}`} strokeWidth={0.6} opacity={0.35 + i * 0.2} />
      ))}
      <Floor />
    </>
  ),
  keyswitch: () => (
    <>
      <rect x={180} y={70} width={120} height={200} rx={6} />
      <rect x={190} y={80} width={100} height={180} rx={4} strokeWidth={0.6} />
      <circle cx={240} cy={160} r={30} />
      <rect x={236} y={140} width={8} height={40} rx={3} />
      <path d="M 200 120 A 50 50 0 0 1 280 120" stroke={BRASS} strokeWidth={1.2} />
      <text x={202} y={238} fontSize={11} fill={BRASS} stroke="none" fontFamily="var(--font-sans)">{say("lock")}</text>
      <text x={250} y={238} fontSize={11} fill={BRASS} stroke="none" fontFamily="var(--font-sans)">{say("open")}</text>
      <Dim x1={180} x2={300} y={300} label={say("flushOrSurface")} />
    </>
  ),
  selector: () => (
    <>
      <rect x={160} y={70} width={160} height={220} rx={6} />
      <circle cx={240} cy={170} r={44} />
      <circle cx={240} cy={170} r={34} strokeWidth={0.6} />
      <line x1={240} y1={170} x2={240} y2={140} strokeWidth={3} strokeLinecap="round" />
      {[-80, -40, 0, 40, 80].map((a) => {
        const r = ((a - 90) * Math.PI) / 180;
        return <line key={a} x1={240 + 52 * Math.cos(r)} y1={170 + 52 * Math.sin(r)} x2={240 + 62 * Math.cos(r)} y2={170 + 62 * Math.sin(r)} stroke={BRASS} strokeWidth={1.6} />;
      })}
      <rect x={196} y={244} width={88} height={22} rx={3} />
      {[208, 228, 248, 268].map((x) => (
        <circle key={x} cx={x} cy={255} r={3} />
      ))}
    </>
  ),
  beam: () => (
    <>
      <Floor />
      <rect x={80} y={90} width={20} height={228} />
      <rect x={380} y={90} width={20} height={228} />
      <rect x={100} y={180} width={18} height={26} />
      <rect x={362} y={180} width={18} height={26} />
      <line x1={118} y1={193} x2={362} y2={193} stroke={BRASS} strokeWidth={1.2} strokeDasharray="6 6" />
      <circle cx={118} cy={193} r={3} fill={BRASS} stroke="none" />
      <Dim x1={100} x2={380} y={342} label={say("beamAcrossOpening")} />
    </>
  ),
};

export function DoorDrawing({
  kind,
  view = "elevation",
  title,
  className = "",
}: {
  kind: DrawingKind;
  view?: DrawingView;
  title: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 480 360"
      role="img"
      aria-label={title}
      className={className}
      fill="none"
      stroke={INK}
      strokeWidth={1.25}
      strokeLinejoin="round"
      style={view === "detail" ? { transform: "scale(1.35)", transformOrigin: "50% 45%" } : undefined}
    >
      <title>{title}</title>
      {drawings[kind]()}
    </svg>
  );
}
