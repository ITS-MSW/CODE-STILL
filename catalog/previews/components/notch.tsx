"use client";

import { Button } from "@/components/base/button";
import { Notch, NotchProvider, useNotch } from "@/components/base/notch";

function Triggers() {
  const notch = useNotch();
  const save = () => {
    const id = notch.show({ kind: "saving", title: "Saving the booking" });
    setTimeout(() => notch.update(id, { done: true, title: "Booking saved" }), 1200);
  };
  const upload = () => {
    const id = notch.show({ kind: "progress", progress: 0, title: "Uploading floor-plan.pdf" });
    let p = 0;
    const tick = setInterval(() => {
      p += 0.2;
      notch.update(id, p >= 1 ? { done: true, progress: 1, title: "floor-plan.pdf uploaded" } : { progress: p });
      if (p >= 1) clearInterval(tick);
    }, 400);
  };
  const message = () => notch.show({ action: { label: "Undo", onAction: () => undefined }, kind: "message", title: "Moved 3 desks to Riverside" });
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button onClick={save} size="sm" variant="outline">
        Save
      </Button>
      <Button onClick={upload} size="sm" variant="outline">
        Upload
      </Button>
      <Button onClick={message} size="sm" variant="outline">
        Move desks
      </Button>
      <Button onClick={() => notch.show({ kind: "error", title: "Couldn't reach the door controller" })} size="sm" variant="outline">
        Fail
      </Button>
    </div>
  );
}

export default function NotchPreview() {
  return (
    <NotchProvider>
      <div className="relative flex h-56 w-full max-w-lg items-end justify-center rounded-xl border bg-card p-6">
        <Notch className="-top-px" position="absolute" />
        <Triggers />
      </div>
    </NotchProvider>
  );
}
