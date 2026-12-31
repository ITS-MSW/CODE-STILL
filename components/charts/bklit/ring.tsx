"use client";

import { type MotionValue, m, useTransform } from "motion/react";
import { memo, useCallback, useId } from "react";
import { ClearanceMask, cutFade, settleCss } from "@/components/charts/caesura-shapes";
import { duration, ease } from "@/lib/motion";
import { arcPath } from "./arc-path";
import {
  getRingHitRadii,
  ringCssVars,
  useRingHover,
  useRingStable,
} from "./ring-context";
import { useEnterComplete } from "./use-enter-complete";
import { useHydratedReducedMotion } from "./use-hydrated-reduced-motion";
import { useMountProgress } from "./use-mount-progress";
import { useValueMorph } from "./use-value-morph";

export type RingLineCap = "round" | "butt";

export interface RingProps {
  index: number;
  color?: string;
  /** Progress-arc fill (`url(#…)` for patterns). Default: the ring data's `fill`, then `color` */
  fill?: string;
  animate?: boolean;
  showGlow?: boolean;
  lineCap?: RingLineCap;
  /**
   * Caesura gap: while another ring is hovered, this one steps this many px
   * away from it (inner rings in, outer rings out), and the hovered ring
   * holds still instead of growing. Default: 0 (off)
   */
  hoverGap?: number;
  /** Opacity of the rings that are not hovered. Default: 0.35 */
  fadedOpacity?: number;
  /** Called when the ring is clicked. */
  onSelect?: (index: number) => void;
  /**
   * The Caesura cut: while hovered, the ring's track is cut away around its
   * value, so the reading stands apart from what is left. The ring holds
   * still (no growth, no glow) and a new colour settles in. Default: false
   */
  hoverCut?: boolean;
}

/** A ring's scale for the Caesura gap: hovered holds, neighbours step aside. */
function ringGapScale(
  index: number,
  hoveredIndex: number | null,
  gap: number,
  midRadius: number
): number {
  if (hoveredIndex === null || hoveredIndex === index || midRadius <= 0) {
    return 1;
  }
  const away = index > hoveredIndex ? gap : -gap;
  return Math.max(0, midRadius + away) / midRadius;
}

function ringHoverScale(isHovered: boolean, isPushedOut: boolean): number {
  if (isHovered) {
    return 1.03;
  }
  if (isPushedOut) {
    return 1.02;
  }
  return 1;
}

function RingProgressPath({
  progressComplete,
  progressPath,
  animatedProgressPath,
  color,
}: {
  progressComplete: boolean;
  progressPath: string;
  animatedProgressPath: MotionValue<string>;
  color: string;
}) {
  if (progressComplete) {
    if (!progressPath) {
      return null;
    }
    return <path d={progressPath} fill={color} />;
  }
  return <m.path d={animatedProgressPath} fill={color} />;
}

/**
 * After the reveal, a new value tweens the progress arc (and radii); the
 * path is static again once the tween settles.
 */
function useRingProgressMorph({
  progress,
  radii,
  startAngle,
  arcRange,
  lineCap,
  enabled,
}: {
  progress: number;
  radii: { innerRadius: number; outerRadius: number };
  startAngle: number;
  arcRange: number;
  lineCap: RingProps["lineCap"];
  enabled: boolean;
}) {
  const { values, morphing } = useValueMorph(
    [progress, radii.innerRadius, radii.outerRadius],
    { enabled }
  );
  const path = useTransform(values, ([value = 0, inner = 0, outer = 0]) => {
    const currentEndAngle = startAngle + arcRange * value;
    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }
    const corner = lineCap === "round" ? (outer - inner) / 2 : 0;
    return arcPath(inner, outer, startAngle, currentEndAngle, corner);
  });
  return { morphing, path };
}

function RingRestingProgress({
  morph,
  progressPath,
  fill,
  settle = false,
}: {
  morph: ReturnType<typeof useRingProgressMorph>;
  progressPath: string;
  fill: string;
  /** Let a new fill settle in rather than snap. */
  settle?: boolean;
}) {
  const style = settle ? { transition: settleCss("fill") } : undefined;
  if (morph.morphing) {
    return <m.path d={morph.path} fill={fill} style={style} />;
  }
  return progressPath ? <path d={progressPath} fill={fill} style={style} /> : null;
}

export const Ring = memo(function Ring({
  index,
  color: colorProp,
  fill: fillProp,
  animate = true,
  showGlow = true,
  lineCap = "round",
  hoverGap = 0,
  fadedOpacity = 0.35,
  onSelect,
  hoverCut = false,
}: RingProps) {
  const {
    data,
    getColor,
    getRingRadii,
    startAngle,
    endAngle,
    enterTransition,
    enterStaggerScale,
    animationKey,
    baseInnerRadius,
    strokeWidth,
    ringGap,
  } = useRingStable();
  const { hoveredIndex, setHoveredIndex } = useRingHover();
  const reducedMotion = useHydratedReducedMotion();
  const cutId = `ring-cut-${useId().replace(/:/g, "")}`;

  const expandDelay = index * 0.08 * enterStaggerScale;
  const expandProgress = useMountProgress(
    enterTransition,
    expandDelay,
    `${animationKey}-expand-${index}`
  );
  const expandComplete = useEnterComplete(expandProgress);

  const progressDelay = (0.6 + index * 0.1) * enterStaggerScale;
  const progressMount = useMountProgress(
    enterTransition,
    progressDelay,
    `${animationKey}-progress-${index}`
  );
  const progressComplete = useEnterComplete(progressMount);

  const ringData = data[index];
  const progress = ringData ? ringData.value / ringData.maxValue : 0;
  const arcRange = endAngle - startAngle;

  const animatedProgressPath = useTransform(progressMount, (v) => {
    if (!ringData) {
      return "";
    }
    const currentEndAngle = startAngle + arcRange * progress * v;
    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }
    const radii = getRingRadii(index);
    const corner =
      lineCap === "round" ? (radii.outerRadius - radii.innerRadius) / 2 : 0;
    return arcPath(
      radii.innerRadius,
      radii.outerRadius,
      startAngle,
      currentEndAngle,
      corner
    );
  });

  const enterScale = useTransform(expandProgress, [0, 1], [0, 1]);

  const morph = useRingProgressMorph({
    arcRange,
    enabled: animate && expandComplete && progressComplete,
    lineCap,
    progress,
    radii: getRingRadii(index),
    startAngle,
  });

  const handleMouseEnter = useCallback(
    () => setHoveredIndex(index),
    [index, setHoveredIndex]
  );
  const handleMouseLeave = useCallback(
    () => setHoveredIndex(null),
    [setHoveredIndex]
  );

  if (!ringData) {
    return null;
  }

  const { innerRadius, outerRadius } = getRingRadii(index);
  const color = colorProp || getColor(index);
  const progressFill = fillProp ?? ringData.fill ?? color;

  const isHovered = hoveredIndex === index;
  const isFaded = hoveredIndex !== null && hoveredIndex !== index;
  const isPushedOut = hoveredIndex !== null && hoveredIndex < index;

  const cornerRadius =
    lineCap === "round" ? (outerRadius - innerRadius) / 2 : 0;
  const bgPath = arcPath(
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    cornerRadius
  );
  const progressEndAngle = startAngle + arcRange * progress;
  const progressPath =
    progressEndAngle <= startAngle + 0.01
      ? ""
      : arcPath(
          innerRadius,
          outerRadius,
          startAngle,
          progressEndAngle,
          cornerRadius
        );

  const gapOn = hoverGap > 0;
  let hoverScale = hoverCut ? 1 : ringHoverScale(isHovered, isPushedOut);
  if (gapOn && !hoverCut) {
    hoverScale = reducedMotion
      ? 1
      : ringGapScale(
          index,
          hoveredIndex,
          hoverGap,
          (innerRadius + outerRadius) / 2
        );
  }
  const layerOpacity = isFaded ? fadedOpacity : 1;
  const scaleTransition = gapOn
    ? { duration: duration.fast, ease: ease.out }
    : { type: "spring" as const, stiffness: 400, damping: 25 };
  const enterDone =
    !animate || reducedMotion || (expandComplete && progressComplete);

  const groupStyle = {
    transformOrigin: "0px 0px",
    // Scale about the chart's center so a ring steps straight in or out.
    ...(gapOn ? { transformBox: "view-box" as const } : {}),
    filter:
      showGlow && isHovered && !hoverCut
        ? `drop-shadow(0 0 12px ${color})`
        : "none",
  };

  // Static hit band (does not scale with hover) so the pointer can't fall
  // off the edge of a growing ring and flicker between hover states.
  const hitRadii = getRingHitRadii(
    index,
    baseInnerRadius,
    strokeWidth,
    ringGap
  );
  const hitboxPath = arcPath(
    hitRadii.innerRadius,
    hitRadii.outerRadius,
    startAngle,
    endAngle,
    0
  );
  const hitbox = (
    // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox for visualization
    <path
      d={hitboxPath}
      fill="transparent"
      onClick={onSelect ? () => onSelect(index) : undefined}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ cursor: "pointer" }}
    />
  );

  if (enterDone) {
    return (
      <g>
        {hitbox}
        <m.g
          animate={{ scale: hoverScale, opacity: layerOpacity }}
          initial={false}
          pointerEvents="none"
          style={groupStyle}
          transition={{
            scale: scaleTransition,
            opacity: { duration: 0.15 },
          }}
        >
          {hoverCut && progressPath ? (
            <ClearanceMask
              box={{
                x: -outerRadius - 8,
                y: -outerRadius - 8,
                width: outerRadius * 2 + 16,
                height: outerRadius * 2 + 16,
              }}
              id={cutId}
            >
              <path d={progressPath} style={cutFade(isHovered)} />
            </ClearanceMask>
          ) : null}
          <path
            d={bgPath}
            fill={ringCssVars.ringBackground}
            mask={hoverCut && progressPath ? `url(#${cutId})` : undefined}
          />
          <RingRestingProgress
            fill={progressFill}
            morph={morph}
            progressPath={progressPath}
            settle={hoverCut}
          />
        </m.g>
      </g>
    );
  }

  if (!expandComplete) {
    return (
      <g>
        {hitbox}
        <m.g
          pointerEvents="none"
          style={{
            ...groupStyle,
            scale: enterScale,
            opacity: layerOpacity,
          }}
        >
          <path d={bgPath} fill={ringCssVars.ringBackground} />
        </m.g>
      </g>
    );
  }

  return (
    <g>
      {hitbox}
      <m.g
        animate={{ scale: hoverScale, opacity: layerOpacity }}
        initial={false}
        pointerEvents="none"
        style={groupStyle}
        transition={{
          scale: scaleTransition,
          opacity: { duration: 0.15 },
        }}
      >
        <path d={bgPath} fill={ringCssVars.ringBackground} />
        <RingProgressPath
          animatedProgressPath={animatedProgressPath}
          color={progressFill}
          progressComplete={progressComplete}
          progressPath={progressPath}
        />
      </m.g>
    </g>
  );
});

Ring.displayName = "Ring";

export default Ring;
