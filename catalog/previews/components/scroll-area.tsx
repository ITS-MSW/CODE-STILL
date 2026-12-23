import { ScrollArea } from "@/components/base/scroll-area";
import { Separator } from "@/components/base/separator";
import { Skeleton } from "@/components/base/skeleton";

const tags = Array.from({ length: 24 }, (_, i) => `Room ${String(i + 1).padStart(2, "0")} · Atlas House`);

export default function LayoutPrimitivesPreview() {
  return (
    <div className="grid w-full max-w-xl gap-6 sm:grid-cols-2">
      <ScrollArea className="h-48 rounded-xl border bg-background">
        <div className="p-3">
          <div className="mb-2 font-medium text-sm">Rooms</div>
          {tags.map((t, i) => (
            <div key={t}>
              <div className="py-1.5 text-muted-foreground text-sm">{t}</div>
              {i < tags.length - 1 && <Separator />}
            </div>
          ))}
        </div>
      </ScrollArea>
      <div className="flex flex-col gap-3 rounded-xl border bg-background p-4">
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <Separator />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-4/6" />
      </div>
    </div>
  );
}
