"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useShared";
import CardBack from "./CardBack";
import CardFront from "./CardFront";
import type { Orientation } from "@/data/types";
import type { TarotCardData } from "@/data/types";
import type { ShuffleKeyframes } from "@/lib/shuffle-animation";

interface CardPosition {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity?: number;
  filter?: string;
}

interface MiniAppCardProps {
  card: TarotCardData;
  orientation: Orientation;
  onClick?: () => void;
  onSelect?: () => void;
  isSelected?: boolean;
  isRevealed?: boolean;
  isDimmed?: boolean;
  isClickable?: boolean;
  index?: number;
  size?: "sm" | "md" | "lg" | "fluid";
  position?: CardPosition;
  /**
   * Fixed transform keyframes for the shuffling beat. When present the card
   * animates on the compositor instead of being re-rendered on every tick.
   */
  shuffle?: ShuffleKeyframes;
  style?: React.CSSProperties;
  className?: string;
  /**
   * "flow" (default) keeps the card in normal document flow, so `position`
   * acts as an offset from wherever flex/grid placed it. Use "absolute" to
   * pin the card to its parent's top-left and treat `position.x/y` as true
   * container coordinates — required for the free-form spread, where cards
   * are positioned by an explicit arc rather than by layout.
   */
  layout?: "flow" | "absolute";
}

const sizeClasses = {
  sm: "w-28 h-40",
  md: "w-36 h-52",
  lg: "w-44 h-64",
  /**
   * Fill the parent instead of using a fixed size. Used where a row of cards
   * has to fit an unknown number of cards into a known width (the result
   * screen), so fixed pixel sizes cannot overlap.
   */
  fluid: "w-full h-full",
};

export default function MiniAppCard({
  card,
  orientation,
  onClick,
  onSelect,
  isSelected = false,
  isRevealed = false,
  isDimmed = false,
  isClickable = false,
  index = 0,
  size = "md",
  position,
  shuffle,
  style,
  className = "",
  layout = "flow",
}: MiniAppCardProps) {
  const reducedMotion = useReducedMotion();

  const pos = position || { x: 0, y: 0, rotate: 0, scale: 1 };
  // Reduced motion keeps the static deck position; no riffle keyframes.
  const shuffleAnim = shuffle && !reducedMotion ? shuffle : null;
  const handleClick = onSelect || onClick;

  const positionClass = layout === "absolute" ? "absolute top-0 left-0" : "relative";

  return (
    <motion.div
      className={`${sizeClasses[size]} ${positionClass} cursor-pointer select-none ${className}`}
      style={{
        ...style,
        opacity: isDimmed ? 0.15 : (pos.opacity ?? 1),
        filter: isDimmed ? "blur(3px) brightness(0.4)" : (pos.filter ?? "none"),
        zIndex: isSelected || isRevealed ? 100 : index,
        pointerEvents: isClickable ? "auto" : "none",
        touchAction: "manipulation",
        // Share a 3D context with the flip face below and keep the shuffle on
        // the compositor. Without this the rotateY flip is flattened by this
        // wrapper and the cards can clip against each other mid-riffle.
        transformStyle: "preserve-3d",
        willChange: shuffleAnim ? "transform" : undefined,
      }}
      onClick={isClickable ? handleClick : undefined}
      whileTap={isClickable ? { scale: 0.95 } : {}}
      animate={{
        x: shuffleAnim ? shuffleAnim.x : pos.x,
        y: shuffleAnim ? shuffleAnim.y : pos.y,
        rotate: shuffleAnim ? shuffleAnim.rotate : pos.rotate,
        scale: isSelected ? 1.15 : (shuffleAnim ? shuffleAnim.scale : pos.scale),
        opacity: isDimmed ? 0.15 : (pos.opacity ?? 1),
        filter: isDimmed ? "blur(3px) brightness(0.4)" : (pos.filter ?? "none"),
      }}
      transition={
        shuffleAnim
          ? {
              duration: shuffleAnim.duration / 1000,
              delay: shuffleAnim.delay / 1000,
              ease: "easeInOut",
            }
          : reducedMotion
            ? { duration: 0.3 }
            : { type: "spring", stiffness: 80, damping: 20 }
      }
      role="button"
      tabIndex={isClickable ? 0 : -1}
      // The deck fans out face-down, so a screen reader must not be told what
      // each card is — that would hand the answer over before the visitor
      // picks. The card's position in the fan is still announced so the
      // visitor can tell the choices apart.
      aria-label={
        isRevealed ? `${card.name}, ${orientation}` : `Face-down tarot card ${index + 1}`
      }
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && isClickable) {
          e.preventDefault();
          handleClick?.();
        }
      }}
    >
      <motion.div
        className="w-full h-full relative"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: isRevealed ? 180 : 0 }}
        transition={{ duration: reducedMotion ? 0.3 : 0.7, ease: "easeInOut" }}
      >
        {/* Card Back */}
        <div className="absolute inset-0 backface-hidden" style={{ transform: "rotateY(0deg)" }}>
          <CardBack />
        </div>

        {/* Card Front */}
        <div
          className="absolute inset-0 backface-hidden"
          style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}
          aria-hidden={!isRevealed}
        >
          <CardFront
            name={card.name}
            keywords={card.keywords}
            arcana={card.arcana}
            suit={card.suit}
            number={card.number}
            orientation={orientation}
            index={0}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
