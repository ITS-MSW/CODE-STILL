import { FileIcon } from "@/components/base/file-icon";
import type { PreviewProps } from "@/catalog/types";
import { worstFile } from "@/demo/worst";
import { sample } from "../sample";

export default function FileIconPreview({ data }: PreviewProps) {
  const files = sample(
    data,
    ["Master services agreement.pdf", "Meeting notes.docx", "Forecast model.xlsx", "Q3 business review.pptx", "Usage export.csv", "homepage-wireframes-v3.fig"],
    [worstFile, "README", "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC", "a.b.c.d.json"],
  );
  return (
    <ul className="flex w-full max-w-sm flex-col divide-y rounded-xl border bg-background">
      {files.map((f) => (
        <li className="flex min-w-0 items-center gap-3 px-3 py-2.5 text-sm" key={f}>
          <FileIcon name={f} showType />
          <span className="truncate" title={f}>
            {f}
          </span>
        </li>
      ))}
    </ul>
  );
}
