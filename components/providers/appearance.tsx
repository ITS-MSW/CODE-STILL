"use client";

import * as React from "react";

export const ACCENTS = ["neutral", "blue", "violet", "rose", "orange", "green", "teal"] as const;
export const DENSITIES = ["comfortable", "compact"] as const;

export type Accent = (typeof ACCENTS)[number];
export type Density = (typeof DENSITIES)[number];

const STORAGE = { accent: "code-still-accent", density: "code-still-density" } as const;

/**
 * Runs before paint so a saved accent or density never flashes.
 * Render it once, inside <head>.
 */
export function AppearanceScript() {
  const code = `try{var a=localStorage.getItem("${STORAGE.accent}"),d=localStorage.getItem("${STORAGE.density}"),r=document.documentElement;if(a&&a!=="neutral")r.setAttribute("data-accent",a);if(d==="compact")r.setAttribute("data-density",d)}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-accent", "data-density"] });
  return () => observer.disconnect();
}

const readAccent = () => (document.documentElement.getAttribute("data-accent") as Accent | null) ?? "neutral";
const readDensity = () =>
  (document.documentElement.getAttribute("data-density") as Density | null) ?? "comfortable";

/** Reads and writes the accent and density settings on <html>. */
export function useAppearance() {
  const accent = React.useSyncExternalStore(subscribe, readAccent, () => "neutral" as Accent);
  const density = React.useSyncExternalStore(subscribe, readDensity, () => "comfortable" as Density);

  const setAccent = React.useCallback((next: Accent) => {
    localStorage.setItem(STORAGE.accent, next);
    if (next === "neutral") document.documentElement.removeAttribute("data-accent");
    else document.documentElement.setAttribute("data-accent", next);
  }, []);

  const setDensity = React.useCallback((next: Density) => {
    localStorage.setItem(STORAGE.density, next);
    if (next === "comfortable") document.documentElement.removeAttribute("data-density");
    else document.documentElement.setAttribute("data-density", next);
  }, []);

  return { accent, density, setAccent, setDensity };
}
