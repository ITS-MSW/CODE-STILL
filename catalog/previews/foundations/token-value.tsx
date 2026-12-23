"use client";

import * as React from "react";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class", "data-accent", "data-density"] });
  return () => observer.disconnect();
}

let canvas: CanvasRenderingContext2D | null = null;

/**
 * Resolves a color token to hex for the active theme. The browser does
 * the math (color-mix, transparency, any color space), and a one-pixel
 * canvas reads the result back.
 */
function resolve(name: string) {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!canvas) return color;
  canvas.clearRect(0, 0, 1, 1);
  canvas.fillStyle = color;
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return a < 255 ? `${hex} · ${Math.round((a / 255) * 100)}%` : hex;
}

/** Shows a color token's value in the active theme, as hex. */
export function TokenValue({ name, className }: { name: string; className?: string }) {
  const value = React.useSyncExternalStore(subscribe, () => resolve(name), () => "");
  return <span className={className}>{value || "\u00a0"}</span>;
}
