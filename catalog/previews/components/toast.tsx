"use client";

import { Button } from "@/components/base/button";
import { toast } from "@/components/base/toast";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function ToastPreview() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button
        onClick={() => toast("TK-1155 set to pending", { action: { label: "Undo", onAction: () => {} } })}
        size="sm"
        variant="outline"
      >
        Undo toast
      </Button>
      <Button
        onClick={() => toast.success("Product demo scheduled", { description: "Fri, Jan 8 at 10:00 AM" })}
        size="sm"
        variant="outline"
      >
        Success
      </Button>
      <Button
        onClick={() => toast.error("Payment failed", { description: "The card on file was declined." })}
        size="sm"
        variant="outline"
      >
        Error
      </Button>
      <Button
        onClick={() =>
          toast.promise(wait(1800), { error: "Couldn’t send", loading: "Sending invoice…", success: "Invoice sent" })
        }
        size="sm"
        variant="outline"
      >
        Promise
      </Button>
    </div>
  );
}
