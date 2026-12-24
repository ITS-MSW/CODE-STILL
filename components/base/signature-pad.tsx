"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CheckIcon, RotateCcwIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

type Point = { x: number; y: number; w: number };
type Stroke = Point[];

export interface SignaturePadProps {
  /** Who signs, shown under the line and used when they type instead. */
  signer: string;
  /** Gets the strokes as an SVG path set once signed. */
  onSign?: (svg: string) => void;
  className?: string;
}

const MIN = 1.1;
const MAX = 3.4;

/** Width from speed in px per ms: slow strokes pool ink, fast ones thin out. */
const widthFor = (speed: number, previous: number) => {
  const target = Math.max(MIN, Math.min(MAX, MAX - speed * 1.6));
  return previous * 0.7 + target * 0.3;
};

function pathOf(stroke: Stroke) {
  return stroke.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

/**
 * A signature drawn with a finger, mouse or pen. The line gets heavier
 * where you slow down and lighter where you sweep, like ink. On Sign, the
 * signature draws itself once more from the first stroke to the last, then
 * stays. People who'd rather not draw can type their name instead.
 */
export function SignaturePad({ signer, onSign, className }: SignaturePadProps) {
  const [strokes, setStrokes] = React.useState<Stroke[]>([]);
  const [mode, setMode] = React.useState<"draw" | "type">("draw");
  const [typed, setTyped] = React.useState("");
  const [signed, setSigned] = React.useState<Date | null>(null);
  const [live, setLive] = React.useState<{ stroke: Stroke; t: number } | null>(null);
  const boxRef = React.useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();

  const local = (event: React.PointerEvent) => {
    const box = boxRef.current?.getBoundingClientRect();
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
  };

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (signed) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setLive({ stroke: [{ ...local(event), w: 2.4 }], t: event.timeStamp });
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!live) return;
    const point = local(event);
    const last = live.stroke[live.stroke.length - 1];
    const distance = Math.hypot(point.x - last.x, point.y - last.y);
    if (distance < 1.5) return;
    const speed = distance / Math.max(1, event.timeStamp - live.t);
    setLive({ stroke: [...live.stroke, { ...point, w: widthFor(speed, last.w) }], t: event.timeStamp });
  };

  const onPointerUp = () => {
    if (live && live.stroke.length > 1) setStrokes((done) => [...done, live.stroke]);
    setLive(null);
  };

  const sign = () => {
    setSigned(new Date());
    const svg = strokes.map((s) => `<path d="${pathOf(s)}" />`).join("");
    onSign?.(svg || typed);
  };

  const all = live ? [...strokes, live.stroke] : strokes;
  const ready = mode === "draw" ? strokes.length > 0 : typed.trim().length > 1;
  // Each stroke replays in turn when signed: delay by the strokes before it.
  const offsets = all.reduce<number[]>((acc, s, i) => [...acc, (acc[i - 1] ?? 0) + (i ? all[i - 1].length : 0)], []);
  const total = all.reduce((n, s) => n + s.length, 0) || 1;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="relative h-36 overflow-hidden rounded-lg border bg-background">
        {mode === "draw" ? (
          <svg
            aria-label={signed ? `Signature of ${signer}` : "Signature area. Draw your signature with a pointer, or switch to typing."}
            className={cn("absolute inset-0 size-full touch-none", signed ? "cursor-default" : "cursor-crosshair")}
            onLostPointerCapture={onPointerUp}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            ref={boxRef}
            role="img"
          >
            {all.map((stroke, si) =>
              stroke.slice(1).map((p, i) => (
                <line
                  className={cn("stroke-foreground", signed && !reduce && "animate-sign-draw")}
                  // Index within a fixed, append-only stroke is its identity.
                  // oxlint-disable-next-line react/no-array-index-key
                  key={`${si}-${i}`}
                  strokeLinecap="round"
                  strokeWidth={p.w}
                  style={signed && !reduce ? { animationDelay: `${Math.round(((offsets[si] + i) / total) * 900)}ms` } : undefined}
                  x1={stroke[i].x}
                  x2={p.x}
                  y1={stroke[i].y}
                  y2={p.y}
                />
              )),
            )}
          </svg>
        ) : (
          <input
            aria-label={`Type ${signer}'s full name`}
            className="absolute inset-x-6 bottom-9 h-12 bg-transparent font-serif text-3xl italic tracking-tight outline-none placeholder:text-muted-foreground/40"
            disabled={!!signed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={signer}
            value={typed}
          />
        )}
        <div aria-hidden className="pointer-events-none absolute inset-x-6 bottom-8 border-muted-foreground/30 border-b border-dashed" />
        <span className="pointer-events-none absolute bottom-2.5 left-6 text-2xs text-muted-foreground">
          {signed
            ? `Signed by ${signer} · ${signed.toLocaleString("en-GB", { day: "numeric", hour: "2-digit", minute: "2-digit", month: "short" })}`
            : signer}
        </span>
        {mode === "draw" && strokes.length === 0 && !live && (
          <span className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-muted-foreground text-sm">Sign here</span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button
          disabled={!!signed}
          onClick={() => setMode((m) => (m === "draw" ? "type" : "draw"))}
          size="sm"
          variant="ghost"
        >
          {mode === "draw" ? "Type instead" : "Draw instead"}
        </Button>
        <div className="flex gap-1.5">
          {mode === "draw" && (
            <Button
              aria-label="Undo last stroke"
              disabled={!!signed || strokes.length === 0}
              onClick={() => setStrokes((done) => done.slice(0, -1))}
              size="icon"
              variant="ghost"
            >
              <RotateCcwIcon variant="stroke" />
            </Button>
          )}
          <Button disabled={!ready || !!signed} onClick={sign} size="sm">
            {signed ? (
              <>
                <CheckIcon variant="stroke" /> Signed
              </>
            ) : (
              "Sign"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
