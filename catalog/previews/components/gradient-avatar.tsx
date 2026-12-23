import { Avatar, AvatarFallback, AvatarImage } from "@/components/base/avatar";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import type { PreviewProps } from "@/catalog/types";
import { members } from "@/demo/members";
import { team } from "@/demo/team";
import { worstNames } from "@/demo/worst";
import { sample } from "../sample";

export default function GradientAvatarPreview({ data }: PreviewProps) {
  const people = sample(data, team.map((p) => p.name), [...worstNames]);
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-end gap-3">
        {(["xs", "sm", "md", "lg", "xl", "2xl"] as const).map((size, i) => (
          <GradientAvatar key={size} name={people[i % people.length]} presence={i === 5 ? "online" : undefined} size={size} />
        ))}
      </div>
      <div className="flex items-center gap-2">
        {members.slice(0, 6).map((m) => (
          <GradientAvatar key={m.id} name={m.name} shape="square" size="lg" />
        ))}
      </div>
      <div className="flex items-center gap-2">
        {people.slice(0, 6).map((name) => (
          <GradientAvatar key={name} name={name} size="lg" variant="initials" />
        ))}
      </div>
      <div className="flex items-center gap-6">
        <AvatarStack max={4} names={people} />
        <AvatarStack max={3} names={people} size="lg" variant="initials" />
        <Avatar className="size-8">
          <AvatarImage alt="" src="/missing-photo.jpg" />
          <AvatarFallback>SI</AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
}
