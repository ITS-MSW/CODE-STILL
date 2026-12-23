"use client";

import { Button } from "@/components/base/button";
import { toastManager } from "@/components/base/toast";

export default function ToastPreview() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button
        onClick={() =>
          toastManager.add({
            actionProps: { children: "Undo", onClick: () => {} },
            title: "TK-1155 set to pending",
          })
        }
        size="sm"
        variant="outline"
      >
        Undo toast
      </Button>
      <Button
        onClick={() =>
          toastManager.add({ description: "Fri, Oct 30 at 10:00 AM", title: "Product demo scheduled", type: "success" })
        }
        size="sm"
        variant="outline"
      >
        Success
      </Button>
      <Button
        onClick={() =>
          toastManager.add({ description: "The card on file was declined.", title: "Payment failed", type: "error" })
        }
        size="sm"
        variant="outline"
      >
        Error
      </Button>
    </div>
  );
}
