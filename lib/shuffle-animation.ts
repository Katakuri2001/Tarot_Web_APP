/**
 * Deterministic riffle keyframes for the card shuffle.
 *
 * The old shuffle recomputed a fresh Math.random() offset on a 110ms interval.
 * That produced two visible defects:
 *
 *  - every tick the framer-motion springs were handed a new random target, so
 *    the deck twitched instead of shuffling;
 *  - the phase counter wrapped 1 -> 0, which snapped a card ~88px from the
 *    bottom of its travel straight back to the top.
 *
 * Here each card gets one fixed, repeating set of transform keyframes. Values
 * start and end at the deck centre, so the hand-off to the fanned-out spread
 * is continuous. Motion lives in transform properties only, so it stays on the
 * compositor and never triggers a React render per frame.
 */

export interface ShuffleKeyframes {
  /** Absolute container coordinates, in px. */
  x: number[];
  y: number[];
  /** 2D rotation, in degrees. */
  rotate: number[];
  scale: number[];
  /** Keyframe playback time, in ms (already stagger-adjusted). */
  duration: number;
  /** Per-card start offset, in ms. */
  delay: number;
}

export interface ShuffleKeyframeConfig {
  centerX: number;
  centerY: number;
  /** Total vertical travel, in px. */
  travel: number;
  /** Horizontal weave amplitude, in px. */
  xJitter: number;
  /** Rotation amplitude, in degrees. */
  rotateJitter: number;
  /** Whole shuffle beat, in ms. */
  duration: number;
  /** Gap between adjacent cards starting their riffle, in ms. */
  stagger: number;
  cardCount: number;
  index: number;
}

/**
 * Nine samples: centre -> crest -> centre -> trough -> centre, twice. The last
 * sample returns to centre so switching from "shuffling" to "selecting" never
 * jumps. Odd cards riffle in the opposite direction from even ones, which
 * reads as a weave rather than five identical cards bouncing in lockstep.
 */
const Y_PATTERN = [0, -1, 0, 0.6, 0, -0.8, 0, 0.35, 0];
const X_PATTERN = [0, 1, -0.5, 0.7, -1, 0.5, 0, -0.35, 0];
const ROTATE_PATTERN = [0, -1, 0.5, -0.7, 1, -0.5, 0, 0.3, 0];
const SCALE_DIP_PATTERN = [0, 0.02, 0, 0.03, 0.01, 0.02, 0, 0.01, 0];

export function buildShuffleKeyframes(config: ShuffleKeyframeConfig): ShuffleKeyframes {
  const {
    centerX,
    centerY,
    travel,
    xJitter,
    rotateJitter,
    duration,
    stagger,
    cardCount,
    index,
  } = config;

  const safeCount = Math.max(1, cardCount);
  const safeIndex = Math.min(Math.max(0, index), safeCount - 1);
  // Odd cards mirror even cards; the small per-card factor breaks lockstep
  // without needing randomness, so a repeated draw looks the same.
  const direction = safeIndex % 2 === 0 ? 1 : -1;
  const amplitude = 0.9 + (safeIndex % 3) * 0.05;
  const maxStagger = (safeCount - 1) * stagger;
  const playback = Math.max(1, duration - maxStagger);

  return {
    x: X_PATTERN.map((v) => centerX + v * xJitter * direction * amplitude),
    y: Y_PATTERN.map((v) => centerY + v * (travel / 2) * direction * amplitude),
    // `|| 0` normalises -0 (0 * -1) so a card at rest is exactly 0, not -0.
    rotate: ROTATE_PATTERN.map((v) => v * rotateJitter * direction * amplitude || 0),
    scale: SCALE_DIP_PATTERN.map((v) => 1 - v * amplitude),
    duration: playback,
    delay: safeIndex * stagger,
  };
}
