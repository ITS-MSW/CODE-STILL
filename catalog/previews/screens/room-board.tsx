"use client";

import { RoomBoard } from "@/components/screens/room-board";
import { roomBoard } from "@/demo/screens/room-board";

export default function RoomBoardPreview() {
  return <RoomBoard {...roomBoard} className="min-h-svh w-full rounded-none border-0" />;
}
