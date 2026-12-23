"use client";

import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/base/accordion";

const faqs = [
  { a: "Members book rooms from the app; the hour comes off their monthly credits.", q: "How do meeting room credits work?" },
  { a: "Yes. Guests check in at reception and the host gets a message.", q: "Can members bring guests?" },
  { a: "Plans renew each term unless cancelled 30 days before the end date.", q: "When do contracts renew?" },
];

export default function AccordionPreview() {
  return (
    <Accordion className="w-full max-w-md" defaultValue={["0"]}>
      {faqs.map((f, i) => (
        <AccordionItem key={f.q} value={String(i)}>
          <AccordionTrigger>{f.q}</AccordionTrigger>
          <AccordionPanel>{f.a}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
