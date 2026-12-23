import { Tag } from "@/components/base/tag";
import type { PreviewProps } from "@/catalog/types";
import { worstTags } from "@/demo/worst";
import { sample } from "../sample";

export default function TagPreview({ data }: PreviewProps) {
  const tags = sample(data, ["B2B", "Enterprise", "Fintech"], worstTags);
  const tones = ["green", "blue", "red", "violet", "orange", "teal", "pink", "amber"] as const;
  return (
    <div className="flex max-w-md flex-col items-center gap-4">
      <div className="flex w-full flex-wrap justify-center gap-1.5">
        {tags.map((t, i) => (
          <Tag key={t} tone={tones[i % tones.length]}>
            {t}
          </Tag>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        <Tag tone="violet" variant="dot">
          Design
        </Tag>
        <Tag tone="orange" variant="dot">
          Growth
        </Tag>
        <Tag tone="pink" variant="dot">
          Content
        </Tag>
        <Tag tone="blue" variant="solid">
          Plan
        </Tag>
        <Tag tone="orange" variant="solid">
          Service
        </Tag>
        <Tag tone="pink" variant="solid">
          Add-on
        </Tag>
      </div>
    </div>
  );
}
