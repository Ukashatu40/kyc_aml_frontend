import { EDD_RISK_THRESHOLD } from '@/lib/format/tiers';

const R = 80;
const HALF = Math.PI * R; // length of the semicircle arc

/** Point on the arc for a 0–100 score, measured from the left end. */
function pointAt(score: number, radius: number) {
  const angle = Math.PI - (score / 100) * Math.PI;
  return { x: 100 + radius * Math.cos(angle), y: 100 - radius * Math.sin(angle) };
}

/**
 * Score from 0 to 100 with the enhanced-due-diligence threshold marked. The meaning is carried by
 * the number and the sentence beneath it, not by the colour of the arc.
 */
export function RiskGauge({ score }: { score: number }) {
  const clamped = Math.min(100, Math.max(0, score));
  const over = clamped > EDD_RISK_THRESHOLD;
  const a = pointAt(EDD_RISK_THRESHOLD, R - 10);
  const b = pointAt(EDD_RISK_THRESHOLD, R + 10);
  const label = pointAt(EDD_RISK_THRESHOLD, R + 22);
  return (
    <figure className="w-56">
      <svg
        viewBox="0 -14 200 134"
        role="img"
        aria-label={`Risk score ${clamped} out of 100. The enhanced due diligence threshold is ${EDD_RISK_THRESHOLD}.`}
      >
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="var(--border)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={over ? 'var(--danger)' : 'var(--primary)'}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * HALF} ${HALF}`}
        />
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--ink)" strokeWidth="2" />
        <text x={label.x} y={label.y} textAnchor="middle" fontSize="11" fill="var(--ink-muted)">
          {EDD_RISK_THRESHOLD}
        </text>
        <text
          x="100"
          y="92"
          textAnchor="middle"
          fontSize="34"
          fontWeight="600"
          fill="var(--ink)"
          fontFamily="var(--font-jetbrains-mono)"
        >
          {clamped}
        </text>
      </svg>
      <figcaption className="text-center text-sm text-ink-muted">
        {over
          ? `Above the threshold of ${EDD_RISK_THRESHOLD}: enhanced due diligence applies`
          : `At or below the threshold of ${EDD_RISK_THRESHOLD}`}
      </figcaption>
    </figure>
  );
}
