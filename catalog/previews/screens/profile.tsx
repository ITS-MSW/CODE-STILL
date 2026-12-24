"use client";

import { Profile } from "@/components/screens/profile";
import { media, mutuals, posts, replies, streak, suggestions, user } from "@/demo/screens/profile";

export default function ProfilePreview() {
  return <Profile media={media} mutuals={mutuals} posts={posts} replies={replies} network="2026 Meridian Works" streak={streak} suggestions={suggestions} user={user} />;
}
