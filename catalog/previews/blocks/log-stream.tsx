"use client";

import { LogStream } from "@/components/blocks/log-stream";
import { logLine } from "@/demo/developer";

export default function LogStreamPreview() {
  return <LogStream className="w-full max-w-3xl" read={logLine} service="door-sync · Atlas House" />;
}
