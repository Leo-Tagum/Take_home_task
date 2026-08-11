import { useEffect, useState } from "react";
import { scoreTone } from "../utils/coverage";

const SIZE = 72;
const STROKE = 7;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Ring stroke per tone, using Polaris's own status border tokens. */
const TONE_STROKE = {
  success: "var(--p-color-border-success, #16a679)",
  warning: "var(--p-color-border-caution, #d89b0d)",
  critical: "var(--p-color-border-critical, #c5280c)",
};

/**
 * The Coverage Score, drawn as a filled ring instead of a bare number — the
 * dashboard's signature visual for the app's one logic-based feature
 * (design §3). Fills in on mount rather than snapping to value, so a
 * six-card grid reveals as a small wave rather than static text.
 */
export function CoverageRing({ score }) {
  const tone = scoreTone(score);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setFilled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const offset = CIRCUMFERENCE * (1 - (filled ? score : 0) / 100);

  return (
    <div className="cs-ring" style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--p-color-bg-strong, #dde0e4)"
          strokeWidth={STROKE}
        />
        <circle
          className="cs-ring__indicator"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={TONE_STROKE[tone]}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </svg>
      <div className="cs-ring__value" aria-hidden="true">
        <span className="cs-ring__number">{score}</span>
      </div>
    </div>
  );
}
