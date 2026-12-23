"use client";

import * as React from "react";

export const ACCENTS = ["neutral", "blue", "violet", "rose", "orange", "green", "teal"] as const;
export const DENSITIES = ["comfortable", "compact"] as const;

export type Accent = (typeof ACCENTS)[number];
export type Density = (typeof DENSITIES)[number];

const STORAGE = { accent: "code-still-accent", density: "code-still-density" } as const;

function apply(accent: Accent, density: Density) {
  const root = document.documentElement;
  if (accent === "neutral") root.removeAttribute("data-accent");
  else root.setAttribute("data-accent", accent);
  if (density === "comfortable") root.removeAttribute("data-density");
  else root.setAttribute("data-density", density);
}

/**
 * Runs before paint so a saved accent or density never flashes.
 * Render it once, inside <head>.
 */
export function AppearanceScript() {
  const code = `try{var a=localStorage.getItem("${STORAGE.accent}"),d=localStorage.getItem("${STORAGE.density}"),r=document.documentElement;if(a&&a!=="neutral")r.setAttribute("data-accent",a);if(d==="compact")r.setAttribute("data-density",d)}catch(e){}`;
  // biome-ignore lint/security/noDangerouslySetInnerHtml: static, first-party script
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

/** Reads and writes the accent and density appearance settings. */
export function useAppearance() {
  const [accent, setAccentState] = React.useState<Accent>("neutral");
  const [density, setDensityState] = React.useState<Density>("comfortable");

  React.useEffect(() => {
    const root = document.documentElement;
    setAccentState((root.getAttribute("data-accent") as Accent) ?? "neutral");
    setDensityState((root.getAttribute("data-density") as Density) ?? "comfortable");
  }, []);

  const setAccent = React.useCallback(
    (next: Accent) => {
      setAccentState(next);
      localStorage.setItem(STORAGE.accent, next);
      apply(next, density);
    },
    [density],
  );

  const setDensity = React.useCallback(
    (next: Density) => {
      setDensityState(next);
      localStorage.setItem(STORAGE.density, next);
      apply(accent, next);
    },
    [accent],
  );

  return { accent, density, setAccent, setDensity };
}
