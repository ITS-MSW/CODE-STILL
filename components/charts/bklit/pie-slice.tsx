"use client";

import { m, useReducedMotion, useSpring, useTransform } from "motion/react";
import { memo, useEffect, useId } from "react";
import { ClearanceMask, cutFade, settleCss } from "@/components/charts/caesura-shapes";
import { arcPath } from "./arc-path";
import { usePieHover, usePieStable } from "./pie-context";
import { useEnterComplete } from "./use-enter-complete";
import { useMountProgress } from "./use-mount-progress";
import { useValueMorph } from "./use-value-morph";

// Calculate the translation offset for a slice to "pop out" along its radial axis
function getSliceOffset(
  startAngle: number,
  endAngle: number,
  distance: number
): { x: number; y: number } {
  // Calculate the midpoint angle of the slice
  const midAngle = (startAngle + endAngle) / 2;
  // In d3-shape, 0 radians is at 12 o'clock, angles increase clockwise
  // So the outward direction is: x = sin(angle), y = -cos(angle)
  return {
    x: Math.sin(midAngle) * distance,
    y: -Math.cos(midAngle) * distance,
  };
}

// Every `m.path` below uses `initial={false}`: Motion can't read `opacity`
// or `d` back from an SVG path, so without it the first frame animates from
// `undefined` (console warning + an invalid `d="undefined"` attribute).

/** Hover effect types */
export type PieSliceHoverEffect = "translate" | "grow" | "none";

export interface PieSliceProps {
  /** Index of the slice in the data array */
  index: number;
  /** Optional color override - falls back to data color or palette */
  color?: string;
  /** Optional fill override for patterns/gradients (e.g., "url(#patternId)") */
  fill?: string;
  /** Animate the slice on mount. Default: true */
  animate?: boolean;
  /** Show glow effect on hover. Default: false */
  showGlow?: boolean;
  /**
   * Hover effect type. Default: "translate"
   * - "translate": Slice moves outward along its radial axis
   * - "grow": Slice extends its outer radius (gets longer)
   * - "none": No hover animation
   */
  hoverEffect?: PieSliceHoverEffect;
  /** Distance in pixels for hover effect (translate distance or grow amount). Defaults to PieChart's hoverOffset */
  hoverOffset?: number;
  /** Additional CSS class */
  className?: string;
  /**
   * Caesura gap: while another slice is hovered, this one pulls this many px
   * toward the center, so the hovered slice stands apart without moving or
   * lighting up. Turns the hovered slice's own pop-out off. Default: 0 (off)
   */
  hoverGap?: number;
  /** Opacity of the slices that are not hovered. Default: 0.4 */
  fadedOpacity?: number;
  /** Called when the slice is clicked. */
  onSelect?: (index: number) => void;
  /**
   * The Caesura cut: the hovered slice holds still and the gaps either side
   * of it open, cut out of its neighbours, so it stands apart in a pause.
   * No pop-out, no glow; a new fill settles in instead of snapping.
   * Default: false
   */
  hoverCut?: boolean;
}

interface AnimatedSliceTranslateProps {
  fadedOpacity: number;
  index: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  cornerRadius: number;
  padAngle: number;
  fill: string;
  color: string;
  isHovered: boolean;
  isFaded: boolean;
  animationKey: number;
  showGlow: boolean;
  hoverOffset: number;
  /** Let a new fill settle in rather than snap. */
  settleFill?: boolean;
}

function AnimatedSliceTranslate({
  index,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  cornerRadius,
  padAngle,
  fill,
  color,
  isHovered,
  isFaded,
  animationKey,
  showGlow,
  hoverOffset,
  fadedOpacity,
  settleFill = false,
}: AnimatedSliceTranslateProps) {
  const {
    enterTransition,
    enterStaggerScale,
    animationKey: pieAnimationKey,
  } = usePieStable();
  const animationDelay = (0.1 + index * 0.08) * enterStaggerScale;
  const mountProgress = useMountProgress(
    enterTransition,
    animationDelay,
    pieAnimationKey
  );
  const enterComplete = useEnterComplete(mountProgress);

  const animatedPath = useTransform(mountProgress, (mount) => {
    const currentEndAngle = startAngle + (endAngle - startAngle) * mount;
    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }
    return arcPath(
      innerRadius,
      outerRadius,
      startAngle,
      currentEndAngle,
      cornerRadius,
      padAngle
    );
  });

  // After the reveal, new data tweens the slice's angles and radii (static
  // `d` again once it settles).
  const morph = useValueMorph(
    [startAngle, endAngle, innerRadius, outerRadius],
    {
      enabled: enterComplete,
    }
  );
  const morphPath = useTransform(morph.values, ([start, end, inner, outer]) =>
    arcPath(
      inner ?? innerRadius,
      outer ?? outerRadius,
      start ?? startAngle,
      end ?? endAngle,
      cornerRadius,
      padAngle
    )
  );

  const offset = getSliceOffset(startAngle, endAngle, hoverOffset);
  const glowColor = color;
  const hitboxPath = arcPath(
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    cornerRadius,
    padAngle
  );

  if (enterComplete) {
    const shouldTranslate = isHovered;
    return (
      <m.path
        animate={{
          opacity: isFaded ? fadedOpacity : 1,
          x: shouldTranslate ? offset.x : 0,
          y: shouldTranslate ? offset.y : 0,
        }}
        d={morph.morphing ? morphPath : hitboxPath}
        fill={fill}
        initial={false}
        // Remount between a Motion-value `d` and a static one; swapping on a
        // live element writes the value object into the attribute.
        key={morph.morphing ? "morph" : "rest"}
        pointerEvents="none"
        style={{
          filter:
            showGlow && isHovered
              ? `drop-shadow(0 0 12px ${glowColor})`
              : "none",
          ...(settleFill ? { transition: settleCss("fill") } : {}),
        }}
        transition={{
          opacity: { duration: 0.15 },
          x: { type: "spring", stiffness: 400, damping: 25 },
          y: { type: "spring", stiffness: 400, damping: 25 },
        }}
      />
    );
  }

  return (
    <m.path
      animate={{
        opacity: isFaded ? fadedOpacity : 1,
        x: isHovered ? offset.x : 0,
        y: isHovered ? offset.y : 0,
      }}
      d={animatedPath}
      fill={fill}
      initial={false}
      key={`slice-${animationKey}-${index}`}
      pointerEvents="none"
      style={{
        filter:
          showGlow && isHovered ? `drop-shadow(0 0 12px ${glowColor})` : "none",
        ...(settleFill ? { transition: settleCss("fill") } : {}),
      }}
      transition={{
        opacity: { duration: 0.15 },
        x: { type: "spring", stiffness: 400, damping: 25 },
        y: { type: "spring", stiffness: 400, damping: 25 },
      }}
    />
  );
}

interface AnimatedSliceGrowProps {
  fadedOpacity: number;
  index: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  cornerRadius: number;
  padAngle: number;
  fill: string;
  color: string;
  isHovered: boolean;
  isFaded: boolean;
  animationKey: number;
  showGlow: boolean;
  hoverOffset: number;
}

function AnimatedSliceGrow({
  index,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  cornerRadius,
  padAngle,
  fill,
  color,
  isHovered,
  isFaded,
  animationKey,
  showGlow,
  hoverOffset,
  fadedOpacity,
}: AnimatedSliceGrowProps) {
  const {
    enterTransition,
    enterStaggerScale,
    animationKey: pieAnimationKey,
  } = usePieStable();
  const animationDelay = (0.1 + index * 0.08) * enterStaggerScale;
  const mountProgress = useMountProgress(
    enterTransition,
    animationDelay,
    pieAnimationKey
  );
  const enterComplete = useEnterComplete(mountProgress);

  const growSpring = useSpring(outerRadius, {
    stiffness: 400,
    damping: 25,
  });

  useEffect(() => {
    growSpring.set(isHovered ? outerRadius + hoverOffset : outerRadius);
  }, [isHovered, hoverOffset, outerRadius, growSpring]);

  const animatedPath = useTransform(
    [mountProgress, growSpring],
    ([mount, currentOuterRadius]) => {
      const currentEndAngle =
        startAngle + (endAngle - startAngle) * (mount as number);
      if (currentEndAngle <= startAngle + 0.01) {
        return "";
      }
      return arcPath(
        innerRadius,
        currentOuterRadius as number,
        startAngle,
        currentEndAngle,
        cornerRadius,
        padAngle
      );
    }
  );

  const glowColor = color;
  const grownOuterRadius = isHovered ? outerRadius + hoverOffset : outerRadius;
  const grownPath = arcPath(
    innerRadius,
    grownOuterRadius,
    startAngle,
    endAngle,
    cornerRadius,
    padAngle
  );

  if (enterComplete) {
    return (
      <m.path
        animate={{
          opacity: isFaded ? fadedOpacity : 1,
          d: grownPath,
        }}
        d={grownPath}
        fill={fill}
        initial={false}
        pointerEvents="none"
        style={{
          filter:
            showGlow && isHovered
              ? `drop-shadow(0 0 12px ${glowColor})`
              : "none",
        }}
        transition={{
          opacity: { duration: 0.15 },
          d: { type: "spring", stiffness: 400, damping: 25 },
        }}
      />
    );
  }

  return (
    <m.path
      animate={{
        opacity: isFaded ? fadedOpacity : 1,
      }}
      d={animatedPath}
      fill={fill}
      initial={false}
      key={`slice-${animationKey}-${index}`}
      pointerEvents="none"
      style={{
        filter:
          showGlow && isHovered ? `drop-shadow(0 0 12px ${glowColor})` : "none",
      }}
      transition={{
        opacity: { duration: 0.15 },
      }}
    />
  );
}

export const PieSlice = memo(function PieSlice({
  index,
  color: colorProp,
  fill: fillProp,
  animate = true,
  showGlow = false,
  hoverEffect = "translate",
  hoverOffset: hoverOffsetProp,
  hoverGap = 0,
  fadedOpacity = 0.4,
  onSelect,
  hoverCut = false,
}: PieSliceProps) {
  const {
    arcs,
    innerRadius,
    outerRadius,
    cornerRadius,
    hoverOffset: contextHoverOffset,
    animationKey,
    geometryScrubbing,
    scrubSlicePaths,
    getColor,
    getFill,
  } = usePieStable();
  const { hoveredIndex, setHoveredIndex } = usePieHover();
  const reducedMotion = useReducedMotion();
  const cutId = `pie-cut-${useId().replace(/:/g, "")}`;

  // Use prop if provided, otherwise use context value. With a Caesura gap or
  // cut the hovered slice holds still and the others give way instead.
  const hoverOffset =
    hoverGap > 0 || hoverCut ? 0 : (hoverOffsetProp ?? contextHoverOffset);

  const arcData = arcs[index];
  if (!arcData) {
    return null;
  }

  const color = colorProp || getColor(index);
  const fill = fillProp || getFill(index);

  if (geometryScrubbing) {
    const scrubPath = scrubSlicePaths?.[index];
    if (!scrubPath) {
      return null;
    }
    return <path d={scrubPath} fill={fill} pointerEvents="none" />;
  }

  const isHovered = hoveredIndex === index;
  const isFaded = hoveredIndex !== null && hoveredIndex !== index;

  // Calculate values for non-animated/static paths
  const offset = getSliceOffset(
    arcData.startAngle,
    arcData.endAngle,
    hoverOffset
  );

  // Generate the static hitbox path (always uses base outer radius)
  const hitboxPath = arcPath(
    innerRadius,
    outerRadius,
    arcData.startAngle,
    arcData.endAngle,
    cornerRadius,
    arcData.padAngle
  );

  // Generate the visible path for grow effect
  const grownOuterRadius = isHovered ? outerRadius + hoverOffset : outerRadius;
  const grownPath = arcPath(
    innerRadius,
    grownOuterRadius,
    arcData.startAngle,
    arcData.endAngle,
    cornerRadius,
    arcData.padAngle
  );

  // Render animated slice based on effect type
  const renderAnimatedSlice = () => {
    if (hoverEffect === "grow") {
      return (
        <AnimatedSliceGrow
          animationKey={animationKey}
          color={color}
          cornerRadius={cornerRadius}
          endAngle={arcData.endAngle}
          fill={fill}
          hoverOffset={hoverOffset}
          index={index}
          innerRadius={innerRadius}
          isFaded={isFaded}
          isHovered={isHovered}
          outerRadius={outerRadius}
          padAngle={arcData.padAngle}
          showGlow={showGlow}
          startAngle={arcData.startAngle}
          fadedOpacity={fadedOpacity}
        />
      );
    }

    // Default: translate effect (also covers "none" with hoverOffset=0)
    return (
      <AnimatedSliceTranslate
        animationKey={animationKey}
        color={color}
        cornerRadius={cornerRadius}
        endAngle={arcData.endAngle}
        fill={fill}
        hoverOffset={hoverEffect === "none" ? 0 : hoverOffset}
        index={index}
        innerRadius={innerRadius}
        isFaded={isFaded}
        isHovered={isHovered}
        outerRadius={outerRadius}
        padAngle={arcData.padAngle}
        settleFill={hoverCut}
        showGlow={showGlow && !hoverCut}
        startAngle={arcData.startAngle}
        fadedOpacity={fadedOpacity}
      />
    );
  };

  // Render static (non-animated) slice
  const renderStaticSlice = () => {
    if (hoverEffect === "grow") {
      return (
        <m.path
          animate={{
            opacity: isFaded ? fadedOpacity : 1,
            d: grownPath,
          }}
          d={hitboxPath}
          fill={fill}
          initial={false}
          pointerEvents="none"
          style={{
            filter:
              showGlow && isHovered ? `drop-shadow(0 0 12px ${color})` : "none",
          }}
          transition={{
            opacity: { duration: 0.15 },
            d: { type: "spring", stiffness: 400, damping: 25 },
          }}
        />
      );
    }

    // Default: translate effect
    const shouldTranslate = hoverEffect !== "none" && isHovered;
    const translateX = shouldTranslate ? offset.x : 0;
    const translateY = shouldTranslate ? offset.y : 0;

    return (
      <m.path
        animate={{
          opacity: isFaded ? fadedOpacity : 1,
          x: translateX,
          y: translateY,
        }}
        d={hitboxPath}
        fill={fill}
        initial={false}
        pointerEvents="none"
        style={{
          filter:
            showGlow && isHovered ? `drop-shadow(0 0 12px ${color})` : "none",
        }}
        transition={{
          opacity: { duration: 0.15 },
          x: { type: "spring", stiffness: 400, damping: 25 },
          y: { type: "spring", stiffness: 400, damping: 25 },
        }}
      />
    );
  };

  return (
    <g style={{ cursor: "pointer" }}>
      {/* Invisible hitbox - stays in place, handles hover events */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox for visualization */}
      <path
        d={hitboxPath}
        fill="transparent"
        onClick={onSelect ? () => onSelect(index) : undefined}
        onMouseEnter={() => setHoveredIndex(index)}
        onMouseLeave={() => setHoveredIndex(null)}
      />

      {/* Visible slice - animates based on hover effect, no pointer events */}
      {hoverCut ? (
        <>
          {/* The cut: every other slice's outline, cut out of this one with
            a gap's clearance, shown only while that slice is hovered. */}
          <ClearanceMask
            box={{
              x: -outerRadius - 8,
              y: -outerRadius - 8,
              width: outerRadius * 2 + 16,
              height: outerRadius * 2 + 16,
            }}
            id={cutId}
          >
            {arcs.map((a, j) =>
              j === index ? null : (
                <path
                  d={arcPath(
                    innerRadius,
                    outerRadius,
                    a.startAngle,
                    a.endAngle,
                    cornerRadius,
                    a.padAngle
                  )}
                  key={a.data.label}
                  style={cutFade(hoveredIndex === j)}
                />
              )
            )}
          </ClearanceMask>
          <g mask={`url(#${cutId})`}>
            {animate ? renderAnimatedSlice() : renderStaticSlice()}
          </g>
        </>
      ) : hoverGap > 0 ? (
        <g
          style={{
            // Scale about the pie's center, so the slice pulls straight in.
            transform: `scale(${isFaded && !reducedMotion ? Math.max(0, outerRadius - hoverGap) / outerRadius : 1})`,
            transformBox: "view-box",
            transformOrigin: "0px 0px",
            transition: "transform var(--duration-fast) var(--ease-out)",
          }}
        >
          {animate ? renderAnimatedSlice() : renderStaticSlice()}
        </g>
      ) : animate ? (
        renderAnimatedSlice()
      ) : (
        renderStaticSlice()
      )}
    </g>
  );
});

PieSlice.displayName = "PieSlice";

export default PieSlice;
