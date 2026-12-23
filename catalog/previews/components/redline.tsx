"use client";

import { Redline, type RedlineSegment } from "@/components/base/redline";
import type { PreviewProps } from "@/catalog/types";

const demo: RedlineSegment[] = [
  "The member may cancel ",
  { del: "at any time", ins: "with 30 days’ written notice", reason: "Matches the notice in clause 4" },
  ". Desks booked through the app ",
  { del: "will be", ins: "are", reason: "Plain present tense" },
  " charged to the account on file",
  { ins: " at the end of each month", reason: "Says when billing happens" },
  ". Guests ",
  { del: "must always be accompanied", ins: "must sign in at reception", reason: "Reflects the front desk policy" },
  " and may stay until closing.",
];

const worst: RedlineSegment[] = [
  "Notwithstanding anything to the contrary herein, ",
  {
    del: "the Operator shall use commercially reasonable efforts to provide uninterrupted access to the Premises",
    ins: "the Operator will keep the Premises open from 7:00 to 22:00 on working days and will give at least 14 days’ notice of any planned closure",
    reason: "Replaces a vague promise with hours and a notice period that members can check",
  },
  ".",
];

export default function RedlinePreview({ data }: PreviewProps) {
  return <Redline segments={data === "worst" ? worst : demo} title="Membership terms" />;
}
