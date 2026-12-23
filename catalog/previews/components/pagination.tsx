import { Pagination } from "@/components/base/pagination";

export default function PaginationPreview() {
  return (
    <div className="flex flex-col items-center gap-3">
      <Pagination defaultPage={2} pageCount={24} />
      <span className="text-muted-foreground text-xs">Page through 24 pages of invoices</span>
    </div>
  );
}
