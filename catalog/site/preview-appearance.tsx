"use client";

import * as React from "react";

/**
 * Before paint: copy the theme from the URL (full-screen tab) or from the
 * parent catalog page (iframe), so the preview never flashes the wrong theme.
 */
export function PreviewAppearanceScript() {
  const code = `try{var r=document.documentElement,q=new URLSearchParams(location.search),p=window.parent!==window?window.parent.document.documentElement:null,t=q.get("theme")||(p&&p.classList.contains("dark")?"dark":p?"light":null),a=q.get("accent")||(p&&p.getAttribute("data-accent")),d=q.get("density")||(p&&p.getAttribute("data-density"));if(t==="dark")r.classList.add("dark");else if(t)r.classList.remove("dark");else if(matchMedia("(prefers-color-scheme: dark)").matches)r.classList.add("dark");if(a&&a!=="neutral")r.setAttribute("data-accent",a);else r.removeAttribute("data-accent");if(d==="compact")r.setAttribute("data-density",d);else r.removeAttribute("data-density")}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

interface AppearanceMessage {
  type: "code-still:appearance";
  theme: "light" | "dark";
  accent: string;
  density: string;
}

/** Listens for appearance changes sent by the catalog's preview toolbar. */
export function PreviewAppearance() {
  React.useEffect(() => {
    const onMessage = (event: MessageEvent<AppearanceMessage>) => {
      if (event.origin !== window.location.origin || event.data?.type !== "code-still:appearance") return;
      const root = document.documentElement;
      root.classList.toggle("dark", event.data.theme === "dark");
      if (event.data.accent && event.data.accent !== "neutral") root.setAttribute("data-accent", event.data.accent);
      else root.removeAttribute("data-accent");
      if (event.data.density === "compact") root.setAttribute("data-density", "compact");
      else root.removeAttribute("data-density");
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return null;
}
