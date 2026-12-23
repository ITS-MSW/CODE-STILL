"use client";

import { ArrowRightIcon, PlusIcon, Trash2Icon } from "@/components/base/icons";
import { Button } from "@/components/base/button";
import type { PreviewProps } from "@/catalog/types";
import { sample } from "../sample";

export default function ButtonPreview({ data }: PreviewProps) {
  const label = sample(data, "New booking", "Paramètres de confidentialité et de sécurité");
  return (
    <div className="flex max-w-xl flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="sm">
          <PlusIcon />
          {label}
        </Button>
        <Button size="sm" variant="outline">
          Edit view
        </Button>
        <Button size="sm" variant="secondary">
          Export
        </Button>
        <Button size="sm" variant="ghost">
          Cancel
        </Button>
        <Button size="sm" variant="destructive-outline">
          <Trash2Icon />
          Delete
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="xs" variant="outline">
          Extra small
        </Button>
        <Button size="sm" variant="outline">
          Small
        </Button>
        <Button variant="outline">Default</Button>
        <Button size="lg">
          Continue
          <ArrowRightIcon />
        </Button>
        <Button onClick={() => new Promise((resolve) => setTimeout(resolve, 1500))} pendingAnnouncement="Saving" size="sm">
          Save
        </Button>
        <Button disabled size="sm" variant="outline">
          Disabled
        </Button>
      </div>
    </div>
  );
}
