"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { CountBadge } from "@/components/base/count-badge";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { EllipsisIcon, MailIcon, PencilIcon } from "@/components/base/icons";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { StageStepper } from "@/components/base/stage-stepper";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Tabs, TabsList, TabsTab } from "@/components/base/tabs";
import { Tag } from "@/components/base/tag";

export interface RecordHeaderProps {
  name: string;
  subtitle: string;
  status: { label: string; tone: StatusTone };
  tags?: string[];
  stages: string[];
  stage: string;
  tabs: { label: string; count?: number }[];
}

/**
 * The top of a record page: who it is, where it stands in the pipeline,
 * the main actions and the record's tabs.
 */
export function RecordHeader({ name, subtitle, status, tags, stages, stage: initialStage, tabs }: RecordHeaderProps) {
  const [stage, setStage] = React.useState(initialStage);
  return (
    <header className="grid w-full grid-cols-[minmax(0,1fr)] gap-5 rounded-xl border bg-card px-5 pt-5">
      <div className="flex flex-wrap items-start gap-4">
        <GradientAvatar name={name} shape="square" size="xl" />
        <div className="grid min-w-[min(100%,12rem)] flex-1 gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 truncate font-semibold text-lg tracking-tight" title={name}>
              {name}
            </h1>
            <StatusPill className="shrink-0" tone={status.tone}>
              {status.label}
            </StatusPill>
          </div>
          <p className="truncate text-muted-foreground text-sm" title={subtitle}>
            {subtitle}
          </p>
          {tags && tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <Tag className="max-w-48" key={tag} title={tag}>
                  {tag}
                </Tag>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button size="sm" variant="outline">
            <MailIcon />
            Email
          </Button>
          <Button size="sm">
            <PencilIcon />
            Edit
          </Button>
          <Menu>
            <MenuTrigger render={<Button aria-label="More actions" size="icon-sm" variant="ghost" />}>
              <EllipsisIcon />
            </MenuTrigger>
            <MenuContent align="end" className="w-48">
              <MenuItem value="quote">New quote</MenuItem>
              <MenuItem value="contract">New contract</MenuItem>
              <MenuSeparator />
              <MenuItem destructive value="archive">
                Archive
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
      </div>
      <StageStepper onChange={setStage} stages={stages} value={stage} />
      <Tabs defaultValue={tabs[0]?.label}>
        <TabsList className="scrollbar-none overflow-x-auto overflow-y-hidden border-b-0">
          {tabs.map((tab) => (
            <TabsTab key={tab.label} value={tab.label}>
              {tab.label}
              {tab.count !== undefined && <CountBadge count={tab.count} variant="plain" />}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </header>
  );
}
