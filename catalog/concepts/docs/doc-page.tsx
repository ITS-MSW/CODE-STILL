"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { cn } from "@/lib/utils";
import { sectionMeta } from "../../sections";
import { CodeView } from "../../site/code-view";
import { CopyButton } from "../../site/copy-button";
import type { HighlightedFile } from "../../site/highlight";
import { PreviewFrame } from "../../site/preview-frame";
import { importLine, type Item, LivePreview } from "../shared";
import { Anatomy } from "./anatomy";
import type { ComponentApi } from "./api";
import { docsHref } from "./href";

interface Props {
  item: Item;
  previous?: Item;
  next?: Item;
  files: HighlightedFile[];
  api: ComponentApi[];
  /** Slugs of components, so the anatomy can name the parts it finds. */
  parts: { slug: string; name: string }[];
}

/** One library piece: what it is, the live preview, how to use it, its API, its states and what it's made of. */
export function DocPage({ item, previous, next, files, api, parts }: Props) {
  const usage = files[0];
  const hasApi = api.some((c) => c.props.length > 0 || c.inherits);
  const composed = item.section === "blocks" || item.section === "screens";
  const toc = [
    { id: "preview", label: "Preview" },
    { id: "usage", label: "Usage" },
    hasApi && { id: "api", label: "API" },
    !item.noWorstCase && { id: "states", label: "States" },
    composed && { id: "anatomy", label: "Anatomy" },
    { id: "files", label: "Files" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <div className="mx-auto grid max-w-[76rem] gap-10 px-5 py-10 sm:px-8 xl:grid-cols-[minmax(0,1fr)_12rem]">
      <article className="flex min-w-0 flex-col gap-14">
        <header className="flex flex-col gap-3">
          <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
            <span>{sectionMeta[item.section].title}</span>
            <span aria-hidden>/</span>
            <span>{item.category}</span>
          </p>
          <h1 className="font-semibold text-3xl tracking-tight sm:text-4xl">{item.name}</h1>
          <p className="max-w-2xl text-pretty text-lg text-muted-foreground">{item.description}</p>
          <ul className="flex flex-wrap gap-1.5 pt-1 text-xs">
            {(item.dependencies?.length ? item.dependencies : ["React", "Tailwind"]).map((d) => (
              <li className="rounded-full border px-2 py-0.5 font-mono text-muted-foreground" key={d}>
                {d}
              </li>
            ))}
            {item.aka?.length ? <li className="px-1 py-0.5 text-muted-foreground">Also known as {item.aka.join(", ")}</li> : null}
          </ul>
        </header>

        <Part id="preview" title="Preview">
          <PreviewFrame files={files} height={item.height ?? 420} noWorstCase={item.noWorstCase} slug={item.slug} />
        </Part>

        <Part id="usage" lead="The preview's own source: the piece used with real props and Meridian Works data." title="Usage">
          <div className="flex items-center gap-2 rounded-lg border bg-code px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-xs">{importLine(item)}</code>
            <CopyButton label="Copy the import" value={importLine(item)} />
          </div>
          {usage && <CodeView className="max-h-96 overflow-hidden rounded-lg border" files={[usage]} />}
        </Part>

        {hasApi && (
          <Part id="api" lead="Read from the component's types, so it can't drift from the code." title="API">
            {api
              .filter((c) => c.props.length > 0 || c.inherits)
              .map((c) => (
                <div className="flex flex-col gap-2" key={c.component}>
                  <h3 className="font-mono font-medium text-sm">{`<${c.component}>`}</h3>
                  {c.doc && <p className="max-w-2xl text-muted-foreground text-sm">{c.doc.split("\n")[0]}</p>}
                  {c.props.length > 0 && (
                    <div className="overflow-x-auto rounded-lg border">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b bg-muted/40 text-muted-foreground text-xs">
                          <tr>
                            <th className="px-3 py-2 font-medium">Prop</th>
                            <th className="px-3 py-2 font-medium">Type</th>
                            <th className="px-3 py-2 font-medium">Default</th>
                          </tr>
                        </thead>
                        <tbody>
                          {c.props.map((p) => (
                            <tr className="border-b align-top last:border-b-0" key={p.name}>
                              <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs">
                                {p.name}
                                {p.required && <span className="text-primary">*</span>}
                              </td>
                              <td className="px-3 py-2.5">
                                <code className="font-mono text-muted-foreground text-xs">{p.type}</code>
                                {p.doc && <p className="mt-1 text-muted-foreground text-xs">{p.doc}</p>}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 font-mono text-muted-foreground text-xs">{p.defaultValue ?? "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {c.inherits && <p className="text-muted-foreground text-xs">Also takes every prop of the part it wraps.</p>}
                </div>
              ))}
          </Part>
        )}

        {!item.noWorstCase && (
          <Part id="states" lead="The same piece with everyday data and with the worst case: long names, empty values and huge numbers." title="States">
            <div className="grid gap-4 md:grid-cols-2">
              <figure className="flex flex-col gap-2">
                <LivePreview className="h-72 stage" slug={item.slug} title={`${item.name}, everyday data`} />
                <figcaption className="text-muted-foreground text-xs">Everyday</figcaption>
              </figure>
              <figure className="flex flex-col gap-2">
                <LivePreview className="h-72 stage" data="worst" slug={item.slug} title={`${item.name}, worst case`} />
                <figcaption className="text-muted-foreground text-xs">Worst case</figcaption>
              </figure>
            </div>
          </Part>
        )}

        {composed && (
          <Part
            id="anatomy"
            lead={
              <>
                Every component inside, named where it sits. Press <Kbd>I</Kbd> or use the switch.
              </>
            }
            title="Anatomy"
          >
            <Anatomy item={item} parts={parts} />
          </Part>
        )}

        <Part id="files" title="Files">
          <ul className="flex flex-col divide-y rounded-lg border font-mono text-xs">
            {item.files.map((f) => (
              <li className="px-3 py-2" key={f}>
                {f}
              </li>
            ))}
          </ul>
        </Part>

        <nav aria-label="Previous and next" className="grid gap-3 border-t pt-8 sm:grid-cols-2">
          {previous ? (
            <Link className="focus-ring group flex flex-col gap-1 rounded-lg border p-4 transition-colors duration-(--duration-fast) hover:bg-accent/50" href={docsHref(previous)}>
              <span className="flex items-center gap-1 text-muted-foreground text-xs">
                <ArrowLeftIcon className="size-3 transition-transform duration-(--duration-fast) group-hover:-translate-x-0.5" variant="stroke" /> Previous
              </span>
              <span className="font-medium text-sm">{previous.name}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link className="focus-ring group flex flex-col items-end gap-1 rounded-lg border p-4 text-right transition-colors duration-(--duration-fast) hover:bg-accent/50" href={docsHref(next)}>
              <span className="flex items-center gap-1 text-muted-foreground text-xs">
                Next <ArrowRightIcon className="size-3 transition-transform duration-(--duration-fast) group-hover:translate-x-0.5" variant="stroke" />
              </span>
              <span className="font-medium text-sm">{next.name}</span>
            </Link>
          )}
        </nav>
      </article>

      <OnThisPage toc={toc} />
    </div>
  );
}

function Part({ id, title, lead, children }: { id: string; title: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="flex scroll-mt-20 flex-col gap-4" id={id}>
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold text-xl tracking-tight" id={`${id}-title`}>
          <a className="focus-ring rounded-sm hover:underline hover:underline-offset-4" href={`#${id}`}>
            {title}
          </a>
        </h2>
        {lead && <p className="max-w-2xl text-muted-foreground text-sm">{lead}</p>}
      </div>
      {children}
    </section>
  );
}

/** The page's sections, with the one you're reading marked as you scroll. */
function OnThisPage({ toc }: { toc: { id: string; label: string }[] }) {
  const [active, setActive] = React.useState(toc[0]?.id);
  const ids = toc.map((t) => t.id).join(" ");
  React.useEffect(() => {
    const order = ids.split(" ");
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = order.find((id) => seen.get(id));
        if (first) setActive(first);
      },
      { rootMargin: "-64px 0px -55% 0px" },
    );
    for (const id of order) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);

  return (
    <aside className="sticky top-20 hidden self-start xl:block">
      <p className="mb-2 font-medium text-xs">On this page</p>
      <ul className="flex flex-col border-l">
        {toc.map((t) => (
          <li key={t.id}>
            <a
              className={cn(
                "focus-ring -ml-px block border-l py-1 pl-3 text-sm transition-colors duration-(--duration-fast)",
                active === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
              href={`#${t.id}`}
            >
              {t.label}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
