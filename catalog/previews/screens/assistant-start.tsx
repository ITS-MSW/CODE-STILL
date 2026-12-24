"use client";

import { AssistantStart } from "@/components/screens/assistant-start";
import { answer, apps, chats, models, placeholders, projects, suggestions, tools } from "@/demo/screens/assistant-start";

export default function AssistantStartPreview() {
  return (
    <AssistantStart
      answer={answer}
      apps={apps}
      chats={chats}
      models={models}
      placeholders={placeholders}
      plan="Team"
      projects={projects}
      suggestions={suggestions}
      tools={tools}
      userInitials="MO"
      userName="Maya Okafor"
    />
  );
}
