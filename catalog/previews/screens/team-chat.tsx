"use client";

import { TeamChat } from "@/components/screens/team-chat";
import { teamChat } from "@/demo/screens/team-chat";

export default function TeamChatPreview() {
  return <TeamChat {...teamChat} className="w-full" />;
}
